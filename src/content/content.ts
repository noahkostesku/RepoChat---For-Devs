import { sanitizeProfile } from '../common/sanitize';
import { scrapeRepository, ScrapedRepoData } from '../common/githubRepoScraper';

interface ScrapedGitHubProfile {
  username: string;
  name: string;
  bio: string;
  location: string;
  company: string;
  website: string;
  repositories: Array<{
    name: string;
    description: string;
    language: string;
    stars: number;
    forks: number;
    lastUpdated: string;
    topics: string[];
    starred: boolean;
  }>;
  detailedRepositories?: ScrapedRepoData[];
  languages: string[];
  pinnedRepos: string[];
  contributions: number;
  followers: number;
  following: number;
}

function extractNumber(text: string): number {
  const match = text.match(/\d+/);
  return match ? parseInt(match[0], 10) : 0;
}

function extractTextContent(element: Element | null): string {
  return element?.textContent?.trim() || '';
}

function scrapeUsername(): string {

  const urlPath = window.location.pathname;
  const username = urlPath.split('/')[1];
  return username || '';
}

function scrapeName(): string {
  const selectors = [
    '.vcard-names .p-name',
    '[data-testid="user-name"]',
    '.profile-name'
  ];
  
  for (const selector of selectors) {
    const element = document.querySelector(selector);
    if (element) {
      return extractTextContent(element);
    }
  }
  
  return '';
}

function scrapeBio(): string {
  const selectors = [
    '.vcard-details .p-note',
    '[data-testid="user-bio"]',
    '.profile-bio'
  ];
  
  for (const selector of selectors) {
    const element = document.querySelector(selector);
    if (element) {
      return extractTextContent(element);
    }
  }
  
  return '';
}

function scrapeLocation(): string {
  const selectors = [
    '.vcard-details .p-label[aria-label*="Location"]',
    '[data-testid="user-location"]'
  ];
  
  for (const selector of selectors) {
    const element = document.querySelector(selector);
    if (element) {
      return extractTextContent(element);
    }
  }
  
  return '';
}

function scrapeCompany(): string {
  const selectors = [
    '.vcard-details .p-org',
    '[data-testid="user-company"]'
  ];
  
  for (const selector of selectors) {
    const element = document.querySelector(selector);
    if (element) {
      return extractTextContent(element);
    }
  }
  
  return '';
}

function scrapeWebsite(): string {
  const selectors = [
    '.vcard-details .Link--primary[rel="nofollow me"]',
    '[data-testid="user-website"]'
  ];
  
  for (const selector of selectors) {
    const element = document.querySelector(selector) as HTMLAnchorElement;
    if (element) {
      return element.href || '';
    }
  }
  
  return '';
}

function isOnRepositoriesTab(): boolean {

  return window.location.pathname.split('/').length === 2 && window.location.search.includes('tab=repositories');
}

function isRepoStarred(repoElement: Element): boolean {
  const starButton = repoElement.querySelector('button[aria-label*="Starred"]');
  return !!starButton;
}

