export const THEMES = {
  light: {
    name: 'light',
    bg: '#FBF3EC',
    surface: '#F6EAE1',
    border: '#EAD3CC',
    text: '#1E0B0C',
    secondary: '#7A5E5A',
    squares: ['#F1E2DD', '#F7C6BF', '#F08A80', '#E1141A', '#9A0B10'],
    avatarShades: [
      '#F1E2DD',
      '#F8D4CE',
      '#F5B3AA',
      '#EE857A',
      '#E1141A',
      '#BA0F15',
      '#84080D',
    ],
    accent: '#E1141A',
    accentSoft: '#F7C6BF',
  },
  dark: {
    name: 'dark',
    bg: '#140A0B',
    surface: '#1C0F11',
    border: '#2E1A1C',
    text: '#FBF3EC',
    secondary: '#A98F8B',
    squares: ['#24100F', '#5A0D12', '#9A1218', '#E1141A', '#FF5A5E'],
    avatarShades: [
      '#24100F',
      '#460B0E',
      '#6E0F14',
      '#9A1218',
      '#C9141A',
      '#E8353A',
      '#FF6B6F',
    ],
    accent: '#FF5A5E',
    accentSoft: '#5A0D12',
  },
};

export const LANGUAGE_COLORS = {
  JavaScript: '#F1E05A',
  TypeScript: '#3178C6',
  Python: '#3572A5',
  HTML: '#E34C26',
  CSS: '#563D7C',
  Shell: '#89E051',
  Go: '#00ADD8',
  Rust: '#DEA584',
  Java: '#B07219',
  'C++': '#F34B7D',
  C: '#555555',
  Dockerfile: '#384D54',
  SCSS: '#C6538C',
  Vue: '#41B883',
  Svelte: '#FF3E00',
};

export function getLanguageColor(lang, theme) {
  return LANGUAGE_COLORS[lang] || theme.accent;
}

export function escXml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function deterministicHash(input) {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const hex = ((h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0'));
  return hex.slice(0, 7);
}
