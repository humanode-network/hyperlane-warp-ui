import type { MultiProtocolProvider } from '@humanode-hyperlane/sdk';
import type { Hex } from 'viem';

import { logger } from '../../utils/logger';
import { useStore } from '../store';
import { TransferStatus } from '../transfer/types';
import { hasReadableMailbox } from './mailboxDelivery';
import { readOriginTransaction } from './originTransaction';

let rechecking = false;

/**
 * Reads, on the origin chains, the transactions of the stored transfers whose outcome the app
 * did not see: failed ones never read on chain as reverted, and sent ones with no message ID.
 * A transfer is marked failed when the page is reloaded, or the wait for its receipt times out,
 * while its transaction may still be included. Such a transfer becomes sent, with its message
 * ID, once the chain has included it; one read as reverted keeps its block and is not read
 * again.
 */
export async function recheckOriginTransactions(multiProvider: MultiProtocolProvider) {
  if (rechecking) return;
  rechecking = true;
  try {
    for (const [index, transfer] of useStore.getState().transfers.entries()) {
      const { status, msgId, origin, destination, originTxHash, originBlockNumber } = transfer;
      if (!originTxHash || msgId || origin === destination) continue;
      const isUnreadFailure = status === TransferStatus.Failed && !originBlockNumber;
      if (!isUnreadFailure && status !== TransferStatus.ConfirmedTransfer) continue;
      if (!hasReadableMailbox(multiProvider, origin)) continue;
      let read;
      try {
        const mailbox = useStore.getState().chainAddresses[origin]?.mailbox;
        if (!mailbox) throw new Error(`No Mailbox address for ${origin}`);
        const client = multiProvider.getViemProvider(origin);
        read = await readOriginTransaction(client, mailbox as Hex, originTxHash as Hex);
      } catch (error) {
        logger.warn('Failed to read the origin transaction of the stored transfer', error);
        continue;
      }
      if (!read) continue;
      // Written only if the stored transfer is still that one, as it was read
      const { transfers, updateTransferStatus } = useStore.getState();
      const now = transfers[index];
      if (now?.originTxHash !== originTxHash || now.status !== status || now.msgId) continue;
      if (read.reverted) {
        updateTransferStatus(index, TransferStatus.Failed, {
          originBlockNumber: read.blockNumber,
        });
      } else {
        updateTransferStatus(index, TransferStatus.ConfirmedTransfer, {
          msgId: read.msgId,
          originBlockNumber: read.blockNumber,
        });
      }
    }
  } finally {
    rechecking = false;
  }
}
