import { Head, Html, Main, NextScript } from 'next/document';

import { APP_DESCRIPTION, APP_NAME } from '../consts/app';

export default function Document() {
  return (
    <Html>
      <Head>
        <meta charSet="utf-8" />

        {/* ?v=2: browsers keep a favicon long after it changes, and these replaced Hyperlane's */}
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png?v=2" />
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png?v=2" />
        <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png?v=2" />
        <link rel="manifest" href="/site.webmanifest?v=2" />
        <link rel="shortcut icon" href="/favicon.png?v=2" />
        <meta name="msapplication-TileColor" content="#06060a" />
        <meta name="theme-color" content="#06060a" />

        <meta name="application-name" content={APP_NAME} />
        <meta name="keywords" content={APP_NAME + ' Humanode Base Token Bridge'} />
        <meta name="description" content={APP_DESCRIPTION} />

        <meta name="HandheldFriendly" content="true" />
        <meta name="apple-mobile-web-app-title" content={APP_NAME} />
        <meta name="mobile-web-app-capable" content="yes" />

        {/* No og:url and no og:image: both take an absolute URL, and the page is exported once
            for every host it is served on. */}
        <meta property="og:title" content={APP_NAME} />
        <meta property="og:type" content="website" />
        <meta property="og:description" content={APP_DESCRIPTION} />
        {/* Synchronous same-origin script — blocks rendering to set theme before first paint.
            Inline version would be blocked by CSP (no unsafe-inline in script-src). */}
        {/* eslint-disable-next-line @next/next/no-sync-scripts */}
        <script src="/theme-init.js" />
        {/* Deploy-time settings (src/consts/deployTimeSettings.ts), set before the app's scripts
            read them; same-origin and synchronous for the same reason as theme-init.js. */}
        {/* eslint-disable-next-line @next/next/no-sync-scripts */}
        <script src="/config.js" />
      </Head>
      <body className="font-primary text-black">
        <Main />
        <NextScript />
      </body>
    </Html>
  );
}
