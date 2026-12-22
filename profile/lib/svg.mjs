import { buildEmbeddedFontCss } from './font.mjs';
import { escXml } from './theme.mjs';

export function baseAnimationCss() {
  return `
    * { box-sizing: border-box; }
    text {
      font-family: 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    }
    .anim-pop {
      transform-box: fill-box;
      transform-origin: center;
      animation: cardPop 12s cubic-bezier(0.22, 1, 0.36, 1) infinite both;
    }
    .anim-fade {
      animation: cardFade 12s ease-out infinite both;
    }
    .anim-drop {
      transform-box: fill-box;
      transform-origin: center;
      animation: cardDrop 12s cubic-bezier(0.22, 1, 0.36, 1) infinite both;
    }
    .anim-flip {
      transform-box: fill-box;
      transform-origin: center;
      animation: cardFlip 12s cubic-bezier(0.22, 1, 0.36, 1) infinite both;
    }
    .anim-line {
      animation: cardLine 12s ease-in-out infinite both;
    }
    .anim-bar {
      transform-box: fill-box;
      transform-origin: left center;
      animation: cardBar 12s ease-out infinite both;
    }

    @keyframes cardPop {
      0% { opacity: 0; transform: scale(0.35); }
      4% { opacity: 1; transform: scale(1.08); }
      7% { opacity: 1; transform: scale(1); }
      84% { opacity: 1; transform: scale(1); }
      90% { opacity: 0; transform: scale(0.45); }
      100% { opacity: 0; transform: scale(0.45); }
    }
    @keyframes cardFade {
      0% { opacity: 0; transform: translateY(4px); }
      6% { opacity: 1; transform: translateY(0); }
      84% { opacity: 1; transform: translateY(0); }
      90% { opacity: 0; transform: translateY(-2px); }
      100% { opacity: 0; transform: translateY(-2px); }
    }
    @keyframes cardDrop {
      0% { opacity: 0; transform: translateY(-24px) scale(0.85); }
      5% { opacity: 1; transform: translateY(2px) scale(1.02); }
      8% { opacity: 1; transform: translateY(0) scale(1); }
      84% { opacity: 1; transform: translateY(0) scale(1); }
      90% { opacity: 0; transform: translateY(6px) scale(0.85); }
      100% { opacity: 0; transform: translateY(6px) scale(0.85); }
    }
    @keyframes cardFlip {
      0% { opacity: 0; transform: scaleX(0.15) scaleY(0.85); }
      5% { opacity: 1; transform: scaleX(1.04) scaleY(1); }
      8% { opacity: 1; transform: scaleX(1) scaleY(1); }
      84% { opacity: 1; transform: scaleX(1) scaleY(1); }
      90% { opacity: 0; transform: scaleX(0.2) scaleY(0.85); }
      100% { opacity: 0; transform: scaleX(0.2) scaleY(0.85); }
    }
    @keyframes cardLine {
      0% { stroke-dashoffset: var(--len, 300); opacity: 0.2; }
      14% { stroke-dashoffset: 0; opacity: 1; }
      84% { stroke-dashoffset: 0; opacity: 1; }
      90% { stroke-dashoffset: var(--len, 300); opacity: 0.2; }
      100% { stroke-dashoffset: var(--len, 300); opacity: 0.2; }
    }
    @keyframes cardBar {
      0% { transform: scaleX(0); opacity: 0; }
      12% { transform: scaleX(1); opacity: 1; }
      84% { transform: scaleX(1); opacity: 1; }
      90% { transform: scaleX(0); opacity: 0; }
      100% { transform: scaleX(0); opacity: 0; }
    }

    @media (prefers-reduced-motion: reduce) {
      .anim-pop,
      .anim-fade,
      .anim-drop,
      .anim-flip,
      .anim-line,
      .anim-bar,
      .anim-custom {
        animation: none !important;
        opacity: 1 !important;
        transform: none !important;
        stroke-dashoffset: 0 !important;
      }
      .anim-hide-reduced {
        display: none !important;
      }
    }
  `;
}

export function renderSampleBadge(theme, x, y) {
  return `
    <g transform="translate(${x}, ${y})">
      <rect x="0" y="0" width="96" height="22" rx="6" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1"/>
      <text x="48" y="15" text-anchor="middle" font-size="10" font-weight="400" fill="${theme.secondary}">Sample data</text>
    </g>
  `;
}

export async function wrapSvgCard({
  width,
  height,
  theme,
  title,
  textForFont = '',
  extraCss = '',
  body = '',
  radius = 16,
}) {
  const fontCss = await buildEmbeddedFontCss(textForFont + title);
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escXml(title)}">
  <title>${escXml(title)}</title>
  <style>
${fontCss}
${baseAnimationCss()}
${extraCss}
  </style>
  <rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="${radius}" fill="${theme.bg}" stroke="${theme.border}" stroke-width="1.5"/>
  ${body}
</svg>
`;
}
