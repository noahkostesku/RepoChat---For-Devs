import type { RepoFile, ScrapedRepoData } from './types.ts';
export type { ScrapedRepoData, RepoFile };

async function ghApi<T = any>(url: string): Promise<T> {
  const res = await fetch(url, { headers: { 'Accept': 'application/vnd.github+json' } });
  return res.json();
}

function truncateContent(content: string, maxStart = 100, maxEnd = 20): string {
  const lines = content.split('\n');
  if (lines.length <= maxStart + maxEnd) return content;
  return [
    ...lines.slice(0, maxStart),
    '...[truncated]...',
    ...lines.slice(-maxEnd)
  ].join('\n');
}

async function fetchFilesRecursive(
  owner: string,
  repo: string,
  path: string = '',
  depth: number = 3,
  maxFiles: number = 1000
): Promise<RepoFile[]> {
  if (depth < 0) return [];
  
  try {
    const url = `https://api.github.com/repos/${owner}/${repo}/contents/${path}`;
    const items = await ghApi<RepoFile[]>(url);
    let files: RepoFile[] = [];
    
    for (const item of items) {
      if (files.length >= maxFiles) break;
      
      if (item.type === 'file') {
        files.push(item);
      } else if (item.type === 'dir') {
        const subFiles = await fetchFilesRecursive(owner, repo, item.path, depth - 1, maxFiles - files.length);
        files = files.concat(subFiles);
      }
    }
    
    return files;
  } catch (error) {
    console.warn(`Failed to fetch files from ${path}:`, error);
    return [];
  }
}

async function fetchAndTruncateFile(file: RepoFile, maxStart = 100, maxEnd = 20): Promise<string> {
  if (!file.download_url) return '';
  const res = await fetch(file.download_url);
  const content = await res.text();
  return truncateContent(content, maxStart, maxEnd);
}

export async function scrapeRepository(owner: string, repo: string, includeAllFiles: boolean = false): Promise<ScrapedRepoData> {
  
  const meta = await ghApi<any>(`https://api.github.com/repos/${owner}/${repo}`);
  const allFiles = await fetchFilesRecursive(owner, repo, '', 3, 1000);
  const CONFIG_FILES_PRIORITY = [
    'README.md',
    'package.json',
    'pyproject.toml',
    'Cargo.toml',
    'go.mod',
    'Dockerfile',
    'Makefile',
    'index.js',
    'main.py',
    'manifest.json',
    '.env.example'
  ];

  let configFile: { name: string; content: string } | undefined;
  for (const fileName of CONFIG_FILES_PRIORITY) {
    const found = allFiles.find(f => f.path === fileName);
    if (found) {
      let content = await fetchAndTruncateFile(found, 50, 10);
      if (fileName === 'package.json') {
        try {
          const pkg = JSON.parse(content);
          content = JSON.stringify({
            name: pkg.name,
            description: pkg.description,
            main: pkg.main,
            scripts: pkg.scripts,
            dependencies: pkg.dependencies
          }, null, 2);
        } catch {}
      }
      configFile = { name: fileName, content };
      break;
    }
  }

  if (!configFile) {
    const workflowFile = allFiles.find(f =>
      f.path.startsWith('.github/workflows/') && f.name.endsWith('.yml')
    );
    if (workflowFile) {
      configFile = {
        name: workflowFile.path,
        content: await fetchAndTruncateFile(workflowFile, 50, 10)
      };
    }
  }

  let entryFile: { name: string; content: string } | undefined;
  let mainField: string | undefined;
  if (configFile?.name === 'package.json') {
    try {
      mainField = JSON.parse(configFile.content).main;
    } catch {}
  }
  const entryCandidates = [
    ...(mainField ? [mainField] : []),
    'main.js', 'main.ts', 'index.js', 'index.ts', 'app.js', 'app.ts', 'server.js', 'cli.js'
  ].filter(Boolean);
  for (const fileName of entryCandidates) {
    const found = allFiles.find(f => f.path.endsWith(fileName));
    if (found) {
      entryFile = {
        name: found.path,
        content: await fetchAndTruncateFile(found, 100, 20)
      };
      break;
    }
  }

  if (!entryFile) {
    const fallback = allFiles.find(f => /\.(js|ts|py|go|rb|cpp|c|cs|php)$/.test(f.name));
    if (fallback) {
      entryFile = {
        name: fallback.path,
        content: await fetchAndTruncateFile(fallback, 100, 20)
      };
    }
  }

  let extraFile: { name: string; content: string } | undefined;
  const smallFile = allFiles.find(f =>
    f.type === 'file' &&
    f.size < 5000 &&
    /\.(js|ts|py|go|rb|cpp|c|cs|php)$/.test(f.name) &&
    (!entryFile || f.path !== entryFile.name)
  );
  if (smallFile) {
    extraFile = {
      name: smallFile.path,
      content: await fetchAndTruncateFile(smallFile, 100, 20)
    };
  }

  return {
    name: meta.name,
    description: meta.description,
    language: meta.language,
    topics: meta.topics || [],
    lastUpdated: meta.updated_at,
    rootFiles: allFiles.filter(f => !f.path.includes('/')),
    configFile,
    entryFile,
    extraFile,
    allFiles: includeAllFiles ? allFiles : undefined
  };
}

export async function scrapeRepositoryForVectorProcessing(owner: string, repo: string): Promise<RepoFile[]> {
  console.log(`Scraping repository ${owner}/${repo} for vector processing...`);
  
  try {
    const allFiles = await fetchFilesRecursive(owner, repo, '', 3, 2000);
    console.log(`Found ${allFiles.length} files in ${owner}/${repo}`);
    return allFiles;
  } catch (error) {
    console.error(`Failed to scrape repository ${owner}/${repo}:`, error);
    return [];
  }
}