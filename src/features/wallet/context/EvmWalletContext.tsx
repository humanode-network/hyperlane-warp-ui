import { MultiProtocolProvider } from '@humanode-hyperlane/sdk';
import { getWagmiChainConfigs } from '@humanode-hyperlane/widgets/walletIntegrations/ethereum';
import { RainbowKitProvider, connectorsForWallets, darkTheme } from '@rainbow-me/rainbowkit';

import '@rainbow-me/rainbowkit/styles.css';
import {
  argentWallet,
  binanceWallet,
  coinbaseWallet,
  injectedWallet,
  ledgerWallet,
  metaMaskWallet,
  rainbowWallet,
  trustWallet,
  walletConnectWallet,
} from '@rainbow-me/rainbowkit/wallets';
import { PropsWithChildren, useMemo } from 'react';
import { createClient, fallback, http } from 'viem';
import { WagmiProvider, createConfig, mock } from 'wagmi';

import { APP_NAME } from '../../../consts/app';
import { config } from '../../../consts/config';
import { Color } from '../../../styles/Color';
import { useMultiProvider } from '../../chains/hooks';
import { MOCK_EVM_ADDRESS } from '../_e2e/constants';
import { E2EAutoConnectEvm } from '../_e2e/E2EAutoConnectEvm';
import { isE2EMode } from '../_e2e/isE2E';

type WalletGroups = Parameters<typeof connectorsForWallets>[0];

/**
 * The EVM wallets the connect window offers. Every wallet but the injected one reaches the page
 * through WalletConnect, at least as its fallback, and RainbowKit throws while setting one up
 * with no WalletConnect project ID. So with no ID (the WALLET_CONNECT_ID setting) only the
 * injected wallets are offered: a browser extension's, or a wallet app's own browser.
 */
export function evmWalletGroups(walletConnectProjectId: string): WalletGroups {
  if (!walletConnectProjectId) {
    return [{ groupName: 'Installed', wallets: [injectedWallet] }];
  }
  return [
    {
      groupName: 'Recommended',
      wallets: [metaMaskWallet, injectedWallet, walletConnectWallet, ledgerWallet],
    },
    {
      groupName: 'More',
      wallets: [binanceWallet, coinbaseWallet, rainbowWallet, trustWallet, argentWallet],
    },
  ];
}

function initWagmi(multiProvider: MultiProtocolProvider, e2e: boolean) {
  const chains = getWagmiChainConfigs(multiProvider);

  const baseConnectors = connectorsForWallets(evmWalletGroups(config.walletConnectProjectId), {
    appName: APP_NAME,
    projectId: config.walletConnectProjectId,
  });

  const connectors = e2e
    ? [mock({ accounts: [MOCK_EVM_ADDRESS], features: { reconnect: true } })]
    : baseConnectors;

  const wagmiConfig = createConfig({
    // Splice to make annoying wagmi type happy
    chains: [chains[0], ...chains.splice(1)],
    connectors,
    client({ chain }) {
      const transport = fallback(chain.rpcUrls.default.http.map((chainHttp) => http(chainHttp)));
      return createClient({ chain, transport });
    },
  });

  return { wagmiConfig, chains };
}

const darkBase = darkTheme({
  accentColor: Color.primary['500'],
  accentColorForeground: '#06060a',
  borderRadius: 'medium',
  fontStack: 'system',
});
const rainbowTheme = {
  ...darkBase,
  colors: { ...darkBase.colors, modalBackground: '#0e0e13' },
  fonts: { body: "'Outfit Variable', system-ui, sans-serif" },
};

export function EvmWalletContext({ children }: PropsWithChildren<unknown>) {
  const multiProvider = useMultiProvider();
  const e2e = isE2EMode();
  const { wagmiConfig } = useMemo(() => initWagmi(multiProvider, e2e), [multiProvider, e2e]);

  return (
    <WagmiProvider config={wagmiConfig}>
      <RainbowKitProvider
        // The Humanode look: a dark window, the orange accent with dark labels, Outfit
        theme={rainbowTheme}
      >
        {e2e && <E2EAutoConnectEvm />}
        {children}
      </RainbowKitProvider>
    </WagmiProvider>
  );
}
