import { type BlockExplorer, type ChainMap, ExplorerFamily } from '@humanode-hyperlane/sdk';

// The block explorers the app links transactions and addresses to, for the chains the registry
// gives none. They are here and not in the registry because the deployment tooling reads the
// registry's too, and acts differently on a chain that has one.
//
// The family is `other` on purpose: the links are built the same way (/tx/<hash>,
// /address/<address>), while an `etherscan` explorer, or one with no family, would have the
// SDK's provider call the explorer's API from the visitor's browser. The API URLs are required
// by the type and are never called.
//
// Humanode testnet has no explorer that opens an EVM transaction by its hash, so it has no links.
export const chainBlockExplorers: ChainMap<BlockExplorer[]> = {
  base: [
    {
      name: 'BaseScan',
      url: 'https://basescan.org',
      apiUrl: 'https://api.basescan.org/api',
      family: ExplorerFamily.Other,
    },
  ],
  basesepolia: [
    {
      name: 'BaseScan',
      url: 'https://sepolia.basescan.org',
      apiUrl: 'https://api-sepolia.basescan.org/api',
      family: ExplorerFamily.Other,
    },
  ],
  humanode: [
    {
      name: 'Subscan',
      url: 'https://humanode.subscan.io',
      apiUrl: 'https://humanode.api.subscan.io',
      family: ExplorerFamily.Other,
    },
  ],
};
