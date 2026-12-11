import { LOCKBOX_STANDARDS, Token } from '@humanode-hyperlane/sdk';
import { PlusIcon } from '@humanode-hyperlane/widgets';
import { useCallback } from 'react';
import { toast } from 'react-toastify';

import { logger } from '../../utils/logger';
import { useAddToken } from './hooks';

const USER_REJECTED_ERROR = 'User rejected';

interface ImportTokenButtonProps {
  token?: Token;
}

export function ImportTokenButton({ token }: ImportTokenButtonProps) {
  const { addToken, canAddAsset, isLoading } = useAddToken(token);

  const handleAddToken = useCallback(async () => {
    try {
      await addToken();
    } catch (error: any) {
      logger.debug(error);
      const errorDetails = error.message || error.toString();
      if (errorDetails.includes(USER_REJECTED_ERROR)) return;
      // A wallet sets its own limits on what it adds (MetaMask, for one, takes
      // no symbol longer than 11 characters), so a refusal is the wallet's to
      // explain: its reason, and what adding the token by hand takes.
      if (token) {
        toast.error(<WalletRefusal token={token} reason={walletReason(error)} />, {
          autoClose: false,
        });
      } else {
        toast.error(errorDetails);
      }
    }
  }, [addToken, token]);

  if (!canAddAsset) return null;

  return (
    <button
      type="button"
      className="flex items-center text-sm text-primary-500 hover:text-primary-700 disabled:opacity-50 dark:text-foreground-secondary dark:hover:text-foreground-primary [&_path]:fill-primary-500 [&_path]:hover:fill-primary-700 dark:[&_path]:fill-current dark:hover:[&_path]:fill-current"
      onClick={handleAddToken}
      disabled={isLoading}
    >
      <PlusIcon width={18} height={18} className="-mr-0.5" />
      <span>Add token to Wallet</span>
    </button>
  );
}

// viem gives the wallet's own words as details, and a long message around them.
function walletReason(error: any): string {
  return error?.details || error?.shortMessage || error?.message || String(error);
}

// The address a wallet tracks the token by, as the add request sends it: the
// collateral's for a collateral route, the token's own otherwise. A lockbox's
// wrapped token is looked up on chain, so it is not named here.
function walletTokenAddress(token: Token): string | undefined {
  if (LOCKBOX_STANDARDS.includes(token.standard)) return undefined;
  return token.collateralAddressOrDenom || token.addressOrDenom || undefined;
}

function WalletRefusal({ token, reason }: { token: Token; reason: string }) {
  const address = walletTokenAddress(token);
  return (
    <div className="space-y-1 text-sm">
      <p>Your wallet did not add the token: {reason}</p>
      {address && (
        <p>
          It can be added in the wallet by hand, by its address{' '}
          <span className="font-mono break-all">{address}</span> ({token.decimals} decimals). Its
          symbol on chain is {token.symbol}; a wallet may ask for a shorter one.
        </p>
      )}
    </div>
  );
}
