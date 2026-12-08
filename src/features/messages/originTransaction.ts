import { type Hex, type PublicClient, isAddressEqual, parseAbi, parseEventLogs } from 'viem';

const mailboxEvents = parseAbi(['event DispatchId(bytes32 indexed messageId)']);

/** What the origin chain says of a transfer's transaction. */
export type OriginTransaction =
  | { reverted: true; blockNumber: number }
  | { reverted: false; blockNumber: number; msgId: Hex };

/**
 * Reads a transfer's transaction on its origin chain: reverted, or included with the ID of the
 * message the chain's Mailbox dispatched in it. Returns null while the chain has no receipt for
 * it.
 */
export async function readOriginTransaction(
  client: Pick<PublicClient, 'getTransactionReceipt'>,
  mailbox: Hex,
  txHash: Hex,
): Promise<OriginTransaction | null> {
  let receipt;
  try {
    receipt = await client.getTransactionReceipt({ hash: txHash });
  } catch (error) {
    // Told by name: the SDK's client may be of another copy of viem than this module's
    if ((error as Error).name === 'TransactionReceiptNotFoundError') return null;
    throw error;
  }
  const blockNumber = Number(receipt.blockNumber);
  if (receipt.status === 'reverted') return { reverted: true, blockNumber };
  // Only our Mailbox's log counts: the transaction may have called other contracts
  const [dispatch] = parseEventLogs({
    abi: mailboxEvents,
    eventName: 'DispatchId',
    logs: receipt.logs.filter((log) => isAddressEqual(log.address, mailbox)),
  });
  if (!dispatch) throw new Error(`No DispatchId of the Mailbox in transaction ${txHash}`);
  return { reverted: false, blockNumber, msgId: dispatch.args.messageId };
}
