import * as simpleIcons from 'simple-icons';

const ICON_ALIASES = {
  javascript: 'siJavascript',
  js: 'siJavascript',
  typescript: 'siTypescript',
  ts: 'siTypescript',
  'node.js': 'siNodedotjs',
  nodejs: 'siNodedotjs',
  react: 'siReact',
  'next.js': 'siNextdotjs',
  nextjs: 'siNextdotjs',
  html5: 'siHtml5',
  html: 'siHtml5',
  css3: 'siCss',
  css: 'siCss',
  'tailwind css': 'siTailwindcss',
  tailwindcss: 'siTailwindcss',
  tailwind: 'siTailwindcss',
  express: 'siExpress',
  firebase: 'siFirebase',
  mongodb: 'siMongodb',
  postgresql: 'siPostgresql',
  postgres: 'siPostgresql',
  git: 'siGit',
  docker: 'siDocker',
  python: 'siPython',
  linux: 'siLinux',
  instagram: 'siInstagram',
  github: 'siGithub',
  gmail: 'siGmail',
  x: 'siX',
  twitter: 'siX',
  youtube: 'siYoutube',
  discord: 'siDiscord',
  vercel: 'siVercel',
  rust: 'siRust',
  go: 'siGo',
  graphql: 'siGraphql',
  prisma: 'siPrisma',
  redis: 'siRedis',
};

// Crisp 24x24 custom icons for icons not in simple-icons or line-icon fallbacks
const CUSTOM_ICONS = {
  linkedin: {
    type: 'fill',
    path: 'M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z',
    hex: '0A66C2',
  },
  mail: {
    type: 'stroke',
    paths: [
      'M4 6h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z',
      'M22 8l-10 6L2 8',
    ],
    hex: 'E1141A',
  },
  email: {
    type: 'stroke',
    paths: [
      'M4 6h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z',
      'M22 8l-10 6L2 8',
    ],
    hex: 'E1141A',
  },
};

const FALLBACK_LINE_ICON = {
  type: 'stroke',
  paths: ['M8 9l-4 3 4 3', 'M16 9l4 3-4 3', 'M13.5 6l-3 12'],
  hex: null,
};

export function renderIconSvg(name, { x = 0, y = 0, size = 24, color = 'currentColor' } = {}) {
  const key = String(name || '').trim().toLowerCase();

  if (CUSTOM_ICONS[key]) {
    const icon = CUSTOM_ICONS[key];
    const scale = (size / 24).toFixed(4);
    if (icon.type === 'fill') {
      return `<g transform="translate(${x}, ${y}) scale(${scale})"><path d="${icon.path}" fill="${color}"/></g>`;
    }
    const paths = icon.paths
      .map(
        (d) =>
          `<path d="${d}" fill="none" stroke="${color}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`
      )
      .join('');
    return `<g transform="translate(${x}, ${y}) scale(${scale})">${paths}</g>`;
  }

  let siKey = ICON_ALIASES[key];
  if (!siKey) {
    const normalized = key.replace(/[^a-z0-9]/g, '');
    if (normalized) {
      siKey = 'si' + normalized.charAt(0).toUpperCase() + normalized.slice(1);
    }
  }

  const iconObj = siKey ? simpleIcons[siKey] : null;
  const scale = (size / 24).toFixed(4);

  if (iconObj && iconObj.path) {
    return `<g transform="translate(${x}, ${y}) scale(${scale})"><path d="${iconObj.path}" fill="${color}"/></g>`;
  }

  const fallbackPaths = FALLBACK_LINE_ICON.paths
    .map(
      (d) =>
        `<path d="${d}" fill="none" stroke="${color}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/>`
    )
    .join('');
  return `<g transform="translate(${x}, ${y}) scale(${scale})">${fallbackPaths}</g>`;
}
