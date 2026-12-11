// Deploy-time settings (src/consts/deployTimeSettings.ts), rendered by Caddy's
// templates from the container's environment on each request. A setting left
// unset or empty is an empty string here, which the app reads as unset.
window.__APP_CONFIG__ = {
  ALEO_NETWORK: '{{ env "ALEO_NETWORK" | js }}',
  CHAIN_WALLET_WHITELISTS: '{{ env "CHAIN_WALLET_WHITELISTS" | js }}',
  DEFAULT_DESTINATION_ROUTER: '{{ env "DEFAULT_DESTINATION_ROUTER" | js }}',
  DEFAULT_ORIGIN_ROUTER: '{{ env "DEFAULT_ORIGIN_ROUTER" | js }}',
  EXPLORER_API_URL: '{{ env "EXPLORER_API_URL" | js }}',
  FEATURED_CHAINS: '{{ env "FEATURED_CHAINS" | js }}',
  FEATURED_ROUTERS: '{{ env "FEATURED_ROUTERS" | js }}',
  GITHUB_PROXY: '{{ env "GITHUB_PROXY" | js }}',
  PRIVACY_NOTICE_URL: '{{ env "PRIVACY_NOTICE_URL" | js }}',
  REGISTRY_BRANCH: '{{ env "REGISTRY_BRANCH" | js }}',
  REGISTRY_URL: '{{ env "REGISTRY_URL" | js }}',
  RELAY_API_URL: '{{ env "RELAY_API_URL" | js }}',
  RPC_OVERRIDES: '{{ env "RPC_OVERRIDES" | js }}',
  SENTRY_DSN: '{{ env "SENTRY_DSN" | js }}',
  TERMS_OF_SERVICE_URL: '{{ env "TERMS_OF_SERVICE_URL" | js }}',
  TRANSFER_BLACKLIST: '{{ env "TRANSFER_BLACKLIST" | js }}',
  WALLET_CONNECT_ID: '{{ env "WALLET_CONNECT_ID" | js }}',
  WARP_ROUTE_WHITELIST: '{{ env "WARP_ROUTE_WHITELIST" | js }}',
};
