import { sanitizeProfile } from '../common/sanitize';

// Mock the githubRepoScraper module
jest.mock('../common/githubRepoScraper', () => ({
  scrapeRepository: jest.fn()
}));

// Mock DOM environment
const mockDocument = {
  querySelector: jest.fn(),
  querySelectorAll: jest.fn(),
  readyState: 'complete'
};

// Mock chrome runtime for testing
const mockChrome = {
  runtime: {
    onMessage: {
      addListener: jest.fn()
    }
  }
};

// Store the message listener for testing
mockChrome.runtime.onMessage.addListener = jest.fn((callback) => {
  // Store callback for potential future testing
  return callback;
});

// Mock fetch for API calls
global.fetch = jest.fn();

// Mock element for future use
// const mockElement = {
//   textContent: '',
//   querySelector: jest.fn(),
//   querySelectorAll: jest.fn()
// };

describe('Content Script Scraping', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    global.document = mockDocument as any;
    global.chrome = mockChrome as any;
  });

  test('should sanitize GitHub profile data correctly', () => {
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
          description: 'A React-based web application',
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

    expect(sanitized.username).toBe('johndoe');
    expect(sanitized.name).toBe('John Doe');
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

  test('should handle empty GitHub profile data', () => {
    const sanitized = sanitizeProfile({});

    expect(sanitized.username).toBe('');
    expect(sanitized.name).toBe('');
    expect(sanitized.bio).toBe('');
    expect(sanitized.location).toBe('');
    expect(sanitized.company).toBe('');
    expect(sanitized.website).toBe('');
    expect(sanitized.repositories).toHaveLength(0);
    expect(sanitized.languages).toHaveLength(0);
    expect(sanitized.pinnedRepos).toHaveLength(0);
    expect(sanitized.contributions).toBe(0);
    expect(sanitized.followers).toBe(0);
    expect(sanitized.following).toBe(0);
  });

  test('should limit array lengths for GitHub data', () => {
    const mockProfile = {
      username: 'testuser',
      name: 'Test User',
      bio: 'Developer',
      location: 'Location',
      company: 'Company',
      website: 'https://test.com',
      repositories: Array(15).fill({
        name: 'repo',
        description: 'description',
        language: 'JavaScript',
        stars: 10,
        forks: 5,
        lastUpdated: '1 day ago',
        topics: ['topic1', 'topic2', 'topic3', 'topic4', 'topic5', 'topic6']
      }),
      languages: Array(15).fill('Language'),
      pinnedRepos: Array(10).fill('pinned-repo'),
      contributions: 1000,
      followers: 100,
      following: 50
    };

    const sanitized = sanitizeProfile(mockProfile);

    expect(sanitized.repositories).toHaveLength(10);
    expect(sanitized.languages).toHaveLength(10);
    expect(sanitized.pinnedRepos).toHaveLength(6);
    expect(sanitized.repositories[0].topics).toHaveLength(5);
  });
});

