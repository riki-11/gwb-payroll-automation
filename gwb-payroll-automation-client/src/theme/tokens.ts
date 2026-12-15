// The one place colours are written down (vault DESIGN.md, roles §3).
// Components use the CSS variables (`var(--brand-solid)`), never a hex.
const stone = { 100: '#F5F5F4', 200: '#E7E5E4', 300: '#D6D3D1', 500: '#78716C', 600: '#57534E', 700: '#44403C', 800: '#292524', 900: '#1C1917' };
const green = { 50: '#EEF3EC', 100: '#DCE7D8', 700: '#3A6642', 800: '#2F5233', 900: '#27452B' };

export const tokens = {
  'bg-app': '#FAF9F7',
  'bg-header': '#FFFFFF',
  'bg-surface': '#FFFFFF',
  'bg-subtle': stone[100],
  'bg-scrim': 'rgba(28,25,23,.32)',
  'brand-solid': green[800],
  'brand-hover': green[700],
  'brand-pressed': green[900],
  'brand-surface': green[50],
  'brand-border': green[100],
  'brand-logo': '#EC5743',
  'text-primary': stone[900],
  'text-strong': stone[800],
  'text-body': stone[700],
  'text-muted': stone[600],
  'text-secondary': stone[500],
  'text-on-brand': '#FFFFFF',
  'text-brand': green[800],
  'border-default': stone[200],
  'border-strong': stone[300],
  'focus-ring': 'rgba(47,82,51,.25)',
  'status-success-bg': green[50],
  'status-success-fg': green[800],
  'status-attention-bg': '#FBF0CF',
  'status-attention-fg': '#7A5200',
  'status-attention-border': '#EBD9A3',
  'status-attention-row': '#FFFAEB',
  'status-attention-bar': '#E2B84A',
  'status-failed-bg': '#FBE3E0',
  'status-failed-fg': '#7F1D1D',
  'status-neutral-bg': stone[100],
  'status-neutral-fg': stone[600],
  'shadow-card': '0 1px 2px rgba(28,25,23,.05)',
  'shadow-seg': '0 1px 2px rgba(28,25,23,.08)',
  'shadow-dialog': '0 20px 25px -5px rgba(28,25,23,.12), 0 8px 10px -6px rgba(28,25,23,.1)',
} as const;

export function applyTokens(el: HTMLElement = document.documentElement) {
  for (const [k, v] of Object.entries(tokens)) el.style.setProperty(`--${k}`, v);
}

// Vuetify components left in the app (editors, menus) read the same values.
export const vuetifyTheme = {
  defaultTheme: 'gwb',
  themes: {
    gwb: {
      dark: false,
      colors: {
        background: tokens['bg-app'],
        surface: tokens['bg-surface'],
        primary: tokens['brand-solid'],
        secondary: tokens['text-muted'],
        success: tokens['status-success-fg'],
        warning: tokens['status-attention-fg'],
        error: tokens['status-failed-fg'],
        info: tokens['text-muted'],
      },
    },
  },
};
