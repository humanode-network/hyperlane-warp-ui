import { ChainMap } from '@humanode-hyperlane/sdk';
import { ProtocolType } from '@humanode-hyperlane/utils';

import { ADDRESS_BLACKLIST } from './blacklist';
import { deployTimeSetting, listSetting } from './deployTimeSettings';

const isDevMode = process.env.NODE_ENV === 'development';
const version = process.env.APP_VERSION || '2.0.0';
const registryUrl = (deployTimeSetting('REGISTRY_URL') ?? process.env.REGISTRY_URL) || undefined;
const registryBranch =
  (deployTimeSetting('REGISTRY_BRANCH') ?? process.env.REGISTRY_BRANCH) || undefined;
const registryProxyUrl =
  (deployTimeSetting('GITHUB_PROXY') ?? process.env.GITHUB_PROXY) || undefined;
const walletConnectProjectId =
  (deployTimeSetting('WALLET_CONNECT_ID') ?? process.env.WALLET_CONNECT_ID) || '';
const transferBlacklist =
  (deployTimeSetting('TRANSFER_BLACKLIST') ?? process.env.TRANSFER_BLACKLIST) || '';
const chainWalletWhitelists = JSON.parse(
  (deployTimeSetting('CHAIN_WALLET_WHITELISTS') ?? process.env.CHAIN_WALLET_WHITELISTS) || '{}',
);
const rpcOverrides = (deployTimeSetting('RPC_OVERRIDES') ?? process.env.RPC_OVERRIDES) || '';
const explorerApiUrl =
  (deployTimeSetting('EXPLORER_API_URL') ?? process.env.EXPLORER_API_URL) || undefined;
const relayApiUrl = (deployTimeSetting('RELAY_API_URL') ?? process.env.RELAY_API_URL) || undefined;
const termsOfServiceUrl =
  (deployTimeSetting('TERMS_OF_SERVICE_URL') ?? process.env.TERMS_OF_SERVICE_URL) || undefined;
const privacyNoticeUrl =
  (deployTimeSetting('PRIVACY_NOTICE_URL') ?? process.env.PRIVACY_NOTICE_URL) || undefined;
// What a deployment starts its visitors on and puts first. Each is its own to
// say, and none has a default: one build serves every environment, whose chains
// and tokens differ.
const defaultOriginToken =
  (deployTimeSetting('DEFAULT_ORIGIN_TOKEN') ?? process.env.DEFAULT_ORIGIN_TOKEN) || undefined;
const defaultDestinationToken =
  (deployTimeSetting('DEFAULT_DESTINATION_TOKEN') ?? process.env.DEFAULT_DESTINATION_TOKEN) ||
  undefined;
const featuredChains = listSetting(
  deployTimeSetting('FEATURED_CHAINS') ?? process.env.FEATURED_CHAINS,
);
const featuredTokens = listSetting(
  deployTimeSetting('FEATURED_TOKENS') ?? process.env.FEATURED_TOKENS,
);
const aleoNetwork =
  (deployTimeSetting('ALEO_NETWORK') ?? process.env.ALEO_NETWORK) === 'testnet'
    ? 'testnet'
    : 'mainnet';

interface Config {
  addressBlacklist: string[]; // A list of addresses that are blacklisted and cannot be used in the app
  chainWalletWhitelists: ChainMap<string[]>; // A map of chain names to a list of wallet names that work for it
  defaultOriginToken: string | undefined; // Optional: the origin token the form starts on (format: chainName-addressOrDenom: the token's chain and its own address, its router's for a warp route's token, or denom). With none, the first featured token that has a route, or else the first token that has one
  defaultDestinationToken: string | undefined; // Optional: the destination token the form starts on (format: chainName-addressOrDenom, as defaultOriginToken). With none, the first token the origin has a route to
  explorerApiUrl: string | undefined; // Optional URL of a Hyperlane Explorer GraphQL API, asked for the connected wallets' transfer history and for each transfer's delivery. With none, the history is the one kept in the browser, and nothing is asked
  relayApiUrl: string | undefined; // Optional URL for the Hyperlane Relayer API
  isDevMode: boolean; // Enables some debug features in the app
  registryUrl: string | undefined; // Optional URL to use a custom registry instead of the published canonical version
  registryBranch?: string | undefined; // Optional customization of the registry branch instead of main
  registryProxyUrl?: string; // Optional URL of a proxy to GitHub's API for the GithubRegistry, used when GitHub's rate limit is spent. With none, the app then reads the registry published in its build
  showTipBox: boolean; // Show/Hide the blue tip box above the transfer form
  shouldDisableChains: boolean; // Enable chain disabling for ChainSearchMenu. When true it will deactivate chains that have disabled status
  transferBlacklist: string; // comma-separated list of routes between which transfers are disabled. Expects Caip2Id-Caip2Id (e.g. ethereum:1-sealevel:1399811149)
  version: string; // Matches version number in package.json
  walletConnectProjectId: string; // Project ID provided by walletconnect
  walletProtocols: ProtocolType[] | undefined; // Wallet Protocols to show in the wallet connect modal. Leave undefined to include all of them
  rpcOverrides: string; // JSON string containing a map of chain names to an object with an URL for RPC overrides (For an example check the .env.example file)
  featuredChains: string[]; // Optional: chains to pin at the top of the default chain picker sort, a comma-separated list. With none, no chain is pinned
  featuredTokens: string[]; // Optional: tokens to list first in the token picker, a comma-separated list (format: chainName-addressOrDenom, as defaultOriginToken). With none, every token is listed
  aleoNetwork: 'mainnet' | 'testnet'; // Which Aleo network the Shield wallet connects to
  termsOfServiceUrl: string | undefined; // Optional https URL of the Terms of Service, hosted outside the app; the footer links to it when set
  privacyNoticeUrl: string | undefined; // Optional https URL of the Privacy Notice, hosted outside the app; the footer links to it when set
}

export const config: Config = Object.freeze({
  addressBlacklist: ADDRESS_BLACKLIST.map((address) => address.toLowerCase()),
  aleoNetwork,
  chainWalletWhitelists,
  explorerApiUrl,
  relayApiUrl,
  defaultOriginToken,
  defaultDestinationToken,
  isDevMode,
  registryUrl,
  registryBranch,
  registryProxyUrl,
  showTipBox: false,
  version,
  transferBlacklist,
  walletConnectProjectId,
  walletProtocols: [
    ProtocolType.Ethereum,
    ProtocolType.Sealevel,
    ProtocolType.Cosmos,
    ProtocolType.Starknet,
    ProtocolType.Radix,
    ProtocolType.Tron,
    ProtocolType.Aleo,
  ],
  shouldDisableChains: false,
  rpcOverrides,
  termsOfServiceUrl,
  privacyNoticeUrl,
  featuredChains,
  featuredTokens,
});