function scrapeRepositories(): Array<{
  name: string;
  description: string;
  language: string;
  stars: number;
  forks: number;
  lastUpdated: string;
  topics: string[];
  starred: boolean;
}> {
  const repos: Array<{
    name: string;
    description: string;
    language: string;
    stars: number;
    forks: number;
    lastUpdated: string;
    topics: string[];
    starred: boolean;
  }> = [];

  if (!isOnRepositoriesTab()) {
    return repos; 
  }

  const repoElements = document.querySelectorAll('li[itemprop="owns"], div[itemprop="owns"]');
  repoElements.forEach((element) => {
    const nameElement = element.querySelector('h3 a[itemprop="name codeRepository"]');
    const descElement = element.querySelector('p[itemprop="description"], .color-fg-muted.mt-2');
    const langElement = element.querySelector('[itemprop="programmingLanguage"]');
    const starsElement = element.querySelector('a[href$="/stargazers"]');
    const forksElement = element.querySelector('a[href$="/network/members."]');
    const updatedElement = element.querySelector('relative-time');
    const topicElements = element.querySelectorAll('.topic-tag, [data-testid="topic-tag"]');
    const starred = isRepoStarred(element);

    const topics: string[] = [];
    topicElements.forEach(topic => {
      const topicText = topic.textContent?.trim();
      if (topicText) topics.push(topicText);
    });

    if (nameElement) {
      repos.push({
        name: nameElement.textContent?.trim() || '',
        description: descElement?.textContent?.trim() || '',
        language: langElement?.textContent?.trim() || '',
        stars: extractNumber(starsElement?.textContent || ''),
        forks: extractNumber(forksElement?.textContent || ''),
        lastUpdated: updatedElement?.getAttribute('datetime') || updatedElement?.textContent?.trim() || '',
        topics,
        starred: Boolean(starred)
      });
    }
  });
  return repos.slice(0, 10);
}

function scrapeLanguages(): string[] {
  const languages: string[] = [];
  const langElements = document.querySelectorAll('[itemprop="programmingLanguage"], [data-testid="repository-language"]');
  
  langElements.forEach((element) => {
    const lang = extractTextContent(element);
    if (lang && !languages.includes(lang)) {
      languages.push(lang);
    }
  });
  
  return languages.slice(0, 10);
}

function scrapeContributions(): number {
  const selectors = [
    '.js-yearly-contributions .f4',
    '[data-testid="contributions-calendar"] .f4'
  ];
  
  for (const selector of selectors) {
    const element = document.querySelector(selector);
    if (element) {
      const text = extractTextContent(element);
      return extractNumber(text);
    }
  }
  
  return 0;
}

function scrapeFollowers(): number {
  const selectors = [
    '.vcard-stats a[href*="/followers"] .Counter',
    '[data-testid="followers"] .Counter'
  ];
  
  for (const selector of selectors) {
    const element = document.querySelector(selector);
    if (element) {
      const text = extractTextContent(element);
      return extractNumber(text);
    }
  }
  
  return 0;
}

function scrapeFollowing(): number {
  const selectors = [
    '.vcard-stats a[href*="/following"] .Counter',
    '[data-testid="following"] .Counter'
  ];
  
  for (const selector of selectors) {
    const element = document.querySelector(selector);
    if (element) {
      const text = extractTextContent(element);
      return extractNumber(text);
    }
  }
  
  return 0;
}

export async function scrapeDetailedRepositories(username: string, repos: Array<{ name: string }>): Promise<ScrapedRepoData[]> {
  const detailedRepos: ScrapedRepoData[] = [];
  

  const reposToScrape = repos.slice(0, 3);
  
  for (const repo of reposToScrape) {
    try {
      const detailedRepo = await scrapeRepository(username, repo.name);
      detailedRepos.push(detailedRepo);
    } catch (error) {
      console.warn(`Failed to scrape detailed info for repo ${repo.name}:`, error);

    }
  }
  
  return detailedRepos;
}

function scrapeProfile(): ScrapedGitHubProfile {
  if (!isOnRepositoriesTab()) {
    throw new Error('Please navigate to the Repositories tab of the GitHub profile.');
  }
  return {
    username: scrapeUsername(),
    name: scrapeName(),
    bio: scrapeBio(),
    location: scrapeLocation(),
    company: scrapeCompany(),
    website: scrapeWebsite(),
    repositories: scrapeRepositories(),
    languages: scrapeLanguages(),
    pinnedRepos: [],
    contributions: scrapeContributions(),
    followers: scrapeFollowers(),
    following: scrapeFollowing()
  };
}

