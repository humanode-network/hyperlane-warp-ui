import { TransactionReceiptNotFoundError, encodeEventTopics, parseAbi } from 'viem';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { readOriginTransaction } from './originTransaction';

const MAILBOX = '0x1111111111111111111111111111111111111111';
const TX = '0x3333333333333333333333333333333333333333333333333333333333333333';
const MSG_ID = '0x4444444444444444444444444444444444444444444444444444444444444444';

const dispatchTopics = encodeEventTopics({
  abi: parseAbi(['event DispatchId(bytes32 indexed messageId)']),
  eventName: 'DispatchId',
  args: { messageId: MSG_ID },
});
const dispatchLog = (address: string) => ({ address, topics: dispatchTopics, data: '0x' });

const getTransactionReceipt = vi.fn();
const client = { getTransactionReceipt } as unknown as Parameters<typeof readOriginTransaction>[0];
const read = () => readOriginTransaction(client, MAILBOX, TX);

describe('readOriginTransaction', () => {
  beforeEach(() => {
    getTransactionReceipt.mockReset();
  });

  test('no receipt yet: null', async () => {
    getTransactionReceipt.mockRejectedValue(new TransactionReceiptNotFoundError({ hash: TX }));
    expect(await read()).toBeNull();
  });

  test('another error of the RPC is thrown', async () => {
    getTransactionReceipt.mockRejectedValue(new Error('rpc down'));
    await expect(read()).rejects.toThrow('rpc down');
  });

  test('reverted: reverted, with its block', async () => {
    getTransactionReceipt.mockResolvedValue({ status: 'reverted', blockNumber: 100n, logs: [] });
    expect(await read()).toEqual({ reverted: true, blockNumber: 100 });
  });

  test('included: the message ID of the Mailbox, with its block', async () => {
    getTransactionReceipt.mockResolvedValue({
      status: 'success',
      blockNumber: 100n,
      logs: [dispatchLog(MAILBOX)],
    });
    expect(await read()).toEqual({ reverted: false, blockNumber: 100, msgId: MSG_ID });
  });

  test('a DispatchId of another contract does not count', async () => {
    getTransactionReceipt.mockResolvedValue({
      status: 'success',
      blockNumber: 100n,
      logs: [dispatchLog('0x9999999999999999999999999999999999999999')],
    });
    await expect(read()).rejects.toThrow('No DispatchId');
  });
});
