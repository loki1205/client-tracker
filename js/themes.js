/* Ready-made colour themes and fonts. To add a theme, copy a line in THEMES and change the colours. */
'use strict';

const THEMES = {
  //          name             page       surface    text       accent     menu
  bahi:     ['Bahi khata',    '#F6F3F6', '#FFFFFF', '#2A1820', '#9B1B30', '#8A1529'],
  indigo:   ['Indigo dye',    '#F0F2F9', '#FFFFFF', '#1A1E42', '#3A3FB0', '#23276B'],
  monsoon:  ['Monsoon',       '#EBF3F3', '#FFFFFF', '#0F2E2E', '#0B6B68', '#0C4A4A'],
  marigold: ['Marigold',      '#FBF8EC', '#FFFFFF', '#33260A', '#9A5800', '#F2B233'],
  mint:     ['Mint',          '#F1F7F2', '#FFFFFF', '#17301F', '#1F7A45', '#D5EADA'],
  jamun:    ['Jamun',         '#F6F1F8', '#FFFFFF', '#2C1638', '#7A2E9A', '#4A1B60'],
  sky:      ['Clear sky',     '#EFF6FC', '#FFFFFF', '#12283A', '#0B68A8', '#CFE6F7'],
  rose:     ['Gulabi',        '#FDF2F5', '#FFFFFF', '#3A1524', '#C02660', '#F7C9D8'],
  forest:   ['Forest',        '#F1F3EC', '#FFFFFF', '#1E2A17', '#4B6B22', '#2C3F1B'],
  chai:     ['Chai',          '#F5F0EB', '#FFFFFF', '#30211A', '#855032', '#4B3024'],
  slate:    ['Slate',         '#F2F4F6', '#FFFFFF', '#1D2430', '#3D4F68', '#FFFFFF'],
  print:    ['Newsprint',     '#FFFFFF', '#FFFFFF', '#000000', '#000000', '#000000'],
};
const COLOR_KEYS = ['page', 'surface', 'ink', 'accent', 'side', 'late', 'due', 'paid'];
const COLOR_LABELS = { page: 'Page background', surface: 'Rows and boxes', ink: 'Text', accent: 'Buttons and links', side: 'Menu', late: 'Late', due: 'Payment pending', paid: 'Paid' };

/* The colours of a theme in light or dark mode. Dark versions are worked out from the accent. */
function themeColors(id, mode) {
  const [, page, surface, ink, accent, side] = THEMES[id] || THEMES.bahi;
  if (mode === 'dark') {
    return {
      page: mix(accent, '#121115', .09), surface: mix(accent, '#1F1D23', .1), ink: '#F2EEF1',
      accent: mix(accent, '#FFFFFF', id === 'print' ? .1 : .5), side: mix(accent, '#09080B', .3),
      late: '#FF9A62', due: '#F0C04A', paid: '#6FD09A',
    };
  }
  return { page, surface, ink, accent, side, late: '#B8430A', due: '#8A6100', paid: '#17733F' };
}

const FONTS = {
  anek: ['Anek Latin', "'Anek Latin', sans-serif"],
  figtree: ['Figtree', "'Figtree', sans-serif"],
  bricolage: ['Bricolage Grotesque', "'Bricolage Grotesque', sans-serif"],
  sora: ['Sora', "'Sora', sans-serif"],
  nunito: ['Nunito', "'Nunito', sans-serif"],
  source: ['Source Serif', "'Source Serif 4', serif"],
  fraunces: ['Fraunces', "'Fraunces', serif"],
  mono: ['JetBrains Mono', "'JetBrains Mono', monospace"],
  system: ['Your device font', 'system-ui, sans-serif'],
};

const isDark = () => {
  const m = state.settings.mode;
  return m === 'dark' || (m === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
};
const currentMode = () => (isDark() ? 'dark' : 'light');
const currentColors = () => ({ ...themeColors(state.settings.theme, currentMode()), ...state.settings.colors[currentMode()] });

/* Pushes every visual setting into CSS variables and data attributes. */
function applyLook() {
  const s = state.settings, c = currentColors(), root = document.documentElement, st = root.style;
  COLOR_KEYS.forEach((k) => st.setProperty('--' + k, c[k]));
  st.setProperty('--on-accent', textOn(c.accent));
  st.setProperty('--on-side', textOn(c.side));
  st.setProperty('--font-head', FONTS[s.fontHead][1]);
  st.setProperty('--font-body', FONTS[s.fontBody][1]);
  st.setProperty('--size', s.textSize + 'px');
  st.setProperty('--head-scale', s.headSize / 100);
  st.setProperty('--head-weight', s.headWeight);
  st.setProperty('--r', s.radius + 'px');
  st.setProperty('--bw', s.border + 'px');
  st.setProperty('--pattern', s.patternStrength + '%');
  root.dataset.mode = currentMode();
  root.style.colorScheme = isDark() ? 'dark' : 'light';
  ['density', 'rows', 'shadow', 'buttons', 'nav', 'width', 'pattern', 'sideDetail', 'motion', 'avatarShape'].forEach((k) => { root.dataset[k] = s[k]; });
  document.title = s.appName || 'Client Khata';
}
