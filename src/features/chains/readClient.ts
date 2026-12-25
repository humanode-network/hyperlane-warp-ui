import {
  type ChainMetadata,
  type ProviderBuilderFn,
  ProviderType,
  type ViemProvider,
} from '@humanode-hyperlane/sdk';
import { isNumeric } from '@humanode-hyperlane/utils';
import { type Transport, createPublicClient, fallback, http } from 'viem';

// How long one endpoint has to answer before the next one is asked.
const ENDPOINT_TIMEOUT_MS = 5_000;

// After every endpoint has failed once, they are asked once more, in order.
const EXTRA_PASSES = 1;

// What submits a transaction. The read client refuses these before anything
// is sent: a submission must never be repeated or moved to another endpoint,
// and the app submits through the visitor's wallet, never through this client.
export const SEND_METHODS = [
  'eth_sendRawTransaction',
  'eth_sendRawTransactionSync',
  'eth_sendTransaction',
  'eth_sendUserOperation',
  'wallet_sendCalls',
  'wallet_sendTransaction',
];

/**
 * A transport for reading a chain over every one of its RPC URLs, in their
 * order: a read moves to the next endpoint when one fails, which for a public
 * endpoint is an ordinary event (an outage, a rate limit, a refusal of the
 * browser's origin). A revert is the chain's answer, not a failure, and is
 * not asked again. Submissions are refused (SEND_METHODS).
 */
export function readFallbackTransport(urls: string[]): Transport {
  return fallback(
    urls.map((url) =>
      http(url, { timeout: ENDPOINT_TIMEOUT_MS, methods: { exclude: SEND_METHODS } }),
    ),
    { retryCount: EXTRA_PASSES },
  );
}

/**
 * The app's viem client for a chain, in place of the SDK's, which asks the
 * chain's first RPC URL only. Every read through multiProvider.getViemProvider
 * takes it: balances, the routes' rate limits, the delivery and
 * origin-transaction checks, the recipient's contract check, the LP pairs.
 */
export const readViemProviderBuilder: ProviderBuilderFn<ViemProvider> = (
  metadata: ChainMetadata,
) => {
  const { rpcUrls, chainId } = metadata;
  if (!rpcUrls.length) throw new Error('No RPC URLs provided');
  if (!isNumeric(chainId)) throw new Error('Viem requires a numeric network');
  const id = parseInt(chainId.toString(), 10);
  const name = chainId.toString();
  const urls = rpcUrls.map((rpcUrl) => rpcUrl.http);
  const client = createPublicClient({
    chain: {
      id,
      name,
      nativeCurrency: { name: '', symbol: '', decimals: 0 },
      rpcUrls: { default: { http: urls } },
    },
    transport: readFallbackTransport(urls),
  });
  // A client of one chain is typed apart from the SDK's client of any chain
  return { type: ProviderType.Viem, provider: client as unknown as ViemProvider['provider'] };
};
