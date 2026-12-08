import { config } from '../../consts/config';
import { HyperlaneGradientLogo } from '../icons/HyperlaneGradientLogo';
import { NavItem, navLinks } from './Nav';

export function Footer() {
  return (
    <footer className="footer-root relative text-white">
      <div className="footer-inner relative px-8 pb-5 pt-2 sm:pt-0">
        <div className="flex flex-col items-center justify-between gap-4">
          <FooterLogo />
          <FooterNav />
          <FooterLegal />
        </div>
      </div>
    </footer>
  );
}

function FooterLogo() {
  return (
    <div className="flex items-center justify-center rounded-full border border-transparent bg-transparent px-[0.8rem] py-[0.35rem] dark:border-primary-300/40 dark:bg-white/[0.08] dark:shadow-[0_0_22px_rgba(154,13,255,0.24)]">
      <HyperlaneGradientLogo
        className="dark:[filter:saturate(1.2)_brightness(1.2)_drop-shadow(0_0_10px_rgba(185,89,255,0.45))]"
        width={219}
        height={18}
      />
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
