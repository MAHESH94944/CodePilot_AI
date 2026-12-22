export type GitHubTreeItem = { path: string; type: string; size?: number; sha: string };
const API = 'https://api.github.com';

function headers(token: string) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'CodePilot-AI',
  };
}

export function parseRepo(input: string) {
  const match = input.trim().match(/^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/);
  if (!match) throw new Error('Repository must use owner/name format.');
  return { owner: match[1], name: match[2] };
}

export async function inspectRepo(token: string, owner: string, name: string) {
  const repoRes = await fetch(`${API}/repos/${owner}/${name}`, { headers: headers(token), cache: 'no-store' });
  if (!repoRes.ok) throw new Error(`GitHub repository lookup failed (${repoRes.status}). Check token permissions and repository name.`);
  const repo = await repoRes.json();
  const treeRes = await fetch(`${API}/repos/${owner}/${name}/git/trees/${repo.default_branch}?recursive=1`, { headers: headers(token), cache: 'no-store' });
  if (!treeRes.ok) throw new Error(`GitHub tree lookup failed (${treeRes.status}).`);
  const tree = await treeRes.json();
  if (tree.truncated) throw new Error('GitHub returned a truncated repository tree. Index a smaller repository or implement paginated directory traversal.');
  return { repo, tree: tree.tree as GitHubTreeItem[] };
}

export async function fetchTextFile(token: string, owner: string, name: string, path: string) {
  const url = `${API}/repos/${owner}/${name}/contents/${path.split('/').map(encodeURIComponent).join('/')}`;
  const res = await fetch(url, { headers: headers(token), cache: 'no-store' });
  if (!res.ok) throw new Error(`Could not fetch ${path} (${res.status}).`);
  const data = await res.json();
  if (data.encoding !== 'base64' || typeof data.content !== 'string') throw new Error(`Unsupported GitHub content encoding for ${path}.`);
  return Buffer.from(data.content.replace(/\n/g, ''), 'base64').toString('utf8');
}
