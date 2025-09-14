import { sanitizeText, sanitizeProfile } from './sanitize.ts';

describe('Sanitization Utilities', () => {
  test('should remove HTML tags from text', () => {
    const input = '<script>alert("xss")</script>Hello <b>World</b>';
    const result = sanitizeText(input);
    expect(result).toBe('Hello World');
  });

  test('should handle empty or null text', () => {
    expect(sanitizeText('')).toBe('');
    expect(sanitizeText(null as any)).toBe('');
    expect(sanitizeText(undefined as any)).toBe('');
  });

  test('should normalize whitespace', () => {
    const input = '  Hello    World  ';
    const result = sanitizeText(input);
    expect(result).toBe('Hello World');
  });

  test('should limit text length', () => {
    const longText = 'A'.repeat(2000);
    const result = sanitizeText(longText);
    expect(result.length).toBeLessThanOrEqual(1000);
  });

  test('should sanitize GitHub profile data completely', () => {
    const mockProfile = {
      username: 'johndoe',
      name: '<script>alert("xss")</script>John Doe',
      bio: 'Full-stack developer passionate about open source',
      location: 'San Francisco, CA',
      company: 'Tech Corp',
      website: 'https://johndoe.dev',
      repositories: [
        {
          name: 'awesome-project',
          description: '<img src="x" onerror="alert(1)">A React-based web application',
          language: 'JavaScript',
          stars: 150,
          forks: 25,
          lastUpdated: '2 days ago',
          topics: ['react', 'javascript', 'web-app']
        }
      ],
      languages: ['JavaScript', 'TypeScript', 'Python'],
      pinnedRepos: ['awesome-project', 'utility-library'],
      contributions: 1250,
      followers: 500,
      following: 200
    };

    const sanitized = sanitizeProfile(mockProfile);

    expect(sanitized.name).toBe('John Doe');
    expect(sanitized.repositories[0].description).toBe('A React-based web application');
    expect(sanitized.username).toBe('johndoe');
    expect(sanitized.bio).toBe('Full-stack developer passionate about open source');
    expect(sanitized.location).toBe('San Francisco, CA');
    expect(sanitized.company).toBe('Tech Corp');
    expect(sanitized.website).toBe('https://johndoe.dev');
    expect(sanitized.repositories).toHaveLength(1);
    expect(sanitized.languages).toHaveLength(3);
    expect(sanitized.pinnedRepos).toHaveLength(2);
    expect(sanitized.contributions).toBe(1250);
    expect(sanitized.followers).toBe(500);
    expect(sanitized.following).toBe(200);
  });
}); 