import tsconfigPaths from 'vite-tsconfig-paths';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [tsconfigPaths()],
  assetsInclude: ['**/*.yaml'],
  test: {
    // .next/ and out/ are a build's: .next/node_modules holds the dependencies' own tests
    exclude: ['tests/**', 'node_modules/**', '.next/**', 'out/**'],
  },
});
