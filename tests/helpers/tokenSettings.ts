import { warpRouteConfigs } from '@humanode-hyperlane/registry';

// A token setting (DEFAULT_ORIGIN_ROUTER, DEFAULT_DESTINATION_ROUTER, an item of
// FEATURED_ROUTERS) names a token by its route's router on its chain,
// chainName-addressOrDenom. The tests check
// what the page shows for it: its chain, and the symbol it is shown by, its
// registry label or else its own, looked up in the registry the app is built
// with.
export function tokenNamedBySetting(setting: string): { chainName: string; shownSymbol: string } {
  const separator = setting.lastIndexOf('-');
  const chainName = setting.slice(0, separator);
  const address = setting.slice(separator + 1).toLowerCase();
  const token = Object.values(warpRouteConfigs)
    .flatMap((route) => route.tokens)
    .find((t) => t.chainName === chainName && t.addressOrDenom?.toLowerCase() === address);
  if (!token) throw new Error(`the setting ${setting} names no token of the registry`);
  return { chainName, shownSymbol: token.displaySymbol || token.symbol };
}
