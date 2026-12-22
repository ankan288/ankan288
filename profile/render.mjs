import fs from 'node:fs/promises';
import path from 'node:path';
import { THEMES, escXml } from './lib/theme.mjs';
import { loadAvatarMatrix } from './lib/avatar.mjs';
import { loadGithubData } from './lib/sample-data.mjs';
import {
  renderHeaderCard,
  renderAboutCard,
  renderStackCard,
  renderStatsCard,
  renderLanguagesCard,
} from './lib/cards-top.mjs';
import {
  renderStreakCard,
  renderProjectsHeadingCard,
  renderProjectCard,
  renderLinkCard,
  renderFooterCard,
} from './lib/cards-bottom.mjs';

const CARDS_DIR = path.resolve('profile/cards');

function pictureTag({ baseName, widthAttr, alt }) {
  return [
    `<picture>`,
    `  <source media="(prefers-color-scheme: dark)" srcset="profile/cards/${baseName}-dark.svg" />`,
    `  <source media="(prefers-color-scheme: light)" srcset="profile/cards/${baseName}-light.svg" />`,
    `  <img alt="${escXml(alt)}" src="profile/cards/${baseName}-light.svg" width="${widthAttr}" />`,
    `</picture>`,
  ].join('\n');
}

function linkedPictureTag({ href, baseName, widthAttr, alt }) {
  return [
    `<a href="${escXml(href)}">`,
    pictureTag({ baseName, widthAttr, alt }),
    `</a>`,
  ].join('\n');
}

function buildReadme(config) {
  const name = config.headerName || config.username || 'Profile';
  const projects = (config.projects || []).slice(0, 4);
  const links = (config.links || []).slice(0, 4);

  const lines = [
    `<div align="center">`,
    '',
    pictureTag({
      baseName: 'header',
      widthAttr: '100%',
      alt: `${name} — ${config.role || 'Developer Profile'}`,
    }),
    '',
    pictureTag({
      baseName: 'about',
      widthAttr: '100%',
      alt: 'About me git log graph',
    }),
    '',
    pictureTag({
      baseName: 'stack',
      widthAttr: '100%',
      alt: 'Tech Stack',
    }),
    '',
    pictureTag({
      baseName: 'stats',
      widthAttr: '49%',
      alt: 'GitHub Stats',
    }),
    pictureTag({
      baseName: 'languages',
      widthAttr: '49%',
      alt: 'Top Languages',
    }),
    '',
    pictureTag({
      baseName: 'streak',
      widthAttr: '100%',
      alt: 'Contribution Streak',
    }),
    '',
    pictureTag({
      baseName: 'projects-heading',
      widthAttr: '100%',
      alt: 'Featured Projects',
    }),
    '',
  ];

  for (let i = 0; i < projects.length; i += 2) {
    const p1 = projects[i];
    const p2 = projects[i + 1];
    if (p1) {
      lines.push(
        linkedPictureTag({
          href: p1.link || '#',
          baseName: `project-${i + 1}`,
          widthAttr: '49%',
          alt: `Project: ${p1.name}`,
        })
      );
    }
    if (p2) {
      lines.push(
        linkedPictureTag({
          href: p2.link || '#',
          baseName: `project-${i + 2}`,
          widthAttr: '49%',
          alt: `Project: ${p2.name}`,
        })
      );
    }
    lines.push('');
  }

  for (let i = 0; i < links.length; i++) {
    const link = links[i];
    lines.push(
      linkedPictureTag({
        href: link.url || '#',
        baseName: `link-${i + 1}`,
        widthAttr: '23%',
        alt: `${link.label} (${link.handle || ''})`.trim(),
      })
    );
  }

  lines.push(
    '',
    pictureTag({
      baseName: 'footer',
      widthAttr: '100%',
      alt: 'git push origin main — Everything up-to-date',
    }),
    '',
    `</div>`,
    ''
  );

  return lines.join('\n');
}

async function main() {
  const configRaw = await fs.readFile(path.resolve('profile/config.json'), 'utf8');
  const config = JSON.parse(configRaw);

  await fs.mkdir(CARDS_DIR, { recursive: true });

  const [avatarMatrix, data] = await Promise.all([
    loadAvatarMatrix(path.resolve('profile/avatar.jpg')),
    loadGithubData(path.resolve('profile/data/github.json')),
  ]);

  const projects = (config.projects || []).slice(0, 4);
  const links = (config.links || []).slice(0, 4);

  const tasks = [];
  for (const themeKey of ['light', 'dark']) {
    const theme = THEMES[themeKey];

    const writeCard = async (baseName, svgPromise) => {
      const svg = await svgPromise;
      await fs.writeFile(path.join(CARDS_DIR, `${baseName}-${themeKey}.svg`), svg, 'utf8');
    };

    tasks.push(writeCard('header', renderHeaderCard({ config, avatarMatrix, theme })));
    tasks.push(writeCard('about', renderAboutCard({ config, theme })));
    tasks.push(writeCard('stack', renderStackCard({ config, theme })));
    tasks.push(writeCard('stats', renderStatsCard({ data, theme })));
    tasks.push(writeCard('languages', renderLanguagesCard({ data, theme })));
    tasks.push(writeCard('streak', renderStreakCard({ data, theme })));
    tasks.push(writeCard('projects-heading', renderProjectsHeadingCard({ config, theme })));
    tasks.push(writeCard('footer', renderFooterCard({ theme })));

    projects.forEach((project, idx) => {
      tasks.push(writeCard(`project-${idx + 1}`, renderProjectCard({ project, index: idx, theme })));
    });

    links.forEach((link, idx) => {
      tasks.push(writeCard(`link-${idx + 1}`, renderLinkCard({ link, index: idx, theme })));
    });
  }

  await Promise.all(tasks);

  const readme = buildReadme(config);
  await fs.writeFile(path.resolve('README.md'), readme, 'utf8');

  console.log(
    `Rendered ${tasks.length} SVG cards to profile/cards/ and updated README.md (${data.isSample ? 'sample data' : 'GitHub data'}).`
  );
}

main().catch((err) => {
  console.error('Failed to render profile cards:', err);
  process.exit(1);
});
