import type { ChainUrlMatcher } from './evmRpc';

// The registry's chains by the RPC URLs its metadata gives them, for
// installEvmRpcMock. A chain whose URL is missing here answers as chain 1.
export const BASE_CHAIN_ID = 8453;
export const HUMANODE_CHAIN_ID = 5234;
export const BASE_SEPOLIA_CHAIN_ID = 84532;
export const HUMANODE_TESTNET5_CHAIN_ID = 14853;

export const CHAIN_URL_MAP: ChainUrlMatcher[] = [
  {
    chainId: BASE_SEPOLIA_CHAIN_ID,
    urlMatch: /base-sepolia-rpc\.publicnode|sepolia\.base\.org/i,
  },
  {
    chainId: HUMANODE_TESTNET5_CHAIN_ID,
    urlMatch: /testnet5\.stages\.humanode\.io/i,
  },
  {
    chainId: BASE_CHAIN_ID,
    urlMatch: /mainnet\.base\.org|base\.gateway\.tenderly|base-pokt\.nodies|base-rpc\.publicnode/i,
  },
  {
    chainId: HUMANODE_CHAIN_ID,
    urlMatch: /mainnet\.stages\.humanode\.io/i,
  },
];

// The USDC route between Base and Humanode: collateral on Base, synthetic on
// Humanode. The testnet route's Humanode side is a different contract.
export const USDC_BASE = '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913';
export const USDC_ROUTER_HUMANODE_TESTNET5 = '0x73e4c2258bf9428a0db2c7865a02d4e25488c6fe';
