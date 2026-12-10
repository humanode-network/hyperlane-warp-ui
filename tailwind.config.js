/** @type {import('tailwindcss').Config} */

const defaultTheme = require('tailwindcss/defaultTheme');
const defaultColors = require('tailwindcss/colors');

module.exports = {
  content: ['./src/**/*.{js,ts,jsx,tsx}'],
  darkMode: ['selector', '[data-theme-mode="dark"]'],
  theme: {
    fontFamily: {
      // Outfit for words; Geist Mono for data, such as addresses and hashes
      primary: ['Outfit Variable', 'system-ui', 'sans-serif'],
      secondary: ['Outfit Variable', 'system-ui', 'sans-serif'],
      serif: ['Garamond', 'serif'],
    },
    screens: {
      all: '1px',
      xs: '480px',
      ...defaultTheme.screens,
    },
    extend: {
      colors: {
        black: '#010101',
        white: '#ffffff',
        cream: {
          100: '#FDFBFF',
          200: '#FCF9FE',
          300: '#F8F8FF',
        },
        gray: {
          ...defaultColors.gray,
          150: '#EBEDF0',
          250: '#404040',
          300: '#D9D9D9',
          350: '#6B6B6B',
          400: '#BFBFBF',
          450: '#B6B6B6',
          900: '#1F1F24', // Humanode: neutral, not the template's purple-grey
          950: '#141418',
        },
        // Humanode orange: 400 = og2, 500 = og, 700 = og-deep
        primary: {
          25: '#FFEFE6',
          50: '#FEE2D2',
          100: '#FEC9AC',
          200: '#FDAE84',
          300: '#FD9A63',
          400: '#FD8345',
          500: '#F96627',
          600: '#EC4D2B',
          700: '#E03430',
          800: '#B12823',
          900: '#7E1D19',
        },
        // Humanode rose (danger) in place of the template's pink
        accent: {
          25: '#FFF1F3',
          50: '#FFE1E7',
          100: '#FFC7D2',
          200: '#FFA3B5',
          300: '#FB7C95',
          400: '#F75D79',
          450: '#F43F5E',
          500: '#E5304F',
          600: '#D02745',
          700: '#AE1F39',
          800: '#8C1A2F',
          900: '#6B1424',
        },
        red: {
          100: '#EBBAB8',
          200: '#DF8D8A',
          300: '#D25F5B',
          400: '#C5312C',
          500: '#BF1B15',
          600: '#AB1812',
          700: '#85120E',
          800: '#5F0D0A',
          900: '#390806',
        },
        green: {
          50: '#34D399', // Humanode emerald: pass, success
          100: '#BED5C9',
          200: '#93BAA6',
          300: '#679F82',
          400: '#3C835E',
          500: '#27764d',
          600: '#236A45',
          700: '#1F5E3D',
          800: '#17462E',
          900: '#0F2F1E',
        },
        background: 'rgb(var(--color-background-rgb) / <alpha-value>)',
        surface: 'rgb(var(--color-surface-rgb) / <alpha-value>)',
        'foreground-primary': 'rgb(var(--color-text-primary-rgb) / <alpha-value>)',
        'foreground-secondary': 'rgb(var(--color-text-secondary-rgb) / <alpha-value>)',
        'foreground-muted': 'rgb(var(--color-text-muted-rgb) / <alpha-value>)',
        edge: 'rgb(var(--color-border-rgb) / <alpha-value>)',
      },
      fontSize: {
        xxs: '0.7rem',
        xs: '0.775rem',
        sm: '0.85rem',
        md: '0.95rem',
      },
      spacing: {
        88: '22rem',
        100: '26rem',
        112: '28rem',
        128: '32rem',
        144: '36rem',
      },
      borderRadius: {
        none: '0',
        // The design system's radii: bars, buttons, controls, actions and panels
        sm: '3px',
        DEFAULT: '9px',
        md: '10px',
        lg: '11px',
        '2xl': '18px',
        full: '9999px',
      },
      blur: {
        xs: '3px',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite;',
      },
      backgroundImage: ({ theme }) => ({
        'app-gradient': `radial-gradient(81.94% 51.02% at 50% 100%, ${theme('colors.primary.50')} 0%, ${theme('colors.cream.300')} 100%)`,
        // Humanode brand gradient: og2 -> og at 120deg
        'accent-gradient': `linear-gradient(120deg, ${theme('colors.primary.400')}, ${theme('colors.primary.500')})`,
        'error-gradient': `radial-gradient(61.48% 118.8% at 50.08% 92%, ${theme('colors.accent.300')} 0%, ${theme('colors.accent.450')} 100%)`,
        'card-gradient': `linear-gradient(180deg, ${theme('colors.white')} 0%, ${theme('colors.cream.200')} 100%)`,
        'tip-card-gradient': `radial-gradient(74.42% 40.45% at 50% 100%, ${theme('colors.primary.50')} 0%, ${theme('colors.cream.300')} 100%)`,
      }),
      boxShadow: ({ theme }) => ({
        'accent-glow': '0 0 32px rgba(249, 102, 39, 0.22)', // glow-og
        // Intentionally identical to accent-glow — error is differentiated via error-gradient background, not the glow
        'error-glow': `inset 2px 2px 13px 2px ${theme('colors.accent.100')}`,
        card: `0px 4px 6px ${theme('colors.gray.950')}1A`,
        button: `0 4px 6px ${theme('colors.gray.950')}1A`,
        'app-header': '0px 4px 7px rgba(0,0,0,0.05)',
        'app-header-dark': '0 8px 24px rgba(0,0,0,0.35)',
        input: `0 0 4px ${theme('colors.gray.400')}4D`,
        'menu-dark': '0 16px 36px rgba(0,0,0,0.45)',
      }),
      dropShadow: ({ theme }) => ({
        button: `0 4px 6px ${theme('colors.gray.950')}0D`,
      }),
      transitionProperty: {
        height: 'height, max-height',
        spacing: 'margin, padding',
      },
      maxWidth: {
        'xl-1': '39.5rem',
      },
    },
  },
  plugins: [],
};
