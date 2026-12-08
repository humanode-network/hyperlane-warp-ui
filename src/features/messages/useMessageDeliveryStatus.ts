import type { ChainName, MultiProtocolProvider } from '@humanode-hyperlane/sdk';
import { ProtocolType } from '@humanode-hyperlane/utils';
import { useQuery } from '@tanstack/react-query';
import type { Hex } from 'viem';

import { config } from '../../consts/config';
import { logger } from '../../utils/logger';
import { useStore } from '../store';
import { executeGraphQLQuery } from './graphqlClient';
import { readMailboxDelivery } from './mailboxDelivery';
import { buildMessageByIdQuery } from './queries/build';
import { parseTimestamp, postgresByteaToTxHash } from './queries/encoding';
import type { MessageStubEntry } from './queries/fragments';

const POLL_INTERVAL_MS = 10_000;

export interface MessageDeliveryResult {
  /** Whether the message has been delivered on destination */
  isDelivered: boolean;
  /** Destination transaction hash (only when delivered) */
  destinationTxHash?: string;
  /** Origin timestamp in ms */
  originTimestamp?: number;
  /** Origin block height from GraphQL (fallback for page refresh) */
  originBlockHeight?: number;
  /** Loading state */
  isLoading: boolean;
}

/**
 * Reads a single message's delivery by msgId: from the explorer API when one is set, otherwise
 * from the destination chain's Mailbox, which gives no origin timestamp and no origin block.
 * Polls while the modal is open and message is not yet delivered.
 */
export function useMessageDeliveryStatus(
  msgId: string | undefined,
  destination: ChainName | undefined,
  isOpen: boolean,
  multiProvider: MultiProtocolProvider,
): MessageDeliveryResult {
  const { data, isLoading } = useQuery({
    // eslint-disable-next-line @tanstack/query/exhaustive-deps -- multiProvider is stable, adding it causes unnecessary refetches
    queryKey: ['messageDelivery', msgId, destination],
    queryFn: async () => {
      if (!msgId) return null;
      if (!config.explorerApiUrl) return readDeliveryFromMailbox(msgId, destination, multiProvider);
      const queryData = buildMessageByIdQuery(msgId);
      const result = await executeGraphQLQuery<{ message_view: MessageStubEntry[] }>(
        queryData.query,
        queryData.variables,
      );
      if (result.type === 'error') {
        logger.error('Failed to query message delivery status', result.error);
        return null;
      }
      const entry = result.data.message_view?.[0];
      if (!entry) return null;
      return parseDeliveryResult(entry, multiProvider);
    },
    enabled: !!msgId && isOpen,
    staleTime: 30_000,
    refetchInterval: (query) => {
      // Stop polling once delivered
      if (query.state.data?.isDelivered) return false;
      return POLL_INTERVAL_MS;
    },
    refetchOnWindowFocus: false,
  });

  return {
    isDelivered: data?.isDelivered ?? false,
    destinationTxHash: data?.destinationTxHash,
    originTimestamp: data?.originTimestamp,
    originBlockHeight: data?.originBlockHeight,
    isLoading,
  };
}

function parseDeliveryResult(
  entry: MessageStubEntry,
  multiProvider: MultiProtocolProvider,
): Omit<MessageDeliveryResult, 'isLoading'> {
  const destMetadata = multiProvider.tryGetChainMetadata(entry.destination_domain_id);

  return {
    isDelivered: entry.is_delivered,
    destinationTxHash:
      entry.is_delivered && entry.destination_tx_hash
        ? postgresByteaToTxHash(entry.destination_tx_hash, destMetadata)
        : undefined,
    originTimestamp: parseTimestamp(entry.send_occurred_at),
    originBlockHeight: entry.origin_block_height,
  };
}

async function readDeliveryFromMailbox(
  msgId: string,
  destination: ChainName | undefined,
  multiProvider: MultiProtocolProvider,
): Promise<Omit<MessageDeliveryResult, 'isLoading'> | null> {
  // Only an EVM Mailbox is read
  if (!destination || multiProvider.tryGetProtocol(destination) !== ProtocolType.Ethereum)
    return null;
  try {
    const mailbox = useStore.getState().chainAddresses[destination]?.mailbox;
    if (!mailbox) throw new Error(`No Mailbox address for ${destination}`);
    const client = multiProvider.getViemProvider(destination);
    const delivery = await readMailboxDelivery(client, mailbox as Hex, msgId as Hex);
    return { isDelivered: !!delivery, destinationTxHash: delivery?.txHash };
  } catch (error) {
    logger.error('Failed to read message delivery from the Mailbox', error);
    return null;
  }
}