function scrapeStarredRepos(): Array<{
  name: string;
  owner: string;
  description: string;
  language: string;
  lastUpdated: string;
  topics: string[];
  starred: boolean;
}> {
  const starred: Array<{
    name: string;
    owner: string;
    description: string;
    language: string;
    lastUpdated: string;
    topics: string[];
    starred: boolean;
  }> = [];

  if (!window.location.search.includes('tab=stars')) {
    return starred;
  }

  // Try multiple selectors for starred repos as GitHub's UI can vary
  const selectors = [
    'div.py-4.border-bottom',
    '[data-testid="repository-card"]',
    '.Box-row',
    'article.Box-row'
  ];

  let starredElements: NodeListOf<Element> | null = null;
  for (const selector of selectors) {
    starredElements = document.querySelectorAll(selector);
    if (starredElements.length > 0) {
      break;
    }
  }

  if (!starredElements || starredElements.length === 0) {
    return starred;
  }

  starredElements.forEach((element) => {
    const nameSelectors = [
      'h3 a',
      '[data-testid="repository-name"] a',
      '.f4 a',
      'a[data-hovercard-type="repository"]'
    ];
    
    let name = '';
    for (const selector of nameSelectors) {
      const nameElement = element.querySelector(selector);
      if (nameElement) {
        name = nameElement.textContent?.trim() || '';
        if (name) break;
      }
    }

    const ownerSelectors = [
      'h3 span',
      '[data-testid="repository-owner"]',
      '.f4 span'
    ];
    
    let owner = '';
    for (const selector of ownerSelectors) {
      const ownerElement = element.querySelector(selector);
      if (ownerElement) {
        owner = ownerElement.textContent?.trim() || '';
        if (owner) break;
      }
    }

    const descSelectors = [
      'p',
      '[data-testid="repository-description"]',
      '.mb-1'
    ];
    
    let description = '';
    for (const selector of descSelectors) {
      const descElement = element.querySelector(selector);
      if (descElement) {
        description = descElement.textContent?.trim() || '';
        if (description) break;
      }
    }

    const langSelectors = [
      '[itemprop="programmingLanguage"]',
      '[data-testid="repository-language"]',
      '.repo-language-color + span'
    ];
    
    let language = '';
    for (const selector of langSelectors) {
      const langElement = element.querySelector(selector);
      if (langElement) {
        language = langElement.textContent?.trim() || '';
        if (language) break;
      }
    }

    const topicElements = element.querySelectorAll('.topic-tag, [data-testid="topic-tag"]');
    const topics: string[] = [];
    topicElements.forEach(topic => {
      const topicText = topic.textContent?.trim();
      if (topicText) topics.push(topicText);
    });

    const updatedElement = element.querySelector('relative-time');
    const lastUpdated = updatedElement?.getAttribute('datetime') || updatedElement?.textContent?.trim() || '';

    if (name) {
      starred.push({ name, owner, description, language, lastUpdated, topics, starred: true });
    }
  });
  
  return starred;
}

chrome.runtime.onMessage.addListener((request, _sender, sendResponse) => {
  if (request.action === 'scrapeProfile') {
    try {
      const scrapedData = scrapeProfile();
      const sanitizedData = sanitizeProfile(scrapedData);
      sendResponse({ success: true, data: sanitizedData });
    } catch (error) {
      console.error('Error scraping GitHub profile:', error);
      sendResponse({ success: false, error: 'Failed to scrape GitHub profile data' });
    }
  } else if (request.action === 'scrapeDetailedRepositories') {

    const { username, repos } = request;
    scrapeDetailedRepositories(username, repos)
      .then(detailedRepos => {
        sendResponse({ success: true, data: detailedRepos });
      })
      .catch(error => {
        console.error('Error scraping detailed repositories:', error);
        sendResponse({ success: false, error: 'Failed to scrape detailed repository data' });
      });
    return true;
  } else if (request.action === 'scrapeStarredRepos') {
    try {
      const starred = scrapeStarredRepos();
      sendResponse({ success: true, data: starred });
    } catch (error) {
      console.error('Error scraping starred repos:', error);
      sendResponse({ success: false, error: 'Failed to scrape starred repositories' });
    }
  }
  return true;
});

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
  });
} else {

} 