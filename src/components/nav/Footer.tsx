import Image from 'next/image';

import { config } from '../../consts/config';
import HyperlaneLogo from '../../images/logos/hyperlane-logo.svg';
import { NavItem, navLinks } from './Nav';

export function Footer() {
  return (
    <footer className="footer-root relative text-white">
      <div className="footer-inner relative px-8 pb-5 pt-2 sm:pt-0">
        <div className="flex flex-col items-center justify-between gap-4">
          <PoweredBy />
          <FooterNav />
          <FooterLegal />
        </div>
      </div>
    </footer>
  );
}

// The bridge runs on Hyperlane's open-source contracts and agents, deployed and operated by
// Humanode, so the footer credits the technology rather than "Connected by Hyperlane".
function PoweredBy() {
  return (
    <div className="flex items-center gap-2.5 font-secondary text-md font-light text-gray-700 dark:text-foreground-secondary">
      <span>Powered by</span>
      <Image
        src={HyperlaneLogo}
        height={14}
        alt=""
        className="h-4 w-auto brightness-0 dark:invert"
      />
      <span>Hyperlane tech</span>
    </div>
  );
}

function FooterNav() {
  return (
    <nav className="hidden text-md font-medium lg:block">
      <ul className="flex gap-9">
        {navLinks.map((item) => (
          <li key={item.title}>
            <NavItem item={item} className="dark:text-primary-50 dark:hover:text-white" />
          </li>
        ))}
      </ul>
    </nav>
  );
}

// The legal documents are hosted outside the app, at the URLs of its settings. Each is linked
// only when its URL is set, and is https: the setting is the deployment's, and an href takes
// whatever scheme it is given.
const legalLinks = [
  { title: 'Terms of Service', url: config.termsOfServiceUrl },
  { title: 'Privacy Notice', url: config.privacyNoticeUrl },
].filter((link): link is { title: string; url: string } => !!link.url?.startsWith('https://'));

function FooterLegal() {
  if (!legalLinks.length) return null;
  return (
    <div className="footer-legal flex gap-6 text-xs text-primary-500 dark:text-primary-50">
      {legalLinks.map(({ title, url }) => (
        <a
          key={title}
          className="underline-offset-2 hover:underline"
          href={url}
          target="_blank"
          rel="noopener noreferrer"
        >
          {title}
        </a>
      ))}
    </div>
  );
}
