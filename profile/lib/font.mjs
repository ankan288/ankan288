import fs from 'node:fs/promises';
import path from 'node:path';
import subsetFont from 'subset-font';

const FONT_DIR = path.resolve('profile/fonts');
const REGULAR_PATH = path.join(FONT_DIR, 'JetBrainsMono-Regular.ttf');
const BOLD_PATH = path.join(FONT_DIR, 'JetBrainsMono-Bold.ttf');

let cachedRegular = null;
let cachedBold = null;

async function loadFontBuffers() {
  if (!cachedRegular) {
    cachedRegular = await fs.readFile(REGULAR_PATH);
  }
  if (!cachedBold) {
    cachedBold = await fs.readFile(BOLD_PATH);
  }
  return { regular: cachedRegular, bold: cachedBold };
}

/**
 * Subset JetBrains Mono (400 & 700) to only the characters used in the card,
 * and return CSS @font-face rules with embedded base64 WOFF2 data URIs.
 */
export async function buildEmbeddedFontCss(textContent) {
  const { regular, bold } = await loadFontBuffers();
  const uniqueChars = Array.from(new Set((textContent || ' ') + ' ')).join('');

  const [regularWoff2, boldWoff2] = await Promise.all([
    subsetFont(regular, uniqueChars, { targetFormat: 'woff2' }),
    subsetFont(bold, uniqueChars, { targetFormat: 'woff2' }),
  ]);

  const regularB64 = Buffer.from(regularWoff2).toString('base64');
  const boldB64 = Buffer.from(boldWoff2).toString('base64');

  return [
    `@font-face {`,
    `  font-family: 'JetBrains Mono';`,
    `  font-style: normal;`,
    `  font-weight: 400;`,
    `  src: url('data:font/woff2;base64,${regularB64}') format('woff2');`,
    `}`,
    `@font-face {`,
    `  font-family: 'JetBrains Mono';`,
    `  font-style: normal;`,
    `  font-weight: 700;`,
    `  src: url('data:font/woff2;base64,${boldB64}') format('woff2');`,
    `}`,
  ].join('\n');
}
