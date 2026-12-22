import { escXml, getLanguageColor } from './theme.mjs';
import { wrapSvgCard, renderSampleBadge } from './svg.mjs';
import { renderIconSvg } from './icons.mjs';
import { computeStreakMetrics } from './sample-data.mjs';

function wrapTextLines(text, maxChars, maxLines = 2) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  const lines = [];
  let current = '';
  for (const w of words) {
    const candidate = current ? `${current} ${w}` : w;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = w;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function getContributionLevel(count) {
  if (count <= 0) return 0;
  if (count <= 2) return 1;
  if (count <= 4) return 2;
  if (count <= 7) return 3;
  return 4;
}

export async function renderStreakCard({ data, theme }) {
  const width = 1280;
  const height = 310;
  const weeks = (data.weeks || []).slice(-52);
  const metrics = computeStreakMetrics(weeks);

  const graphX = 36;
  const graphY = 104;
  const step = 15;
  const sqSize = 12;

  const rects = [];
  let dayGlobalIdx = 0;
  for (let w = 0; w < weeks.length; w++) {
    const days = weeks[w].days || [];
    for (let d = 0; d < days.length; d++) {
      const count = Number(days[d].count ?? 0);
      const level = getContributionLevel(count);
      const x = graphX + w * step;
      const y = graphY + d * step;

      const inLongest =
        metrics.longest.length > 0 &&
        dayGlobalIdx >= metrics.longest.startIndex &&
        dayGlobalIdx <= metrics.longest.endIndex;

      if (inLongest) {
        const streakPos = dayGlobalIdx - metrics.longest.startIndex;
        const delay = (0.9 + streakPos * 0.05).toFixed(3);
        rects.push(
          `<rect x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="2.5" fill="${theme.squares[4]}" stroke="${theme.text}" stroke-width="1" class="anim-streak-lit" style="animation-delay:${delay}s"/>`
        );
      } else {
        const delay = (0.04 + w * 0.014).toFixed(3);
        rects.push(
          `<rect x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="2.5" fill="${theme.squares[level]}" class="anim-pop" style="animation-delay:${delay}s"/>`
        );
      }
      dayGlobalIdx++;
    }
  }

  const totalStr = metrics.total.toLocaleString('en-US');
  const currentStr = `${metrics.current}d`;
  const longestStr = `${metrics.longest.length}d`;
  const rangeStr = metrics.longest.start
    ? `${metrics.longest.start} -> ${metrics.longest.end}`
    : 'No streak yet';

  const panelX = 852;
  const panelW = 392;

  const extraCss = `
    .anim-streak-lit {
      transform-box: fill-box;
      transform-origin: center;
      animation: streakLit 12s ease-out infinite both;
    }
    @keyframes streakLit {
      0% { opacity: 0; transform: scale(0.4); fill: ${theme.squares[2]}; }
      4% { opacity: 1; transform: scale(1.22); fill: ${theme.accent}; }
      8% { opacity: 1; transform: scale(1); fill: ${theme.squares[4]}; }
      84% { opacity: 1; transform: scale(1); fill: ${theme.squares[4]}; }
      90% { opacity: 0; transform: scale(0.5); }
      100% { opacity: 0; transform: scale(0.5); }
    }
    @media (prefers-reduced-motion: reduce) {
      .anim-streak-lit {
        animation: none !important;
        opacity: 1 !important;
        transform: none !important;
        fill: ${theme.squares[4]} !important;
      }
    }
  `;

  const legendColors = theme.squares
    .map((c, i) => `<rect x="${graphX + 54 + i * 16}" y="232" width="12" height="12" rx="2.5" fill="${c}"/>`)
    .join('');

  const body = `
    <text x="36" y="44" font-size="15" font-weight="700" fill="${theme.text}">CONTRIBUTION STREAK</text>
    ${data.isSample ? renderSampleBadge(theme, width - 132, 26) : ''}
    <line x1="36" y1="58" x2="${width - 36}" y2="58" stroke="${theme.border}" stroke-width="1"/>

    <text x="${graphX}" y="86" font-size="12" font-weight="400" fill="${theme.secondary}">Last 52 weeks (longest streak highlighted)</text>
    ${rects.join('\n    ')}
    <text x="${graphX}" y="242" font-size="11" font-weight="400" fill="${theme.secondary}">Less</text>
    ${legendColors}
    <text x="${graphX + 142}" y="242" font-size="11" font-weight="400" fill="${theme.secondary}">More</text>

    <g class="anim-fade" style="animation-delay:0.25s">
      <rect x="${panelX}" y="78" width="${panelW}" height="62" rx="10" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1"/>
      <text x="${panelX + 18}" y="102" font-size="11" font-weight="400" fill="${theme.secondary}">TOTAL CONTRIBUTIONS</text>
      <text x="${panelX + 18}" y="126" font-size="20" font-weight="700" fill="${theme.text}">${escXml(totalStr)}</text>
    </g>

    <g class="anim-fade" style="animation-delay:0.4s">
      <rect x="${panelX}" y="148" width="${panelW}" height="62" rx="10" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1"/>
      <text x="${panelX + 18}" y="172" font-size="11" font-weight="400" fill="${theme.secondary}">CURRENT STREAK</text>
      <text x="${panelX + 18}" y="196" font-size="20" font-weight="700" fill="${theme.text}">${escXml(currentStr)}</text>
    </g>

    <g class="anim-fade" style="animation-delay:0.55s">
      <rect x="${panelX}" y="218" width="${panelW}" height="68" rx="10" fill="${theme.surface}" stroke="${theme.accent}" stroke-width="1"/>
      <text x="${panelX + 18}" y="241" font-size="11" font-weight="700" fill="${theme.accent}">LONGEST STREAK</text>
      <text x="${panelX + 18}" y="266" font-size="20" font-weight="700" fill="${theme.text}">${escXml(longestStr)}</text>
      <text x="${panelX + panelW - 18}" y="265" text-anchor="end" font-size="11" font-weight="400" fill="${theme.secondary}">${escXml(rangeStr)}</text>
    </g>
  `;

  const fontChars = `CONTRIBUTION STREAK Sample data Last 52 weeks (longest streak highlighted) Less More TOTAL CONTRIBUTIONS CURRENT STREAK LONGEST STREAK ${totalStr}${currentStr}${longestStr}${rangeStr}`;

  return wrapSvgCard({
    width,
    height,
    theme,
    title: 'Contribution Streak',
    textForFont: fontChars,
    extraCss,
    body,
  });
}

export async function renderProjectsHeadingCard({ config, theme }) {
  const width = 1280;
  const height = 76;
  const count = (config.projects || []).length;

  const squares = [0, 1, 2, 3, 4]
    .map((lvl, i) => {
      const delay = (0.06 + i * 0.08).toFixed(2);
      return `<rect x="${36 + i * 16}" y="30" width="12" height="12" rx="3" fill="${theme.squares[lvl]}" class="anim-pop" style="animation-delay:${delay}s"/>`;
    })
    .join('');

  const body = `
    ${squares}
    <text x="128" y="42" font-size="16" font-weight="700" fill="${theme.text}">FEATURED PROJECTS</text>
    <text x="${width - 36}" y="42" text-anchor="end" font-size="12" font-weight="400" fill="${theme.secondary}">${count} repositories</text>
  `;

  return wrapSvgCard({
    width,
    height,
    theme,
    title: 'Featured Projects',
    textForFont: `FEATURED PROJECTS ${count} repositories`,
    body,
  });
}

export async function renderProjectCard({ project, index, theme }) {
  const width = 630;
  const height = 216;
  const name = project.name || `project-${index + 1}`;
  const descLines = wrapTextLines(project.description || '', 58, 2);
  const lang = project.language || 'Code';
  const langColor = getLanguageColor(lang, theme);
  const tags = (project.tags || []).slice(0, 3);

  let fontChars = `${name}${descLines.join('')}${lang}↗`;
  const baseDelay = 0.08 + index * 0.12;

  // Repo icon (simple line icon)
  const repoIcon = `
    <g transform="translate(28, 28)">
      <path d="M4 3h11a2 2 0 0 1 2 2v14l-5-3-5 3V5a2 2 0 0 1 2-2z" fill="none" stroke="${theme.accent}" stroke-width="1.8" stroke-linejoin="round"/>
    </g>
  `;

  const descSvg = descLines
    .map(
      (line, i) =>
        `<text x="28" y="${88 + i * 24}" font-size="13" font-weight="400" fill="${theme.secondary}">${escXml(line)}</text>`
    )
    .join('\n    ');

  let tagX = 160;
  const tagsSvg = tags
    .map((tag, i) => {
      const label = `#${tag}`;
      fontChars += label;
      const pillW = Math.max(54, label.length * 8.2 + 20);
      const x = tagX;
      tagX += pillW + 8;
      const delay = (baseDelay + 0.18 + i * 0.08).toFixed(2);
      return `
      <g class="anim-pop" style="animation-delay:${delay}s">
        <rect x="${x}" y="158" width="${pillW.toFixed(0)}" height="24" rx="6" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1"/>
        <text x="${(x + pillW / 2).toFixed(1)}" y="174" text-anchor="middle" font-size="11" font-weight="400" fill="${theme.secondary}">${escXml(label)}</text>
      </g>`;
    })
    .join('\n    ');

  const body = `
    <g class="anim-fade" style="animation-delay:${baseDelay.toFixed(2)}s">
      ${repoIcon}
      <text x="56" y="45" font-size="17" font-weight="700" fill="${theme.text}">${escXml(name)}</text>
      <text x="${width - 28}" y="45" text-anchor="end" font-size="16" font-weight="700" fill="${theme.accent}">↗</text>
      <line x1="28" y1="62" x2="${width - 28}" y2="62" stroke="${theme.border}" stroke-width="1"/>
      ${descSvg}
    </g>

    <g class="anim-pop" style="animation-delay:${(baseDelay + 0.12).toFixed(2)}s">
      <circle cx="35" cy="170" r="6" fill="${langColor}"/>
      <text x="48" y="174" font-size="12" font-weight="700" fill="${theme.text}">${escXml(lang)}</text>
    </g>
    ${tagsSvg}
  `;

  return wrapSvgCard({
    width,
    height,
    theme,
    title: `Project: ${name}`,
    textForFont: fontChars,
    body,
  });
}

export async function renderLinkCard({ link, index, theme }) {
  const width = 300;
  const height = 100;
  const label = link.label || 'Link';
  const handle = link.handle || '';
  const iconKey = link.icon || label;
  const delay = (0.08 + index * 0.1).toFixed(2);

  const iconSvg = renderIconSvg(iconKey, {
    x: 34,
    y: 34,
    size: 32,
    color: theme.text,
  });

  const body = `
    <g class="anim-flip" style="animation-delay:${delay}s">
      <rect x="20" y="20" width="60" height="60" rx="12" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1"/>
      ${iconSvg}
      <text x="96" y="45" font-size="16" font-weight="700" fill="${theme.text}">${escXml(label)}</text>
      <text x="96" y="68" font-size="12" font-weight="400" fill="${theme.secondary}">${escXml(handle)}</text>
      <text x="${width - 22}" y="38" text-anchor="end" font-size="14" font-weight="700" fill="${theme.accent}">↗</text>
    </g>
  `;

  return wrapSvgCard({
    width,
    height,
    theme,
    title: `${label} (${handle})`,
    textForFont: `${label}${handle}↗`,
    body,
    radius: 14,
  });
}

export async function renderFooterCard({ theme }) {
  const width = 1280;
  const height = 140;
  const totalSquares = 48;
  const startX = 36;
  const sqSize = 18;
  const step = 25;

  const barSquares = [];
  for (let i = 0; i < totalSquares; i++) {
    const x = startX + i * step;
    const shadeIdx = Math.min(4, Math.max(1, Math.ceil(((i + 1) / totalSquares) * 4)));
    const delay = (0.1 + i * 0.032).toFixed(3);
    barSquares.push(
      `<rect x="${x}" y="62" width="${sqSize}" height="${sqSize}" rx="4" fill="${theme.squares[shadeIdx]}" class="anim-pop" style="animation-delay:${delay}s"/>`
    );
  }

  const body = `
    <text x="36" y="42" font-size="14" font-weight="700" fill="${theme.text}" class="anim-fade" style="animation-delay:0.05s">$ git push origin main</text>
    <text x="${width - 36}" y="42" text-anchor="end" font-size="13" font-weight="700" fill="${theme.accent}" class="anim-fade" style="animation-delay:1.75s">Everything up-to-date</text>
    ${barSquares.join('\n    ')}
    <text x="36" y="112" font-size="12" font-weight="400" fill="${theme.secondary}" class="anim-fade" style="animation-delay:1.8s">branch 'main' up to date with 'origin/main'</text>
  `;

  return wrapSvgCard({
    width,
    height,
    theme,
    title: 'git push origin main — Everything up-to-date',
    textForFont: "$ git push origin main Everything up-to-date branch 'main' up to date with 'origin/main'",
    body,
  });
}