describe('Detailed Repository Scraping Integration', () => {
  let mockScrapeRepository: any;

  beforeEach(() => {
    jest.clearAllMocks();
    global.document = mockDocument as any;
    global.chrome = mockChrome as any;
    
    // Get the mocked function
    mockScrapeRepository = require('../common/githubRepoScraper').scrapeRepository;
  });

  test('should handle scrapeDetailedRepositories action', async () => {
    // Mock the scrapeRepository function
    mockScrapeRepository.mockResolvedValue({
      name: 'test-repo',
      description: 'A test repository',
      language: 'TypeScript',
      topics: ['test', 'typescript'],
      lastUpdated: '2023-01-01T00:00:00Z',
      rootFiles: [],
      configFile: { name: 'package.json', content: '{"name": "test-repo"}' },
      entryFile: { name: 'src/index.ts', content: 'console.log("Hello World")' },
      extraFile: { name: 'README.md', content: '# Test Repository' }
    });

    // Test the scrapeDetailedRepositories function directly
    const { scrapeDetailedRepositories } = require('../content/content');
    
    const result = await scrapeDetailedRepositories('testuser', [{ name: 'test-repo' }]);

    expect(result).toEqual([
      expect.objectContaining({
        name: 'test-repo',
        description: 'A test repository',
        language: 'TypeScript'
      })
    ]);
  });

  test('should handle scrapeDetailedRepositories with multiple repos', async () => {
    mockScrapeRepository
      .mockResolvedValueOnce({
        name: 'repo1',
        description: 'First repository',
        language: 'JavaScript',
        topics: ['js'],
        lastUpdated: '2023-01-01T00:00:00Z',
        rootFiles: [],
        configFile: { name: 'package.json', content: '{"name": "repo1"}' }
      })
      .mockResolvedValueOnce({
        name: 'repo2',
        description: 'Second repository',
        language: 'Python',
        topics: ['python'],
        lastUpdated: '2023-01-02T00:00:00Z',
        rootFiles: [],
        configFile: { name: 'requirements.txt', content: 'requests==2.28.0' }
      });

    const { scrapeDetailedRepositories } = require('../content/content');
    
    const result = await scrapeDetailedRepositories('testuser', [
      { name: 'repo1' }, 
      { name: 'repo2' }
    ]);

    expect(mockScrapeRepository).toHaveBeenCalledTimes(2);
    expect(result).toEqual([
      expect.objectContaining({ name: 'repo1', language: 'JavaScript' }),
      expect.objectContaining({ name: 'repo2', language: 'Python' })
    ]);
  });

  test('should handle scrapeDetailedRepositories errors gracefully', async () => {
    mockScrapeRepository
      .mockRejectedValueOnce(new Error('API rate limit exceeded'))
      .mockResolvedValueOnce({
        name: 'repo2',
        description: 'Second repository',
        language: 'Python',
        topics: ['python'],
        lastUpdated: '2023-01-02T00:00:00Z',
        rootFiles: [],
        configFile: { name: 'requirements.txt', content: 'requests==2.28.0' }
      });

    const { scrapeDetailedRepositories } = require('../content/content');
    
    const result = await scrapeDetailedRepositories('testuser', [
      { name: 'repo1' }, 
      { name: 'repo2' }
    ]);

    expect(mockScrapeRepository).toHaveBeenCalledTimes(2);
    // Should still return success with the successful repo
    expect(result).toEqual([
      expect.objectContaining({ name: 'repo2', language: 'Python' })
    ]);
  });

  test('should limit repositories to first 3 for performance', async () => {
    mockScrapeRepository.mockResolvedValue({
      name: 'test-repo',
      description: 'A test repository',
      language: 'TypeScript',
      topics: ['test'],
      lastUpdated: '2023-01-01T00:00:00Z',
      rootFiles: [],
      configFile: { name: 'package.json', content: '{"name": "test-repo"}' }
    });

    const { scrapeDetailedRepositories } = require('../content/content');
    
    const result = await scrapeDetailedRepositories('testuser', [
      { name: 'repo1' },
      { name: 'repo2' },
      { name: 'repo3' },
      { name: 'repo4' },
      { name: 'repo5' }
    ]);

    // Should only call scrapeRepository 3 times (limited to first 3 repos)
    expect(mockScrapeRepository).toHaveBeenCalledTimes(3);
    expect(mockScrapeRepository).toHaveBeenCalledWith('testuser', 'repo1');
    expect(mockScrapeRepository).toHaveBeenCalledWith('testuser', 'repo2');
    expect(mockScrapeRepository).toHaveBeenCalledWith('testuser', 'repo3');
    expect(mockScrapeRepository).not.toHaveBeenCalledWith('testuser', 'repo4');
    expect(mockScrapeRepository).not.toHaveBeenCalledWith('testuser', 'repo5');
    
    expect(result).toHaveLength(3);
  });
});

// Note: Starred repositories scraping tests would require more complex mocking
// of the DOM structure and window.location. For now, the functionality is
// tested through the UI integration. 