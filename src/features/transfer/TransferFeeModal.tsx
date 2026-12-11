import { WarpCoreFeeEstimate } from '@humanode-hyperlane/sdk';
import { Modal, Skeleton, Tooltip } from '@humanode-hyperlane/widgets';

import { formatExactAmount } from '../../utils/exactAmount';
import { UsdLabel } from '../balances/UsdLabel';
import { FeePrices } from '../balances/useFeePrices';
import { tokenDisplaySymbol } from '../tokens/tokenLabels';

export function TransferFeeModal({
  isOpen,
  close,
  fees,
  isLoading,
  feePrices,
}: {
  isOpen: boolean;
  close: () => void;
  fees: WarpCoreFeeEstimate | null;
  isLoading: boolean;
  feePrices: FeePrices;
}) {
  return (
    <Modal
      isOpen={isOpen}
      close={close}
      panelClassname="transfer-fee-modal max-w-sm overflow-hidden p-0 dark:border dark:border-primary-300/40 dark:bg-surface dark:text-foreground-primary dark:shadow-[0_16px_40px_rgba(0,0,0,0.45)] md:max-w-128"
    >
      <div className="panel-header w-full bg-accent-gradient px-4 py-2.5 font-secondary text-base font-normal tracking-wider text-white shadow-accent-glow">
        Fee Details
      </div>
      <div className="transfer-fee-modal-content flex w-full flex-col items-start gap-2 p-4 text-sm dark:text-foreground-primary">
        {fees?.localQuote && fees.localQuote.amount > 0n && (
          <div className="flex gap-4">
            <span className="flex min-w-[7.5rem] items-center gap-1">
              Local Gas (est.)
              <Tooltip
                content="Gas to submit the transaction on the origin chain"
                id="local-gas-tooltip"
                tooltipClassName="max-w-[300px]"
              />
            </span>
            {isLoading ? (
              <Skeleton className="h-4 w-40 sm:w-72" />
            ) : (
              <span>
                {`${formatExactAmount(fees.localQuote.amount, fees.localQuote.token.decimals)} ${tokenDisplaySymbol(fees.localQuote.token)}`}
                <UsdLabel tokenAmount={fees.localQuote} feePrices={feePrices} />
              </span>
            )}
          </div>
        )}
        {fees?.interchainQuote && fees.interchainQuote.amount > 0n && (
          <div className="flex gap-4">
            <span className="flex min-w-[7.5rem] items-center gap-1">
              Interchain Gas
              <Tooltip
                content="Gas to deliver and execute the message on the destination chain, including the relayer fee"
                id="igp-tooltip"
                tooltipClassName="max-w-[300px]"
              />
            </span>
            {isLoading ? (
              <Skeleton className="h-4 w-40 sm:w-72" />
            ) : (
              <span>
                {`${formatExactAmount(fees.interchainQuote.amount, fees.interchainQuote.token.decimals)} ${tokenDisplaySymbol(fees.interchainQuote.token)}`}
                <UsdLabel tokenAmount={fees.interchainQuote} feePrices={feePrices} />
              </span>
            )}
          </div>
        )}
        {fees?.tokenFeeQuote && fees.tokenFeeQuote.amount > 0n && (
          <div className="flex gap-4">
            <span className="flex min-w-[7.5rem] items-center gap-1">
              Token Fee <Tooltip content="Variable fee based on amount" id="token-fee-tooltip" />
            </span>
            {isLoading ? (
              <Skeleton className="h-4 w-40 sm:w-72" />
            ) : (
              <span>
                {`${formatExactAmount(fees.tokenFeeQuote.amount, fees.tokenFeeQuote.token.decimals)} ${tokenDisplaySymbol(fees.tokenFeeQuote.token)}`}
                <UsdLabel tokenAmount={fees.tokenFeeQuote} feePrices={feePrices} />
              </span>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
