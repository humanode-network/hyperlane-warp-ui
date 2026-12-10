import { defineConfig, devices } from '@playwright/test';

/**
 * Read environment variables from file.
 * https://github.com/motdotla/dotenv
 */
// import dotenv from 'dotenv';
// import path from 'path';
// dotenv.config({ path: path.resolve(__dirname, '.env') });

// The settings of the tests' own deployment of the app, which has none built
// in: what the form starts on and what the pickers put first. They are set
// here for the tests, which read them through src/consts/config, and handed to
// the app: the container gets each by name, and `pnpm dev` inherits them.
const E2E_APP_SETTINGS: Record<string, string> = {
  DEFAULT_ORIGIN_TOKEN: 'base-USDC',
  DEFAULT_DESTINATION_TOKEN: 'humanode-USDC',
  FEATURED_CHAINS: 'humanode,base',
  FEATURED_TOKENS:
    'base-USDC,humanode-USDC,base-HMND,humanode-eHMND,base-HMND-USDC-LP,humanode-HMND-USDC-LP',
};
for (const [name, value] of Object.entries(E2E_APP_SETTINGS)) process.env[name] ??= value;
const E2E_APP_SETTINGS_ENV = Object.keys(E2E_APP_SETTINGS)
  .map((name) => `--env ${name}`)
  .join(' ');

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: './tests',
  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry on CI only */
  retries: process.env.CI ? 2 : 0,
  /* Opt out of parallel tests on CI. */
  workers: process.env.CI ? 1 : undefined,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: process.env.CI ? [['blob'], ['list']] : 'html',
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Base URL to use in actions like `await page.goto('')`. */
    // baseURL: 'http://localhost:3000',

    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: 'on-first-retry',

    /* Slow down actions for visual debugging. Set SLOW_MO=2000 to add 2s delay. */
    launchOptions: {
      slowMo: parseInt(process.env.SLOW_MO || '0'),
    },
  },

  /* Configure projects for major browsers */
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },

    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },

    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },

    /* Test against mobile viewports. */
    // {
    //   name: 'Mobile Chrome',
    //   use: { ...devices['Pixel 5'] },
    // },
    // {
    //   name: 'Mobile Safari',
    //   use: { ...devices['iPhone 12'] },
    // },

    /* Test against branded browsers. */
    // {
    //   name: 'Microsoft Edge',
    //   use: { ...devices['Desktop Edge'], channel: 'msedge' },
    // },
    // {
    //   name: 'Google Chrome',
    //   use: { ...devices['Desktop Chrome'], channel: 'chrome' },
    // },
  ],

  /* Run your local dev server before starting the tests */
  webServer: {
    // `pnpm dev` is fast to iterate against but renders Next's <nextjs-portal>
    // dev-tools web component, which intermittently intercepts picker clicks.
    // CI serves what is deployed: the static export (`pnpm build`, out/) in the
    // app's image, by its Caddy, with its headers and its /config.js. Set
    // E2E_USE_PROD=1 locally to match CI if you're chasing dev-only flakes;
    // it needs out/ built and Docker. The container is given a WalletConnect
    // project id, a deploy-time setting, the environment's or a stand-in which
    // no test connects with, so that the tests see the full list of wallets,
    // and the settings above.
    command:
      process.env.CI || process.env.E2E_USE_PROD === '1'
        ? `docker build --tag hyperlane-warp-ui-e2e . && docker run --rm --publish 3000:3000 --env WALLET_CONNECT_ID="\${WALLET_CONNECT_ID:-e2e-tests-without-a-walletconnect-project}" ${E2E_APP_SETTINGS_ENV} hyperlane-warp-ui-e2e`
        : 'pnpm dev',
    url: 'http://localhost:3000',
    timeout: 180_000,
    reuseExistingServer: !process.env.CI,
    // `docker run` passes the signal on, and the container stops with it.
    gracefulShutdown: { signal: 'SIGTERM', timeout: 10_000 },
    // Kill the Next dev-tools <nextjs-portal> so picker clicks aren't
    // intermittently intercepted in dev. The export has no such portal, so
    // this only matters locally.
    env: { DISABLE_NEXT_DEV_INDICATORS: '1' },
  },
});
