import { escXml, deterministicHash, getLanguageColor } from './theme.mjs';
import { wrapSvgCard, renderSampleBadge } from './svg.mjs';
import { renderIconSvg } from './icons.mjs';
import { rasterizePixelText } from './pixel-font.mjs';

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

export async function renderHeaderCard({ config, avatarMatrix, theme }) {
  const width = 1280;
  const height = 420;
  const nameText = String(config.headerName || config.username || 'ANKAN').toUpperCase();
  const roleText = config.role || 'Full stack developer';
  const locationText = config.location || '';
  const usernameText = `@${config.username || 'ankan288'}`;

  // Left: 40x40 avatar matrix
  const avatarX = 36;
  const avatarY = 30;
  const cellStep = 9;
  const cellSize = 7.4;
  const avatarRects = [];

  for (let r = 0; r < avatarMatrix.length; r++) {
    for (let c = 0; c < avatarMatrix[r].length; c++) {
      const shadeIdx = avatarMatrix[r][c];
      const fill = theme.avatarShades[shadeIdx] || theme.avatarShades[0];
      const x = (avatarX + c * cellStep).toFixed(1);
      const y = (avatarY + r * cellStep).toFixed(1);
      const delay = ((r + c) * 0.012).toFixed(3);
      const cls = shadeIdx === 0 ? '' : ' class="anim-pop"';
      const style = shadeIdx === 0 ? '' : ` style="animation-delay:${delay}s"`;
      avatarRects.push(
        `<rect x="${x}" y="${y}" width="${cellSize}" height="${cellSize}" rx="2" fill="${fill}"${cls}${style}/>`
      );
    }
  }

  // Right: 5x7 pixel font on a contribution-style grid
  const pixel = rasterizePixelText(nameText);
  const padCols = 4;
  const padRows = 2;
  const gridCols = Math.max(35, pixel.width + padCols * 2);
  const gridRows = pixel.height + padRows * 2; // 11 rows
  const gridAreaX = 438;
  const gridAreaY = 48;
  const maxGridW = 804;
  const step = Math.min(20, Math.floor(maxGridW / gridCols));
  const sqSize = Math.max(10, step - 3);
  const totalGridW = gridCols * step - 3;
  const startX = gridAreaX + Math.floor((maxGridW - totalGridW) / 2);
  const offsetCol = Math.floor((gridCols - pixel.width) / 2);

  const nameSquares = [];
  for (let r = 0; r < gridRows; r++) {
    for (let c = 0; c < gridCols; c++) {
      const pr = r - padRows;
      const pc = c - offsetCol;
      const isLit =
        pr >= 0 &&
        pr < pixel.height &&
        pc >= 0 &&
        pc < pixel.width &&
        pixel.rows[pr][pc];

      const x = startX + c * step;
      const y = gridAreaY + r * step;
      const seed = (r * 31 + c * 17) % 11;
      const bgLevel = seed >= 9 ? 1 : 0;
      const bgFill = theme.squares[bgLevel];

      if (isLit) {
        const delay = (0.15 + c * 0.035).toFixed(3);
        nameSquares.push(
          `<rect x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="3" fill="${theme.squares[4]}" class="anim-name-lit" style="animation-delay:${delay}s"/>`
        );
      } else {
        const delay = ((r + c) * 0.008).toFixed(3);
        nameSquares.push(
          `<rect x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="3" fill="${bgFill}" class="anim-pop" style="animation-delay:${delay}s"/>`
        );
      }
    }
  }

  const gridBottom = gridAreaY + gridRows * step;
  const roleLines = wrapTextLines(roleText, 56, 2);
  const roleSvg = roleLines
    .map(
      (line, idx) =>
        `<text x="${gridAreaX}" y="${gridBottom + 44 + idx * 28}" font-size="20" font-weight="700" fill="${theme.text}" class="anim-fade" style="animation-delay:${(0.7 + idx * 0.1).toFixed(2)}s">${escXml(line)}</text>`
    )
    .join('\n');

  const locY = gridBottom + 44 + roleLines.length * 28 + 14;
  const locationSvg = locationText
    ? `
    <g class="anim-fade" style="animation-delay:0.95s">
      <path d="M${gridAreaX + 7} ${locY - 12}c-3.3 0-6 2.6-6 5.9 0 4.4 6 10.1 6 10.1s6-5.7 6-10.1c0-3.3-2.7-5.9-6-5.9zm0 8a2.1 2.1 0 1 1 0-4.2 2.1 2.1 0 0 1 0 4.2z" fill="${theme.accent}"/>
      <text x="${gridAreaX + 22}" y="${locY - 2}" font-size="15" font-weight="400" fill="${theme.secondary}">${escXml(locationText)}</text>
    </g>`
    : '';

  const extraCss = `
    .anim-name-lit {
      transform-box: fill-box;
      transform-origin: center;
      animation: nameLit 12s ease-out infinite both;
    }
    .anim-sweep {
      animation: lightSweep 12s ease-in-out infinite both;
    }
    @keyframes nameLit {
      0% { fill: ${theme.squares[1]}; transform: scale(0.88); }
      4% { fill: ${theme.accent}; transform: scale(1.14); }
      9% { fill: ${theme.squares[4]}; transform: scale(1); }
      84% { fill: ${theme.squares[4]}; transform: scale(1); }
      90% { fill: ${theme.squares[1]}; transform: scale(0.88); }
      100% { fill: ${theme.squares[1]}; transform: scale(0.88); }
    }
    @keyframes lightSweep {
      0% { transform: translateX(-160px); opacity: 0; }
      3% { opacity: 0.55; }
      15% { transform: translateX(${maxGridW + 80}px); opacity: 0; }
      100% { transform: translateX(${maxGridW + 80}px); opacity: 0; }
    }
    @media (prefers-reduced-motion: reduce) {
      .anim-name-lit {
        animation: none !important;
        fill: ${theme.squares[4]} !important;
        transform: none !important;
      }
    }
  `;

  const body = `
    <defs>
      <linearGradient id="sweepGrad" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" stop-color="${theme.accent}" stop-opacity="0"/>
        <stop offset="50%" stop-color="${theme.accent}" stop-opacity="0.28"/>
        <stop offset="100%" stop-color="${theme.accent}" stop-opacity="0"/>
      </linearGradient>
      <clipPath id="gridClip">
        <rect x="${gridAreaX}" y="${gridAreaY - 4}" width="${maxGridW}" height="${gridRows * step + 8}" rx="8"/>
      </clipPath>
    </defs>

    <rect x="24" y="18" width="384" height="384" rx="14" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1"/>
    ${avatarRects.join('\n    ')}

    <text x="${gridAreaX}" y="34" font-size="13" font-weight="700" fill="${theme.secondary}">${escXml(usernameText)}</text>
    <rect x="${gridAreaX + maxGridW - 92}" y="20" width="92" height="20" rx="6" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1"/>
    <text x="${gridAreaX + maxGridW - 46}" y="34" text-anchor="middle" font-size="10" font-weight="700" fill="${theme.accent}">ONLINE</text>

    <g clip-path="url(#gridClip)">
      ${nameSquares.join('\n      ')}
      <rect x="${gridAreaX}" y="${gridAreaY - 4}" width="140" height="${gridRows * step + 8}" fill="url(#sweepGrad)" class="anim-sweep anim-hide-reduced"/>
    </g>

    ${roleSvg}
    ${locationSvg}
  `;

  return wrapSvgCard({
    width,
    height,
    theme,
    title: `${nameText} — ${roleText}`,
    textForFont: `${nameText}${roleText}${locationText}${usernameText}ONLINE`,
    extraCss,
    body,
  });
}

