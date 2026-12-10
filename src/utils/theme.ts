import { UiThemeMode } from '../consts/app';

export function parseUiThemeMode(value: string | null | undefined): UiThemeMode | null {
  if (value === 'light' || value === 'dark') return value;
  return null;
}
