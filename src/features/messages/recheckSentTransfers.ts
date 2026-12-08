import type { MultiProtocolProvider } from '@humanode-hyperlane/sdk';

import { config } from '../../consts/config';
import { logger } from '../../utils/logger';
import { useStore } from '../store';
import { TransferStatus } from '../transfer/types';
import { hasReadableMailbox, readChainMailboxDelivery } from './mailboxDelivery';

let rechecking = false;

/**
 * Reads, from the destination Mailboxes, the delivery of the stored transfers that are sent and
 * not known as delivered, and marks the delivered ones. With no explorer API nothing else does:
 * a transfer's own window reads its delivery only while open, so one closed before the delivery
 * would stay "sent". With an explorer API its history says so, and nothing is read here.
 */
export async function recheckSentTransfers(multiProvider: MultiProtocolProvider) {
  if (config.explorerApiUrl || rechecking) return;
  rechecking = true;
  try {
    for (const [index, transfer] of useStore.getState().transfers.entries()) {
      const { status, msgId, origin, destination } = transfer;
      if (status !== TransferStatus.ConfirmedTransfer || !msgId || origin === destination) continue;
      if (!hasReadableMailbox(multiProvider, destination)) continue;
      let delivery;
      try {
        delivery = await readChainMailboxDelivery(multiProvider, destination, msgId);
      } catch (error) {
        logger.warn('Failed to read the delivery of the stored transfer', msgId, error);
        continue;
      }
      if (!delivery) continue;
      // Written only if the stored transfer is still that one, and still sent: its open window
      // may have marked it meanwhile, or the history may have been reset
      const { transfers, updateTransferStatus } = useStore.getState();
      const now = transfers[index];
      if (now?.msgId !== msgId || now.status !== TransferStatus.ConfirmedTransfer) continue;
      updateTransferStatus(index, TransferStatus.Delivered, {
        destinationTxHash: delivery.txHash,
      });
    }
  } finally {
    rechecking = false;
  }
}