export async function renderAboutCard({ config, theme }) {
  const width = 1280;
  const entries = (config.about || []).slice(0, 5);
  const rowHeight = 56;
  const startY = 82;
  const height = Math.max(260, startY + entries.length * rowHeight + 28);

  const lineX = 64;
  const lineStartY = startY + 14;
  const lineEndY = startY + (entries.length - 1) * rowHeight + 14;
  const lineLen = Math.max(40, lineEndY - lineStartY);

  let fontChars = '$ git log --graph --oneline (HEAD -> main) ABOUT';
  const rowsSvg = entries.map((entry, idx) => {
    const y = startY + idx * rowHeight;
    const hash = deterministicHash(`${entry.message}|${entry.date}|${idx}`);
    const delay = (0.18 + idx * 0.18).toFixed(2);
    const isHead = idx === 0;
    const msg = String(entry.message || '');
    const date = String(entry.date || '');
    fontChars += `${hash}${msg}${date}`;

    const badgeSvg = isHead
      ? `<rect x="172" y="${y + 2}" width="118" height="22" rx="6" fill="${theme.accentSoft}" stroke="${theme.accent}" stroke-width="1"/>
         <text x="231" y="${y + 17}" text-anchor="middle" font-size="11" font-weight="700" fill="${theme.accent}">(HEAD -&gt; main)</text>`
      : '';

    const msgX = isHead ? 304 : 172;
    const maxMsgChars = isHead ? 72 : 84;
    const displayMsg = msg.length > maxMsgChars ? `${msg.slice(0, maxMsgChars - 3)}...` : msg;

    return `
      <g class="anim-fade" style="animation-delay:${delay}s">
        <circle cx="${lineX}" cy="${y + 14}" r="6" fill="${isHead ? theme.accent : theme.bg}" stroke="${theme.accent}" stroke-width="2.5"/>
        <text x="88" y="${y + 18}" font-size="14" font-weight="700" fill="${theme.accent}">${escXml(hash)}</text>
        ${badgeSvg}
        <text x="${msgX}" y="${y + 18}" font-size="14" font-weight="${isHead ? '700' : '400'}" fill="${theme.text}">${escXml(displayMsg)}</text>
        <text x="${width - 42}" y="${y + 18}" text-anchor="end" font-size="13" font-weight="400" fill="${theme.secondary}">${escXml(date)}</text>
      </g>
    `;
  });

  const body = `
    <text x="36" y="44" font-size="15" font-weight="700" fill="${theme.text}">$ git log --graph --oneline</text>
    <text x="${width - 36}" y="44" text-anchor="end" font-size="12" font-weight="400" fill="${theme.secondary}">ABOUT // ${entries.length} commits</text>
    <line x1="36" y1="58" x2="${width - 36}" y2="58" stroke="${theme.border}" stroke-width="1"/>

    <line x1="${lineX}" y1="${lineStartY}" x2="${lineX}" y2="${lineEndY}" stroke="${theme.accent}" stroke-width="2.5" stroke-dasharray="${lineLen}" class="anim-line" style="--len:${lineLen}; animation-delay:0.08s"/>
    ${rowsSvg.join('\n    ')}
  `;

  return wrapSvgCard({
    width,
    height,
    theme,
    title: `About ${config.headerName || config.username} — git log`,
    textForFont: fontChars,
    body,
  });
}

