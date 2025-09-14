export interface RepoFile {
  name: string;
  path: string;
  type: 'file' | 'dir';
  size: number;
  download_url: string | null;
}

export interface ScrapedRepoData {
  name: string;
  description: string;
  language: string;
  topics: string[];
  lastUpdated: string;
  rootFiles: RepoFile[];
  configFile?: { name: string; content: string };
  entryFile?: { name: string; content: string };
  extraFile?: { name: string; content: string };
  allFiles?: RepoFile[];
}

export interface RepositoryChunk {
  id: string;
  content: string;
  metadata: {
    repository: string;
    owner: string;
    filePath: string;
    language: string;
    chunkIndex: number;
    totalChunks: number;
  };
} 