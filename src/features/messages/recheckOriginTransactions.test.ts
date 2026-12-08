import { ProtocolType } from '@humanode-hyperlane/utils';
import { TransactionReceiptNotFoundError, encodeEventTopics, parseAbi } from 'viem';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { useStore } from '../store';
import { type TransferContext, TransferStatus } from '../transfer/types';
import { recheckOriginTransactions } from './recheckOriginTransactions';

vi.hoisted(() => {
  // The store persists to localStorage, which the test environment does not have
  const items = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => void items.set(key, value),
    removeItem: (key: string) => void items.delete(key),
  });
});

const MAILBOX = '0x1111111111111111111111111111111111111111';
const TX = '0x3333333333333333333333333333333333333333333333333333333333333333';
const MSG_ID = '0x4444444444444444444444444444444444444444444444444444444444444444';

const dispatchLog = {
  address: MAILBOX,
  topics: encodeEventTopics({
    abi: parseAbi(['event DispatchId(bytes32 indexed messageId)']),
    eventName: 'DispatchId',
    args: { messageId: MSG_ID },
  }),
  data: '0x',
};
const included = { status: 'success', blockNumber: 100n, logs: [dispatchLog] };
const reverted = { status: 'reverted', blockNumber: 100n, logs: [] };

const client = { getTransactionReceipt: vi.fn() };
const multiProvider = { tryGetProtocol: vi.fn(), getViemProvider: vi.fn() } as any;

const transfer = (over: Partial<TransferContext>): TransferContext => ({
  status: TransferStatus.Failed,
  origin: 'humanode',
  destination: 'base',
  sender: '0x03',
  recipient: '0x04',
  amount: '1',
  timestamp: 1,
  originTxHash: TX,
  ...over,
});

const stored = () => useStore.getState().transfers;

describe('recheckOriginTransactions', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    multiProvider.tryGetProtocol.mockReturnValue(ProtocolType.Ethereum);
    multiProvider.getViemProvider.mockReturnValue(client);
    useStore.setState({ transfers: [], chainAddresses: { humanode: { mailbox: MAILBOX } } as any });
  });

  test('a failed transfer whose transaction was included becomes sent, with its message ID', async () => {
    useStore.setState({ transfers: [transfer({})] });
    client.getTransactionReceipt.mockResolvedValue(included);
    await recheckOriginTransactions(multiProvider);
    expect(stored()[0]).toMatchObject({
      status: TransferStatus.ConfirmedTransfer,
      msgId: MSG_ID,
      originBlockNumber: 100,
    });
  });

  test('a failed transfer whose transaction reverted stays failed, and is not read again', async () => {
    useStore.setState({ transfers: [transfer({})] });
    client.getTransactionReceipt.mockResolvedValue(reverted);
    await recheckOriginTransactions(multiProvider);
    expect(stored()[0]).toMatchObject({ status: TransferStatus.Failed, originBlockNumber: 100 });
    await recheckOriginTransactions(multiProvider);
    expect(client.getTransactionReceipt).toHaveBeenCalledTimes(1);
  });

  test('a failed transfer whose transaction has no receipt yet is left as it is', async () => {
    useStore.setState({ transfers: [transfer({})] });
    client.getTransactionReceipt.mockRejectedValue(
      new TransactionReceiptNotFoundError({ hash: TX }),
    );
    await recheckOriginTransactions(multiProvider);
    expect(stored()[0]).toEqual(transfer({}));
  });

  test('a sent transfer with no message ID gets one', async () => {
    useStore.setState({ transfers: [transfer({ status: TransferStatus.ConfirmedTransfer })] });
    client.getTransactionReceipt.mockResolvedValue(included);
    await recheckOriginTransactions(multiProvider);
    expect(stored()[0]).toMatchObject({
      status: TransferStatus.ConfirmedTransfer,
      msgId: MSG_ID,
    });
  });

  test('transfers with no hash, with a message ID, delivered or on one chain are not read', async () => {
    useStore.setState({
      transfers: [
        transfer({ originTxHash: undefined }),
        transfer({ status: TransferStatus.ConfirmedTransfer, msgId: MSG_ID }),
        transfer({ status: TransferStatus.Delivered }),
        transfer({ destination: 'humanode' }),
      ],
    });
    await recheckOriginTransactions(multiProvider);
    expect(client.getTransactionReceipt).not.toHaveBeenCalled();
  });

  test('an origin that is not EVM is not read', async () => {
    useStore.setState({ transfers: [transfer({})] });
    multiProvider.tryGetProtocol.mockReturnValue(ProtocolType.Sealevel);
    await recheckOriginTransactions(multiProvider);
    expect(client.getTransactionReceipt).not.toHaveBeenCalled();
  });

  test('a failed read leaves the transfer and goes on to the next', async () => {
    const other = '0x6666666666666666666666666666666666666666666666666666666666666666';
    useStore.setState({ transfers: [transfer({}), transfer({ originTxHash: other })] });
    client.getTransactionReceipt
      .mockRejectedValueOnce(new Error('rpc down'))
      .mockResolvedValueOnce(included);
    await recheckOriginTransactions(multiProvider);
    expect(stored()[0].status).toBe(TransferStatus.Failed);
    expect(stored()[1].status).toBe(TransferStatus.ConfirmedTransfer);
  });

  test('a history reset during the read is not written to', async () => {
    useStore.setState({ transfers: [transfer({})] });
    client.getTransactionReceipt.mockImplementation(async () => {
      useStore.setState({ transfers: [] });
      return included;
    });
    await recheckOriginTransactions(multiProvider);
    expect(stored()).toEqual([]);
  });
});