export async function renderStackCard({ config, theme }) {
  const width = 1280;
  const tools = (config.stack || []).slice(0, 16);
  const cols = 8;
  const rows = Math.max(1, Math.ceil(tools.length / cols));
  const tileW = 138;
  const tileH = 104;
  const gap = 14;
  const startX = 39;
  const startY = 78;
  const height = startY + rows * tileH + (rows - 1) * gap + 32;

  let fontChars = 'TECH STACK tools0123456789';
  const tiles = tools.map((tool, idx) => {
    const r = Math.floor(idx / cols);
    const c = idx % cols;
    const x = startX + c * (tileW + gap);
    const y = startY + r * (tileH + gap);
    const delay = (0.08 + idx * 0.08).toFixed(2);
    fontChars += tool;

    const label = tool.length > 14 ? `${tool.slice(0, 13)}.` : tool;
    const iconSvg = renderIconSvg(tool, {
      x: x + (tileW - 34) / 2,
      y: y + 20,
      size: 34,
      color: theme.text,
    });

    return `
      <g class="anim-flip" style="animation-delay:${delay}s">
        <rect x="${x}" y="${y}" width="${tileW}" height="${tileH}" rx="12" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1"/>
        ${iconSvg}
        <text x="${x + tileW / 2}" y="${y + 80}" text-anchor="middle" font-size="12" font-weight="700" fill="${theme.text}">${escXml(label)}</text>
      </g>
    `;
  });

  const body = `
    <text x="39" y="44" font-size="15" font-weight="700" fill="${theme.text}">TECH STACK</text>
    <text x="${width - 39}" y="44" text-anchor="end" font-size="12" font-weight="400" fill="${theme.secondary}">${tools.length} tools</text>
    <line x1="39" y1="58" x2="${width - 39}" y2="58" stroke="${theme.border}" stroke-width="1"/>
    ${tiles.join('\n    ')}
  `;

  return wrapSvgCard({
    width,
    height,
    theme,
    title: 'Tech Stack',
    textForFont: fontChars,
    body,
  });
}

