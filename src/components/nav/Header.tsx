import { DropdownMenu } from '@humanode-hyperlane/widgets';
import Image from 'next/image';
import Link from 'next/link';

import { useTheme } from '../../features/theme/ThemeContext';
import { ConnectWalletButton } from '../../features/wallet/ConnectWalletButton';
import HumanodeMark from '../../images/logos/humanode-mark.png';
import { HamburgerIcon } from '../icons/HamburgerIcon';
import { HumanodeWordmark } from '../icons/HumanodeWordmark';
import { NavItem, navLinks } from './Nav';

export function Header() {
  const { themeMode, toggleThemeMode } = useTheme();
  const nextThemeMode = themeMode === 'dark' ? 'light' : 'dark';
  const nextThemeLabel = nextThemeMode === 'dark' ? 'Lights out' : 'Lights on';

  return (
    <header className="relative flex w-full items-center justify-between bg-primary-25 px-4 py-3 shadow-app-header lg:justify-center lg:bg-transparent lg:px-6 lg:pb-2 lg:pt-3 lg:shadow-none dark:border-b dark:border-primary-300/[0.24] dark:bg-background/[0.88] dark:shadow-app-header-dark lg:dark:border-b-0 lg:dark:bg-transparent lg:dark:shadow-none">
      {/* Mobile/Tablet: Logo + Hamburger Menu */}
      <div className="flex items-center gap-3 lg:hidden">
        <Link href="/" aria-label="Homepage">
          <Image src={HumanodeMark} width={36} alt="" className="h-auto" />
        </Link>
        <DropdownMenu
          button={<HamburgerIcon width={20} height={19} />}
          buttonClassname="rounded p-2 text-primary-500 data-[open]:bg-primary-25 data-[open]:shadow-[inset_4px_4px_4px_rgba(249,102,39,0.1)] data-[open]:text-white dark:bg-white/[0.08] dark:text-foreground-primary dark:data-[open]:bg-primary-300/25 dark:data-[open]:ring-1 dark:data-[open]:ring-primary-300/45 dark:data-[open]:text-white"
          menuClassname="py-4 dark:border dark:border-primary-300/35 dark:bg-surface dark:shadow-menu-dark"
          menuItems={navLinks.map((item) => (
            <NavItem
              key={item.title}
              item={item}
              className="w-full gap-3 px-6 py-2 hover:bg-primary-50/30 dark:text-foreground-primary dark:hover:bg-primary-300/[0.16] dark:[&_path]:fill-current dark:[&_path]:stroke-current"
            />
          ))}
        />
      </div>

      {/* Desktop: Centered Logo, assembled here: Humanode's mark and wordmark, and the word
          below them */}
      <Link href="/" aria-label="Homepage" className="hidden flex-col py-2 lg:flex">
        <div className="flex items-center">
          <Image src={HumanodeMark} width={40} alt="" className="h-auto" />
          <HumanodeWordmark className="ml-2.5 w-[150px] text-black dark:text-white" />
        </div>
        {/* Right-aligned below the wordmark; the negative right margin cancels the tracking after
            the last letter */}
        <span className="-mr-[0.3em] -mt-2 self-end font-secondary text-[15px] font-light uppercase leading-none tracking-[0.3em] text-primary-500">
          Warp Bridge
        </span>
      </Link>

      <div className="flex items-center gap-2 lg:absolute lg:right-12">
        <button
          type="button"
          className={`${styles.themeToggle} theme-toggle`}
          onClick={toggleThemeMode}
          aria-label={`Switch to ${nextThemeMode} mode`}
          title={`Switch to ${nextThemeMode} mode`}
        >
          {nextThemeLabel}
        </button>
        <ConnectWalletButton />
      </div>
    </header>
  );
}

const styles = {
  themeToggle:
    'rounded-md border border-primary-500/35 bg-white/85 px-2.5 py-1 text-xs font-medium capitalize text-primary-900 transition-[background-color,border-color,color,box-shadow] duration-200 hover:border-primary-300/70 hover:bg-gray-950/90 hover:text-primary-25 focus-visible:outline-none focus-visible:shadow-[0_0_0_2px_rgba(154,13,255,0.25)] dark:border-primary-300/45 dark:bg-black/75 dark:text-primary-50 dark:hover:border-primary-500/55 dark:hover:bg-white/95 dark:hover:text-primary-900 dark:focus-visible:shadow-[0_0_0_2px_rgba(185,89,255,0.35)]',
};
