/**
 * Sankalp Tutorials – Design Tokens
 * Primary: Deep Navy (#1B2A4A)  Accent: Amber (#F59E0B)
 */
const colors = {
  light: {
    // Legacy aliases
    text: '#1B2A4A',
    tint: '#1B2A4A',

    // Core surfaces
    background: '#F8FAFC',
    foreground: '#1B2A4A',

    // Cards / elevated surfaces
    card: '#FFFFFF',
    cardForeground: '#1B2A4A',

    // Primary action
    primary: '#1B2A4A',
    primaryForeground: '#FFFFFF',

    // Secondary
    secondary: '#EFF6FF',
    secondaryForeground: '#1B2A4A',

    // Muted
    muted: '#F1F5F9',
    mutedForeground: '#64748B',

    // Accent (amber)
    accent: '#F59E0B',
    accentForeground: '#FFFFFF',

    // Semantic
    success: '#10B981',
    successLight: '#D1FAE5',
    warning: '#F97316',
    warningLight: '#FFEDD5',
    destructive: '#EF4444',
    destructiveForeground: '#FFFFFF',
    destructiveLight: '#FEE2E2',
    info: '#3B82F6',
    infoLight: '#DBEAFE',

    // Borders
    border: '#E2E8F0',
    input: '#E2E8F0',

    // Special
    overlay: 'rgba(27,42,74,0.5)',
    shadow: 'rgba(27,42,74,0.12)',
  },

  dark: {
    text: '#E2E8F0',
    tint: '#F59E0B',

    background: '#0D1626',
    foreground: '#E2E8F0',

    card: '#1B2A4A',
    cardForeground: '#E2E8F0',

    primary: '#F59E0B',
    primaryForeground: '#0D1626',

    secondary: '#243351',
    secondaryForeground: '#E2E8F0',

    muted: '#1E3050',
    mutedForeground: '#94A3B8',

    accent: '#F59E0B',
    accentForeground: '#0D1626',

    success: '#10B981',
    successLight: '#064E3B',
    warning: '#F97316',
    warningLight: '#431407',
    destructive: '#EF4444',
    destructiveForeground: '#FFFFFF',
    destructiveLight: '#450A0A',
    info: '#3B82F6',
    infoLight: '#1E3A5F',

    border: '#2D3F5C',
    input: '#2D3F5C',

    overlay: 'rgba(0,0,0,0.6)',
    shadow: 'rgba(0,0,0,0.4)',
  },

  // Shared constants
  radius: 12,
  navy: '#1B2A4A',
  amber: '#F59E0B',
};

export default colors;
