import { chainMetadata } from '@humanode-hyperlane/registry';
import {
  BlockExplorerSchema,
  type ChainMetadata,
  ExplorerFamily,
  MultiProtocolProvider,
} from '@humanode-hyperlane/sdk';
import { describe, expect, test } from 'vitest';

import { chainBlockExplorers } from './chainBlockExplorers';

const TX = '0x6acf03678672df2235431303dd2456aee5d2b22a4e0ba911c71cf1e5efa3d82d';
const ADDRESS = '0x4D80b40DBd89484A7efef2916568c73780589261';

describe('chainBlockExplorers', () => {
  for (const [chain, explorers] of Object.entries(chainBlockExplorers)) {
    const metadata = { ...chainMetadata[chain], blockExplorers: explorers } as ChainMetadata;

    test(`${chain} is a chain of the registry`, () => {
      expect(chainMetadata[chain]).toBeDefined();
    });

    test(`${chain}'s explorers are valid, and none has the SDK call its API`, () => {
      for (const explorer of explorers) {
        expect(BlockExplorerSchema.safeParse(explorer).success).toBe(true);
        expect(explorer.family).toBe(ExplorerFamily.Other);
        expect(explorer.url.endsWith('/')).toBe(false);
      }
    });

    test(`${chain}'s transactions and addresses are linked by /tx/ and /address/`, async () => {
      const multiProvider = new MultiProtocolProvider({ [chain]: metadata });
      expect(multiProvider.tryGetExplorerTxUrl(chain, { hash: TX })).toBe(
        `${explorers[0].url}/tx/${TX}`,
      );
      expect(await multiProvider.tryGetExplorerAddressUrl(chain, ADDRESS)).toBe(
        `${explorers[0].url}/address/${ADDRESS}`,
      );
    });
  }
});
