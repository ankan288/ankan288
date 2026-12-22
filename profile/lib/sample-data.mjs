import fs from 'node:fs/promises';
import path from 'node:path';

function buildSampleWeeks() {
  const weeks = [];
  const endDate = new Date('2026-12-16T00:00:00Z');
  const totalDays = 52 * 7;
  const startDate = new Date(endDate.getTime() - (totalDays - 1) * 86400000);

  // Deterministic pseudo-random contribution pattern with a clear 19-day longest streak
  // and a 6-day current streak ending on endDate.
  const longestStartIdx = 31 * 7 + 2; // 19 days
  const longestEndIdx = longestStartIdx + 18;
  const currentStartIdx = totalDays - 6;

  let dayIdx = 0;
  for (let w = 0; w < 52; w++) {
    const days = [];
    for (let d = 0; d < 7; d++) {
      const dateObj = new Date(startDate.getTime() + dayIdx * 86400000);
      const date = dateObj.toISOString().slice(0, 10);

      let count = 0;
      if (dayIdx >= longestStartIdx && dayIdx <= longestEndIdx) {
        count = 3 + ((dayIdx * 7 + w) % 6);
      } else if (dayIdx >= currentStartIdx) {
        count = 2 + ((dayIdx * 5) % 5);
      } else if (dayIdx === currentStartIdx - 1) {
        count = 0;
      } else {
        const seed = (w * 37 + d * 13 + (w % 5) * 7) % 17;
        if (seed >= 14) count = 8;
        else if (seed >= 11) count = 5;
        else if (seed >= 7) count = 2;
        else if (seed >= 5) count = 1;
        else count = 0;
      }

      days.push({ date, count });
      dayIdx++;
    }
    weeks.push({ days });
  }
  return weeks;
}

export function getSampleData() {
  const weeks = buildSampleWeeks();
  return {
    isSample: true,
    stats: {
      commits: 842,
      prs: 64,
      issues: 38,
      stars: 196,
      repos: 28,
    },
    languages: [
      { name: 'TypeScript', percent: 38 },
      { name: 'JavaScript', percent: 31 },
      { name: 'Python', percent: 14 },
      { name: 'CSS', percent: 9 },
      { name: 'HTML', percent: 5 },
      { name: 'Shell', percent: 3 },
    ],
    weeks,
  };
}

/**
 * Computes total contributions, current streak, and longest streak (with dates)
 * from a 52-week contribution calendar.
 */
export function computeStreakMetrics(weeks) {
  const flatDays = [];
  for (const week of weeks) {
    for (const day of week.days || []) {
      flatDays.push({
        date: day.date,
        count: Number(day.count ?? day.contributionCount ?? 0),
      });
    }
  }

  let total = 0;
  let longest = { length: 0, start: '', end: '', startIndex: -1, endIndex: -1 };
  let runLen = 0;
  let runStartIdx = -1;

  for (let i = 0; i < flatDays.length; i++) {
    const d = flatDays[i];
    total += d.count;
    if (d.count > 0) {
      if (runLen === 0) runStartIdx = i;
      runLen++;
      if (runLen > longest.length) {
        longest = {
          length: runLen,
          start: flatDays[runStartIdx].date,
          end: d.date,
          startIndex: runStartIdx,
          endIndex: i,
        };
      }
    } else {
      runLen = 0;
      runStartIdx = -1;
    }
  }

  // Current streak: count backwards from last day (allowing today=0 if yesterday>0)
  let current = 0;
  let idx = flatDays.length - 1;
  if (idx >= 0 && flatDays[idx].count === 0) {
    idx--;
  }
  while (idx >= 0 && flatDays[idx].count > 0) {
    current++;
    idx--;
  }

  return {
    total,
    current,
    longest,
    flatDays,
  };
}

function normalizeLanguages(rawLangs) {
  if (!rawLangs) return getSampleData().languages;

  let entries = [];
  if (Array.isArray(rawLangs)) {
    entries = rawLangs.map((item) => ({
      name: item.name,
      value: Number(item.size ?? item.bytes ?? item.percent ?? item.value ?? 0),
    }));
  } else if (typeof rawLangs === 'object') {
    entries = Object.entries(rawLangs).map(([name, value]) => ({
      name,
      value: Number(value ?? 0),
    }));
  }

  entries = entries.filter((e) => e.name && e.value > 0).sort((a, b) => b.value - a.value);
  if (entries.length === 0) return getSampleData().languages;

  const top = entries.slice(0, 5);
  const restValue = entries.slice(5).reduce((acc, e) => acc + e.value, 0);
  if (restValue > 0) {
    top.push({ name: 'Other', value: restValue });
  }

  const total = top.reduce((acc, e) => acc + e.value, 0);
  const rawPercents = top.map((e) => ({
    name: e.name,
    exact: (e.value / total) * 100,
    percent: Math.floor((e.value / total) * 100),
  }));

  // Largest remainder method so percentages sum to exactly 100
  let sum = rawPercents.reduce((acc, e) => acc + e.percent, 0);
  const byRemainder = [...rawPercents].sort(
    (a, b) => (b.exact - b.percent) - (a.exact - a.percent)
  );
  let rIdx = 0;
  while (sum < 100 && rIdx < byRemainder.length) {
    byRemainder[rIdx].percent++;
    sum++;
    rIdx++;
  }

  return rawPercents.filter((e) => e.percent > 0).map(({ name, percent }) => ({ name, percent }));
}

export async function loadGithubData(dataPath = path.resolve('profile/data/github.json')) {
  try {
    const raw = await fs.readFile(dataPath, 'utf8');
    const json = JSON.parse(raw);

    const weeks =
      json.weeks ||
      json.calendar?.weeks ||
      json.contributions?.weeks ||
      json.contributionCalendar?.weeks;

    const normalizedWeeks = Array.isArray(weeks) && weeks.length > 0
      ? weeks.slice(-52).map((w) => ({
          days: (w.contributionDays || w.days || []).map((d) => ({
            date: d.date,
            count: Number(d.contributionCount ?? d.count ?? 0),
          })),
        }))
      : getSampleData().weeks;

    const stats = {
      commits: Number(json.totalCommits ?? json.commits ?? json.stats?.commits ?? 0),
      prs: Number(json.totalPRs ?? json.pullRequests ?? json.prs ?? json.stats?.prs ?? 0),
      issues: Number(json.totalIssues ?? json.issues ?? json.stats?.issues ?? 0),
      stars: Number(json.totalStars ?? json.stars ?? json.stats?.stars ?? 0),
      repos: Number(json.publicRepos ?? json.repos ?? json.repositories ?? json.stats?.repos ?? 0),
    };

    return {
      isSample: false,
      stats,
      languages: normalizeLanguages(json.languages),
      weeks: normalizedWeeks,
    };
  } catch {
    return getSampleData();
  }
}
