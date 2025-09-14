import { test, expect } from '@playwright/test';

// Mock data for testing
const mockProfile = {
  username: "janedoe",
  name: "Jane Doe",
  bio: "Senior Data Scientist passionate about AI ethics and open source",
  location: "San Francisco, CA",
  company: "Tech Innovations",
  website: "https://janedoe.dev",
  repositories: [
    {
      name: "ai-ethics-platform",
      description: "A comprehensive tool for ethical AI decision making and bias detection",
      language: "Python",
      stars: 450,
      forks: 89,
      lastUpdated: "3 days ago",
      topics: ["ai", "ethics", "machine-learning", "bias-detection"]
    },
    {
      name: "dataviz-dashboard",
      description: "Interactive dashboard for business analytics with real-time data visualization",
      language: "JavaScript",
      stars: 234,
      forks: 45,
      lastUpdated: "1 week ago",
      topics: ["data-visualization", "dashboard", "analytics", "react"]
    }
  ],
  languages: ["Python", "JavaScript", "TypeScript", "SQL", "R"],
  pinnedRepos: ["ai-ethics-platform", "dataviz-dashboard"],
  contributions: 2847,
  followers: 892,
  following: 156
};

const mockLLMResponse = {
  iceBreakers: [
    "I noticed you're based in San Francisco and have a strong focus on AI ethics. What inspired you to start contributing to open source projects in this area?",
    "Your bio mentions being passionate about AI ethics and open source. What was the moment that made you realize this was the direction you wanted to take your career?"
  ],
  projectDeepDives: [
    "Your ai-ethics-platform repository has 450 stars and 89 forks. What were the biggest technical challenges you faced while building that comprehensive bias detection tool?",
    "I'm curious about your dataviz-dashboard project. How did you approach making complex business analytics accessible to stakeholders through real-time visualization?"
  ],
  technicalInsights: [
    "I see you work primarily with Python and JavaScript. How do you decide which language to use for different types of projects?",
    "Your repositories show a mix of machine learning and web development skills. How do you stay current with both Python ML libraries and JavaScript frameworks?"
  ],
  skillsPractice: [
    "Given your experience with both technical and ethical aspects of AI, how do you balance innovation with responsible development in your current role?",
    "Your repositories show strong data visualization skills. What tools or techniques do you find most effective for communicating insights to non-technical audiences?"
  ],
  repositorySummaries: {
    "ai-ethics-platform": "A comprehensive tool for ethical AI decision making and bias detection. This project helps organizations identify and mitigate bias in their machine learning models.",
    "dataviz-dashboard": "An interactive dashboard for business analytics with real-time data visualization capabilities. Built with React and modern JavaScript."
  }
};

