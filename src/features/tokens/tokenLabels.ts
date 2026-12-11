// A token's labels come from the registry: displaySymbol and displayName, which
// it is shown by in place of its own symbol and name. Its own stay what its
// contract says, which is what wallets and explorers show, what is sent to a
// wallet, and what anything matches on; the labels are only ever shown.

interface LabelledToken {
  symbol: string;
  name: string;
  displaySymbol?: string;
  displayName?: string;
}

/** The symbol the token is shown by: its label when it has one, else its own; '' for no token. */
export function tokenDisplaySymbol(token: LabelledToken | null | undefined): string {
  if (!token) return '';
  return token.displaySymbol || token.symbol;
}

/** The name the token is shown by: its label when it has one, else its own; '' for no token. */
export function tokenDisplayName(token: LabelledToken | null | undefined): string {
  if (!token) return '';
  return token.displayName || token.name;
}

/**
 * The token's own symbol, as its contract and wallets have it, when the token is
 * shown by another; else undefined.
 */
export function tokenOwnSymbolIfLabelled(
  token: LabelledToken | null | undefined,
): string | undefined {
  if (!token?.displaySymbol || token.displaySymbol === token.symbol) return undefined;
  return token.symbol;
}
