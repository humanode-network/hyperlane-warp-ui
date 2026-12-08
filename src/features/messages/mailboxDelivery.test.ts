import { beforeEach, describe, expect, test, vi } from 'vitest';

import { readMailboxDelivery } from './mailboxDelivery';

const readContract = vi.fn();
const getLogs = vi.fn();

const client = { readContract, getLogs } as unknown as Parameters<typeof readMailboxDelivery>[0];

const MAILBOX = '0x1111111111111111111111111111111111111111';
const MSG_ID = '0x2222222222222222222222222222222222222222222222222222222222222222';
const DEST_TX = '0x3333333333333333333333333333333333333333333333333333333333333333';

describe('readMailboxDelivery', () => {
  beforeEach(() => {
    readContract.mockReset();
    getLogs.mockReset();
  });

  test('undelivered: processedAt is 0, and no logs are asked for', async () => {
    readContract.mockResolvedValue(0);
    expect(await readMailboxDelivery(client, MAILBOX, MSG_ID)).toBeNull();
    expect(getLogs).not.toHaveBeenCalled();
  });

  test('delivered: the transaction of the ProcessId log in the delivery block', async () => {
    readContract.mockResolvedValue(1234567);
    getLogs.mockResolvedValue([{ transactionHash: DEST_TX }]);
    expect(await readMailboxDelivery(client, MAILBOX, MSG_ID)).toEqual({ txHash: DEST_TX });
    expect(readContract).toHaveBeenCalledWith(
      expect.objectContaining({
        address: MAILBOX,
        functionName: 'processedAt',
        args: [MSG_ID],
      }),
    );
    expect(getLogs).toHaveBeenCalledWith(
      expect.objectContaining({
        address: MAILBOX,
        args: { messageId: MSG_ID },
        fromBlock: 1234567n,
        toBlock: 1234567n,
      }),
    );
  });

  test('delivered with no ProcessId log in the block: delivered, without a transaction', async () => {
    readContract.mockResolvedValue(1234567);
    getLogs.mockResolvedValue([]);
    expect(await readMailboxDelivery(client, MAILBOX, MSG_ID)).toEqual({});
  });

  test('delivered with the log query refused: delivered, without a transaction', async () => {
    readContract.mockResolvedValue(1234567);
    getLogs.mockRejectedValue(new Error('request limit reached'));
    expect(await readMailboxDelivery(client, MAILBOX, MSG_ID)).toEqual({});
  });
});
