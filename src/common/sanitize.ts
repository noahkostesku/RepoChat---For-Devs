import DOMPurify from 'dompurify';

export interface SanitizedProfile {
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
  }>;
  languages: string[];
  pinnedRepos: string[];
  contributions: number;
  followers: number;
  following: number;
}

export function sanitizeText(text: string): string {
  if (!text) return '';
  
  const cleanText = DOMPurify.sanitize(text, { ALLOWED_TAGS: [] });
  
  return cleanText
    .replace(/\s+/g, ' ')
    .trim()
    .substring(0, 1000); 
}

export function sanitizeProfile(profile: any): SanitizedProfile {
  return {
    username: sanitizeText(profile.username || ''),
    name: sanitizeText(profile.name || ''),
    bio: sanitizeText(profile.bio || ''),
    location: sanitizeText(profile.location || ''),
    company: sanitizeText(profile.company || ''),
    website: sanitizeText(profile.website || ''),
    repositories: (profile.repositories || []).map((repo: any) => ({
      name: sanitizeText(repo.name || ''),
      description: sanitizeText(repo.description || ''),
      language: sanitizeText(repo.language || ''),
      stars: typeof repo.stars === 'number' ? repo.stars : 0,
      forks: typeof repo.forks === 'number' ? repo.forks : 0,
      lastUpdated: sanitizeText(repo.lastUpdated || ''),
      topics: (repo.topics || []).map(sanitizeText).slice(0, 5) // Limit to 5 topics per repo
    })).slice(0, 10),
    languages: (profile.languages || []).map(sanitizeText).slice(0, 10), // Limit to 10 languages
    pinnedRepos: (profile.pinnedRepos || []).map(sanitizeText).slice(0, 6), // Limit to 6 pinned repos
    contributions: typeof profile.contributions === 'number' ? profile.contributions : 0,
    followers: typeof profile.followers === 'number' ? profile.followers : 0,
    following: typeof profile.following === 'number' ? profile.following : 0
  };
} 