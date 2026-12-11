import { Color } from '../styles/Color';

export type UiThemeMode = 'light' | 'dark';

export const APP_NAME = 'Humanode Warp Bridge';
export const APP_DESCRIPTION =
  'Token transfers between Humanode and Base over Hyperlane Warp Routes';
export const BRAND_COLOR = Color.primary['500'];

export const UI_THEME_STORAGE_KEY = 'warp-ui-theme';
// The theme shown until the visitor switches it with the header toggle; the system's setting is
// not followed. public/theme-init.js, which runs before the app, holds the same value.
export const DEFAULT_UI_THEME_MODE: UiThemeMode = 'dark';
