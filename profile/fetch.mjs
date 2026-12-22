import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CONFIG_PATH = path.join(__dirname, 'config.json');
const DATA_DIR = path.join(__dirname, 'data');
const OUTPUT_PATH = path.join(DATA_DIR, 'github.json');
const GRAPHQL_ENDPOINT = 'https://api.github.com/graphql';

const USER_SUMMARY_QUERY = `
  query UserProfileSummary($login: String!) {
    user(login: $login) {
      followers {
        totalCount
      }
      publicRepos: repositories(privacy: PUBLIC, ownerAffiliations: OWNER) {
        totalCount
      }
      pullRequests(states: [OPEN, CLOSED, MERGED]) {
        totalCount
      }
      issues(states: [OPEN, CLOSED]) {
        totalCount
      }
      contributionsCollection {
        totalCommitContributions
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              date
              contributionCount
              color
              weekday
            }
          }
        }
      }
    }
  }
`;

const USER_REPOS_QUERY = `
  query UserRepositories($login: String!, $after: String) {
    user(login: $login) {
      repositories(
        first: 100
        after: $after
        ownerAffiliations: OWNER
        isFork: false
        privacy: PUBLIC
        orderBy: { field: STARGAZERS, direction: DESC }
      ) {
        pageInfo {
          hasNextPage
          endCursor
        }
        nodes {
          stargazerCount
          languages(first: 10, orderBy: { field: SIZE, direction: DESC }) {
            edges {
              size
              node {
                name
                color
              }
            }
          }
        }
      }
    }
  }
`;

/**
 * Execute a GitHub GraphQL API request.
 * @param {string} token
 * @param {string} query
 * @param {Record<string, unknown>} variables
 * @returns {Promise<any>}
 */
async function graphqlRequest(token, query, variables) {
  const response = await fetch(GRAPHQL_ENDPOINT, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'profile-cards-fetcher',
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`GitHub GraphQL HTTP ${response.status}: ${body}`);
  }

  const payload = await response.json();
  if (Array.isArray(payload.errors) && payload.errors.length > 0) {
    const messages = payload.errors.map((err) => err.message).join('; ');
    throw new Error(`GitHub GraphQL error: ${messages}`);
  }

  return payload.data;
}

/**
 * Fetch all owned public non-fork repositories for star and language totals.
 * @param {string} token
 * @param {string} username
 * @returns {Promise<Array<any>>}
 */
async function fetchAllRepositories(token, username) {
  const repos = [];
  let after = null;

  while (true) {
    const data = await graphqlRequest(token, USER_REPOS_QUERY, {
      login: username,
      after,
    });

    const connection = data?.user?.repositories;
    if (!connection) {
      throw new Error(`GitHub user "${username}" not found.`);
    }

    repos.push(...(connection.nodes ?? []));

    if (!connection.pageInfo?.hasNextPage) {
      break;
    }
    after = connection.pageInfo.endCursor;
  }

  return repos;
}

/**
 * Aggregate language byte sizes across repositories.
 * @param {Array<any>} repos
 * @returns {Array<{ name: string, color: string, bytes: number, percentage: number }>}
 */
function aggregateLanguages(repos) {
  const totals = new Map();

  for (const repo of repos) {
    for (const edge of repo.languages?.edges ?? []) {
      const name = edge?.node?.name;
      const size = edge?.size ?? 0;
      if (!name || size <= 0) continue;

      const existing = totals.get(name);
      if (existing) {
        existing.bytes += size;
      } else {
        totals.set(name, {
          name,
          color: edge.node.color || '#8b949e',
          bytes: size,
        });
      }
    }
  }

  const totalBytes = Array.from(totals.values()).reduce(
    (sum, item) => sum + item.bytes,
    0,
  );

  return Array.from(totals.values())
    .sort((a, b) => b.bytes - a.bytes)
    .map((item) => ({
      ...item,
      percentage:
        totalBytes > 0
          ? Number(((item.bytes / totalBytes) * 100).toFixed(2))
          : 0,
    }));
}

async function main() {
  const token = process.env.GITHUB_TOKEN?.trim();
  if (!token) {
    console.log(
      'No GITHUB_TOKEN found; skipping GitHub API fetch (cards will use sample data).',
    );
    return;
  }

  const configRaw = await readFile(CONFIG_PATH, 'utf8');
  const config = JSON.parse(configRaw);
  const username = config?.username?.trim();

  if (!username) {
    throw new Error('Missing "username" in profile/config.json.');
  }

  const summaryData = await graphqlRequest(token, USER_SUMMARY_QUERY, {
    login: username,
  });

  const user = summaryData?.user;
  if (!user) {
    throw new Error(`GitHub user "${username}" not found.`);
  }

  const repos = await fetchAllRepositories(token, username);
  const totalStars = repos.reduce(
    (sum, repo) => sum + (repo.stargazerCount ?? 0),
    0,
  );
  const languages = aggregateLanguages(repos);

  const output = {
    username,
    fetchedAt: new Date().toISOString(),
    stats: {
      commits: user.contributionsCollection?.totalCommitContributions ?? 0,
      pullRequests: user.pullRequests?.totalCount ?? 0,
      issues: user.issues?.totalCount ?? 0,
      stars: totalStars,
      publicRepos: user.publicRepos?.totalCount ?? 0,
      followers: user.followers?.totalCount ?? 0,
    },
    contributions: {
      totalContributions:
        user.contributionsCollection?.contributionCalendar?.totalContributions ??
        0,
      weeks:
        user.contributionsCollection?.contributionCalendar?.weeks ?? [],
    },
    languages,
  };

  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(OUTPUT_PATH, `${JSON.stringify(output, null, 2)}\n`, 'utf8');
  console.log(`Saved GitHub profile data for "${username}" to ${OUTPUT_PATH}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
