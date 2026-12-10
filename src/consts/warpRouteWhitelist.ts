import { deployTimeSetting } from './deployTimeSettings';

/**
 * Reads the WARP_ROUTE_WHITELIST setting: warp route IDs separated by commas, such as
 * `USDC/base-humanode,HMND/base-humanode`. Returns null, for every route of the registry, when
 * the setting is unset or names no route.
 */
export function parseWarpRouteWhitelist(setting: string | undefined): Array<string> | null {
  const routeIds = (setting ?? '')
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);
  return routeIds.length ? routeIds : null;
}

// The warp route config IDs the app includes, from the WARP_ROUTE_WHITELIST setting: one build
// holds the registry's routes of every environment, and a deployment names its own.
// Warp Route IDs use format `SYMBOL/chainname1-chainname2...` where chains are ordered alphabetically
// If null, all warp routes in the configured registry will be included
export const warpRouteWhitelist: Array<string> | null = parseWarpRouteWhitelist(
  deployTimeSetting('WARP_ROUTE_WHITELIST') ?? process.env.WARP_ROUTE_WHITELIST,
);

/**
 * Returns the effective warp route whitelist.
 * On the /embed route, the `routes` URL param can filter routes.
 * If a static whitelist exists, URL routes are intersected with it
 * (only routes in BOTH are shown). If static whitelist is null,
 * URL routes are used as-is.
 */
export function getWarpRouteWhitelist(): Array<string> | null {
  if (typeof window !== 'undefined' && window.location.pathname === '/embed') {
    const params = new URLSearchParams(window.location.search);
    const routes = params.get('routes');
    if (routes) {
      const urlRoutes = routes
        .split(',')
        .map((id) => id.trim())
        .filter(Boolean);
      // Intersect with static whitelist if it exists
      if (warpRouteWhitelist) {
        return urlRoutes.filter((r) => warpRouteWhitelist.includes(r));
      }
      return urlRoutes;
    }
  }
  return warpRouteWhitelist;
}