export async function renderStatsCard({ data, theme }) {
  const width = 630;
  const height = 340;
  const stats = data.stats || {};
  const metrics = [
    { label: 'Commits', value: Number(stats.commits || 0) },
    { label: 'PRs', value: Number(stats.prs || 0) },
    { label: 'Issues', value: Number(stats.issues || 0) },
    { label: 'Stars', value: Number(stats.stars || 0) },
    { label: 'Repos', value: Number(stats.repos || 0) },
  ];

  const colW = 104;
  const gap = 12;
  const startX = 31;
  const baseBottomY = 286;
  const blockW = 54;
  const blockH = 14;
  const blockGap = 4;

  let fontChars = 'GITHUB STATS Sample data CommitsPRsIssuesStarsRepos0123456789,kM';
  const towersSvg = metrics.map((m, colIdx) => {
    const cx = startX + colIdx * (colW + gap) + colW / 2;
    const bx = cx - blockW / 2;
    const blocks = m.value <= 0 ? 1 : Math.min(10, Math.max(2, Math.round(Math.log10(m.value + 1) * 3.1)));
    const valStr = m.value >= 1000 ? `${(m.value / 1000).toFixed(1)}k` : String(m.value);
    fontChars += valStr + m.label;

    const stack = [];
    for (let b = 0; b < blocks; b++) {
      const by = baseBottomY - (b + 1) * (blockH + blockGap);
      const shadeIdx = Math.min(4, Math.max(1, Math.ceil(((b + 1) / blocks) * 4)));
      const delay = (0.12 + colIdx * 0.14 + b * 0.06).toFixed(2);
      stack.push(
        `<rect x="${bx}" y="${by}" width="${blockW}" height="${blockH}" rx="3.5" fill="${theme.squares[shadeIdx]}" class="anim-drop" style="animation-delay:${delay}s"/>`
      );
    }

    const topY = baseBottomY - blocks * (blockH + blockGap) - 10;
    const numDelay = (0.18 + colIdx * 0.14 + blocks * 0.06).toFixed(2);

    return `
      ${stack.join('\n      ')}
      <text x="${cx}" y="${topY}" text-anchor="middle" font-size="14" font-weight="700" fill="${theme.text}" class="anim-fade" style="animation-delay:${numDelay}s">${escXml(valStr)}</text>
      <text x="${cx}" y="310" text-anchor="middle" font-size="12" font-weight="400" fill="${theme.secondary}">${escXml(m.label)}</text>
    `;
  });

  const body = `
    <text x="28" y="42" font-size="15" font-weight="700" fill="${theme.text}">GITHUB STATS</text>
    ${data.isSample ? renderSampleBadge(theme, width - 124, 24) : ''}
    <line x1="28" y1="56" x2="${width - 28}" y2="56" stroke="${theme.border}" stroke-width="1"/>
    <line x1="28" y1="${baseBottomY + 2}" x2="${width - 28}" y2="${baseBottomY + 2}" stroke="${theme.border}" stroke-width="1"/>
    ${towersSvg.join('\n    ')}
  `;

  return wrapSvgCard({
    width,
    height,
    theme,
    title: 'GitHub Stats',
    textForFont: fontChars,
    body,
  });
}

export async function renderLanguagesCard({ data, theme }) {
  const width = 630;
  const height = 340;
  const langs = (data.languages || []).slice(0, 6);

  // Build 100-cell color array (each square = 1%)
  const cells = [];
  for (const lang of langs) {
    const color = getLanguageColor(lang.name, theme);
    for (let i = 0; i < lang.percent && cells.length < 100; i++) {
      cells.push({ name: lang.name, color });
    }
  }
  while (cells.length < 100) {
    cells.push({ name: 'Other', color: theme.squares[0] });
  }

  const gridX = 32;
  const gridY = 74;
  const step = 24;
  const sqSize = 20;

  const gridSvg = cells.map((cell, idx) => {
    const r = Math.floor(idx / 10);
    const c = idx % 10;
    const x = gridX + c * step;
    const y = gridY + r * step;
    const delay = (0.08 + idx * 0.015).toFixed(3);
    return `<rect x="${x}" y="${y}" width="${sqSize}" height="${sqSize}" rx="4" fill="${cell.color}" class="anim-pop" style="animation-delay:${delay}s"/>`;
  });

  let fontChars = 'TOP LANGUAGES Sample data 100% grid0123456789%';
  const legendX = 304;
  const legendY = 82;
  const legendSvg = langs.map((lang, idx) => {
    const y = legendY + idx * 36;
    const color = getLanguageColor(lang.name, theme);
    const delay = (0.25 + idx * 0.1).toFixed(2);
    fontChars += `${lang.name}${lang.percent}%`;
    return `
      <g class="anim-fade" style="animation-delay:${delay}s">
        <rect x="${legendX}" y="${y}" width="14" height="14" rx="3.5" fill="${color}"/>
        <text x="${legendX + 24}" y="${y + 12}" font-size="13" font-weight="700" fill="${theme.text}">${escXml(lang.name)}</text>
        <text x="${width - 32}" y="${y + 12}" text-anchor="end" font-size="13" font-weight="400" fill="${theme.secondary}">${lang.percent}%</text>
      </g>
    `;
  });

  const body = `
    <text x="28" y="42" font-size="15" font-weight="700" fill="${theme.text}">TOP LANGUAGES</text>
    ${data.isSample ? renderSampleBadge(theme, width - 124, 24) : ''}
    <line x1="28" y1="56" x2="${width - 28}" y2="56" stroke="${theme.border}" stroke-width="1"/>
    ${gridSvg.join('\n    ')}
    ${legendSvg.join('\n    ')}
    <text x="${gridX + 118}" y="324" text-anchor="middle" font-size="11" font-weight="400" fill="${theme.secondary}">1 square = 1% (10x10 grid)</text>
  `;

  return wrapSvgCard({
    width,
    height,
    theme,
    title: 'Top Languages',
    textForFont: fontChars,
    body,
  });
}
