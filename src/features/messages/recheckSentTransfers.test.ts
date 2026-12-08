import { ProtocolType } from '@humanode-hyperlane/utils';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { useStore } from '../store';
import { type TransferContext, TransferStatus } from '../transfer/types';
import { recheckSentTransfers } from './recheckSentTransfers';

const { mockConfig } = vi.hoisted(() => {
  // The store persists to localStorage, which the test environment does not have
  const items = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  });
  return { mockConfig: { explorerApiUrl: undefined as string | undefined } };
});
vi.mock('../../consts/config', () => ({ config: mockConfig }));

const MAILBOX = '0x2222222222222222222222222222222222222222';
const MSG_ID = '0x4444444444444444444444444444444444444444444444444444444444444444';
const DEST_TX = '0x5555555555555555555555555555555555555555555555555555555555555555';

const client = { readContract: vi.fn(), getLogs: vi.fn() };
const multiProvider = {
  tryGetProtocol: vi.fn(),
  getViemProvider: vi.fn(() => client),
  getChainMetadata: vi.fn(),
} as any;

const transfer = (over: Partial<TransferContext>): TransferContext => ({
  status: TransferStatus.ConfirmedTransfer,
  origin: 'humanode',
  destination: 'base',
  sender: '0x03',
  recipient: '0x04',
  amount: '1',
  timestamp: 1,
  msgId: MSG_ID,
  ...over,
});

const stored = () => useStore.getState().transfers;

describe('recheckSentTransfers', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    mockConfig.explorerApiUrl = undefined;
    multiProvider.tryGetProtocol.mockReturnValue(ProtocolType.Ethereum);
    multiProvider.getViemProvider.mockReturnValue(client);
    multiProvider.getChainMetadata.mockReturnValue({ rpcUrls: [{ http: 'https://rpc.example' }] });
    useStore.setState({ transfers: [], chainAddresses: { base: { mailbox: MAILBOX } } as any });
  });

  test('a sent transfer delivered on chain is marked delivered, with its transaction', async () => {
    useStore.setState({ transfers: [transfer({})] });
    client.readContract.mockResolvedValue(555);
    client.getLogs.mockResolvedValue([{ transactionHash: DEST_TX }]);
    await recheckSentTransfers(multiProvider);
    expect(stored()[0]).toMatchObject({
      status: TransferStatus.Delivered,
      destinationTxHash: DEST_TX,
    });
    expect(client.readContract).toHaveBeenCalledWith(
      expect.objectContaining({ address: MAILBOX, args: [MSG_ID] }),
    );
  });

  test('a sent transfer not delivered yet stays sent', async () => {
    useStore.setState({ transfers: [transfer({})] });
    client.readContract.mockResolvedValue(0);
    await recheckSentTransfers(multiProvider);
    expect(stored()[0].status).toBe(TransferStatus.ConfirmedTransfer);
  });

  test('only sent transfers with a message id, between two chains, are read', async () => {
    useStore.setState({
      transfers: [
        transfer({ status: TransferStatus.Delivered }),
        transfer({ status: TransferStatus.Failed }),
        transfer({ msgId: undefined }),
        transfer({ destination: 'humanode' }),
      ],
    });
    await recheckSentTransfers(multiProvider);
    expect(client.readContract).not.toHaveBeenCalled();
  });

  test('a destination that is not EVM is not read', async () => {
    useStore.setState({ transfers: [transfer({})] });
    multiProvider.tryGetProtocol.mockReturnValue(ProtocolType.Sealevel);
    await recheckSentTransfers(multiProvider);
    expect(client.readContract).not.toHaveBeenCalled();
  });

  test('a failed read leaves the transfer and goes on to the next', async () => {
    const other = '0x6666666666666666666666666666666666666666666666666666666666666666';
    useStore.setState({ transfers: [transfer({}), transfer({ msgId: other })] });
    client.readContract.mockRejectedValueOnce(new Error('rpc down')).mockResolvedValueOnce(555);
    client.getLogs.mockResolvedValue([{ transactionHash: DEST_TX }]);
    await recheckSentTransfers(multiProvider);
    expect(stored()[0].status).toBe(TransferStatus.ConfirmedTransfer);
    expect(stored()[1].status).toBe(TransferStatus.Delivered);
  });

  test('a history reset during the read is not written to', async () => {
    useStore.setState({ transfers: [transfer({})] });
    client.readContract.mockImplementation(async () => {
      useStore.setState({ transfers: [] });
      return 555;
    });
    client.getLogs.mockResolvedValue([{ transactionHash: DEST_TX }]);
    await recheckSentTransfers(multiProvider);
    expect(stored()).toEqual([]);
  });

  test('with an explorer API nothing is read', async () => {
    mockConfig.explorerApiUrl = 'https://explorer.example/v1/graphql';
    useStore.setState({ transfers: [transfer({})] });
    await recheckSentTransfers(multiProvider);
    expect(client.readContract).not.toHaveBeenCalled();
  });
});