test.describe('UI User Journey - LLM Model Behavior', () => {
  test.beforeEach(async ({ page }) => {

    await page.addInitScript(() => {
      (window as any).chrome = {
        tabs: {
          query: () => Promise.resolve([{ 
            url: 'https://github.com/janedoe?tab=repositories',
            id: 123 
          }]),
          sendMessage: () => Promise.resolve({
            success: true,
            data: mockProfile
          })
        },
        storage: {
          sync: {
            get: (keys: string[], callback: Function) => {
              callback({ llmConfig: { model: 'open-source' } });
            },
            set: () => Promise.resolve()
          }
        }
      };
    });

    await page.route('**/api/generate-questions', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockLLMResponse)
      });
    });

    await page.route('**/api/generate-summaries', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ summaries: mockLLMResponse.repositorySummaries })
      });
    });

    await page.goto('/dist/src/popup/popup.html');
  });

  test('Complete user journey: Profile scraping to question generation', async ({ page }) => {

    await expect(page.locator('h1')).toContainText('Repo Chat');
    await expect(page.locator('text=Select repository and length, then click Generate Summary')).toBeVisible();
    await page.click('button:has-text("Scrape Profile")');
    await expect(page.locator('text=Jane Doe')).toBeVisible();
    await expect(page.locator('text=Senior Data Scientist passionate about AI ethics and open source')).toBeVisible();
    await expect(page.locator('text=San Francisco, CA')).toBeVisible();
    await page.selectOption('select:first-child', 'casual');
    await page.selectOption('select:last-child', 'medium');
    await page.click('button:has-text("Generate Questions")');
    await expect(page.locator('text=Generating questions')).toBeVisible();
    await expect(page.locator('text=Ice Breakers')).toBeVisible();
    await expect(page.locator('text=Project Deep Dives')).toBeVisible();
    await expect(page.locator('text=Technical Insights')).toBeVisible();
    await expect(page.locator('text=Skills Practice')).toBeVisible();
    await expect(page.locator('text=I noticed you\'re based in San Francisco')).toBeVisible();
    await expect(page.locator('text=Your ai-ethics-platform repository has 450 stars')).toBeVisible();
    await expect(page.locator('text=I see you work primarily with Python and JavaScript')).toBeVisible();
  });

  test('LLM model selection and API key validation', async ({ page }) => {

    const models = ['open-source', 'openai', 'gemini'];
    
    for (const model of models) {
      await page.click('button:has-text("Settings")');
      await page.selectOption('select[name="model"]', model);
      
      if (model === 'openai') {
        await page.fill('input[name="openaiApiKey"]', 'invalid-key');
        await expect(page.locator('text=OpenAI API key should start with "sk-"')).toBeVisible();
        await page.fill('input[name="openaiApiKey"]', 'sk-valid-key-123');
        await expect(page.locator('text=OpenAI API key should start with "sk-"')).not.toBeVisible();
      }
      
      if (model === 'gemini') {
        await page.fill('input[name="geminiApiKey"]', 'invalid-key');
        await expect(page.locator('text=Gemini API key should start with "AIza"')).toBeVisible();
        await page.fill('input[name="geminiApiKey"]', 'AIzaValidKey123');
        await expect(page.locator('text=Gemini API key should start with "AIza"')).not.toBeVisible();
      }
      
      await page.click('button:has-text("Save")');
    }
  });

  test('Question regeneration with different styles and lengths', async ({ page }) => {

    await page.click('button:has-text("Scrape Profile")');
    await page.selectOption('select:first-child', 'formal');
    await page.selectOption('select:last-child', 'long');
    await page.click('button:has-text("Generate Questions")');
    await expect(page.locator('text=Ice Breakers')).toBeVisible();

    const categories = ['iceBreakers', 'projectDeepDives', 'technicalInsights', 'skillsPractice'];
    
    for (const category of categories) {
      await page.click(`button[data-category="${category}"]`);
      await expect(page.locator(`[data-category="${category}"] .loading`)).toBeVisible();
      await expect(page.locator(`[data-category="${category}"] .loading`)).not.toBeVisible();
    }

    const styleLengthCombinations = [
      { style: 'casual', length: 'short' },
      { style: 'formal', length: 'medium' },
      { style: 'casual', length: 'long' }
    ];

    for (const combo of styleLengthCombinations) {
      await page.selectOption('select:first-child', combo.style);
      await page.selectOption('select:last-child', combo.length);
      await page.click('button:has-text("Generate Questions")');
      await expect(page.locator('text=Ice Breakers')).toBeVisible();
    }
  });

  test('Repository summary generation', async ({ page }) => {

    await page.click('button:has-text("Scrape Profile")');
    await page.click('button:has-text("Repository Summaries")');
    await page.check('input[value="ai-ethics-platform"]');
    await page.check('input[value="dataviz-dashboard"]');
    await page.click('button:has-text("Generate Summaries")');
    await expect(page.locator('text=Generating summaries')).toBeVisible();
    await expect(page.locator('text=A comprehensive tool for ethical AI decision making and bias detection')).toBeVisible();
    await expect(page.locator('text=An interactive dashboard for business analytics')).toBeVisible();
  });

  test('Copy functionality and clipboard operations', async ({ page }) => {

    await page.click('button:has-text("Scrape Profile")');
    await page.selectOption('select:first-child', 'casual');
    await page.selectOption('select:last-child', 'medium');
    await page.click('button:has-text("Generate Questions")');
    await expect(page.locator('text=Ice Breakers')).toBeVisible();

    const firstQuestion = page.locator('.question-item').first();
    await firstQuestion.click();
    
    await expect(page.locator('text=Copied!')).toBeVisible();
    await page.click('button:has-text("Copy All Questions")');
    await expect(page.locator('text=All questions copied to clipboard!')).toBeVisible();
  });

  test('Error handling and edge cases', async ({ page }) => {

    await page.route('**/api/generate-questions', async route => {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Internal server error' })
      });
    });

    await page.click('button:has-text("Scrape Profile")');
    await page.selectOption('select:first-child', 'casual');
    await page.selectOption('select:last-child', 'medium');
    await page.click('button:has-text("Generate Questions")');
    await expect(page.locator('text=Failed to generate questions')).toBeVisible();

    await page.route('**/api/generate-questions', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ invalid: 'response' })
      });
    });

    await page.click('button:has-text("Generate Questions")');
    await expect(page.locator('text=Invalid response format')).toBeVisible();
  });

  test('Accessibility and keyboard navigation', async ({ page }) => {

    await page.keyboard.press('Tab');
    await expect(page.locator('select:focus')).toBeVisible();
    await expect(page.locator('[role="button"]')).toBeVisible();
    await expect(page.locator('[aria-label*="question"]')).toBeVisible();
    await expect(page.locator('[aria-describedby]')).toBeVisible();
  });

  test('Performance and loading states', async ({ page }) => {

    await page.click('button:has-text("Scrape Profile")');
    await expect(page.locator('text=Scraping profile')).toBeVisible();
    await page.selectOption('select:first-child', 'casual');
    await page.selectOption('select:last-child', 'medium');
    await page.click('button:has-text("Generate Questions")');
    await expect(page.locator('text=Generating questions')).toBeVisible();
    await expect(page.locator('text=Scraping profile')).not.toBeVisible();
    await expect(page.locator('text=Generating questions')).not.toBeVisible();
  });
}); 