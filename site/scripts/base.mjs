import { execFileSync } from 'node:child_process';

const DEFAULT_REPOSITORY_URL = 'https://github.com/RightCloudhub/Fizker';

export function normalizeBase(value = '') {
  const path = value.trim().replace(/^\/+|\/+$/g, '');
  if (!path) return '/';
  if (!/^[\w-][\w.-]*(?:\/[\w-][\w.-]*)*$/.test(path)) {
    throw new Error('DOCS_BASE must be a site path, for example /my-repo/');
  }
  return `/${path}/`;
}

export function parseGitRemoteUrl(remoteUrl = '') {
  const trimmed = remoteUrl.trim();
  if (!trimmed) return null;

  const scpMatch = /^(?:[^@\s]+@)?([^:/\s]+):(.+)$/.exec(trimmed);
  if (scpMatch && !trimmed.includes('://')) {
    const [, host, rawPath] = scpMatch;
    const path = rawPath.replace(/^\/+/, '').replace(/\.git$/, '').replace(/\/+$/, '');
    return path ? `https://${host}/${path}` : null;
  }

  try {
    const url = new URL(trimmed);
    const protocol = url.protocol === 'ssh:' ? 'https:' : url.protocol;
    if (protocol !== 'https:' && protocol !== 'http:') return null;
    const path = url.pathname.replace(/\.git$/, '').replace(/\/+$/, '');
    return path ? `${protocol}//${url.host}${path}` : null;
  } catch {
    return null;
  }
}

export function resolveRepositoryUrl({ env = process.env, gitRemoteUrl } = {}) {
  if (env.GITHUB_SERVER_URL && env.GITHUB_REPOSITORY) {
    const server = env.GITHUB_SERVER_URL.trim().replace(/\/+$/, '');
    const repo = env.GITHUB_REPOSITORY.trim().replace(/^\/+|\/+$/g, '');
    if (server && repo) return `${server}/${repo}`;
  }

  let remote = gitRemoteUrl;
  if (remote === undefined) {
    try {
      remote = execFileSync('git', ['remote', 'get-url', 'origin'], {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      });
    } catch {
      remote = '';
    }
  }

  return parseGitRemoteUrl(remote) ?? DEFAULT_REPOSITORY_URL;
}
