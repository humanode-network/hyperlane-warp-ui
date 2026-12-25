import type { ChainName, MultiProtocolProvider } from '@humanode-hyperlane/sdk';
import { ProtocolType } from '@humanode-hyperlane/utils';
import {
  type Hex,
  type PublicClient,
  createPublicClient,
  http,
  parseAbi,
  parseAbiItem,
} from 'viem';

import { logger } from '../../utils/logger';
import { useStore } from '../store';

// Declared here: the app does not depend on the contracts package.
const mailboxAbi = parseAbi(['function processedAt(bytes32 messageId) view returns (uint48)']);
const processIdEvent = parseAbiItem('event ProcessId(bytes32 indexed messageId)');

/** A message's delivery, with the destination transaction when one of the chain's RPCs gave it. */
export interface MailboxDelivery {
  txHash?: Hex;
}

/**
 * Reads a message's delivery from the destination chain's Mailbox, with no indexer in between.
 * `processedAt` is the block the Mailbox processed the message in, 0 until it has, and alone
 * says that the message is delivered. The Mailbox's `ProcessId` log in that block names the
 * transaction. Some public RPCs refuse log queries, so the log is asked of the client first and
 * then of each mirror in turn, and only the transaction's hash is taken from a mirror; with the
 * log refused by all, the delivery is left without a transaction. Returns null while the message
 * is undelivered.
 */
export async function readMailboxDelivery(
  client: Pick<PublicClient, 'readContract' | 'getLogs'>,
  mailbox: Hex,
  msgId: Hex,
  mirrors: Pick<PublicClient, 'getLogs'>[] = [],
): Promise<MailboxDelivery | null> {
  const processedAt = await client.readContract({
    address: mailbox,
    abi: mailboxAbi,
    functionName: 'processedAt',
    args: [msgId],
  });
  if (!processedAt) return null;
  const block = BigInt(processedAt);
  for (const logsClient of [client, ...mirrors]) {
    try {
      const [log] = await logsClient.getLogs({
        address: mailbox,
        event: processIdEvent,
        args: { messageId: msgId },
        fromBlock: block,
        toBlock: block,
      });
      if (!log) throw new Error('The block has no such log');
      return { txHash: log.transactionHash };
    } catch (error) {
      logger.warn(`No ProcessId log read for ${msgId} in block ${block}`, error);
    }
  }
  return {};
}

/** Whether a chain's Mailbox can be read for deliveries: only an EVM one is. */
export function hasReadableMailbox(multiProvider: MultiProtocolProvider, chain: ChainName) {
  return multiProvider.tryGetProtocol(chain) === ProtocolType.Ethereum;
}

/**
 * Reads a message's delivery from the Mailbox of the given destination chain, at the address
 * the app's registry has for it. The chain's client reads over every RPC URL of the chain; the
 * URLs past the first are also the mirrors for the log. Returns null while the message is undelivered.
 */
export async function readChainMailboxDelivery(
  multiProvider: MultiProtocolProvider,
  destination: ChainName,
  msgId: string,
): Promise<MailboxDelivery | null> {
  const mailbox = useStore.getState().chainAddresses[destination]?.mailbox;
  if (!mailbox) throw new Error(`No Mailbox address for ${destination}`);
  const client = multiProvider.getViemProvider(destination);
  const mirrors = multiProvider
    .getChainMetadata(destination)
    .rpcUrls.slice(1)
    .map(({ http: url }) => createPublicClient({ transport: http(url) }));
  return readMailboxDelivery(client, mailbox as Hex, msgId as Hex, mirrors);
}
