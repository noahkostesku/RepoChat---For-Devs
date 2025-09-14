import { test, expect } from '@playwright/test';

// Simple mock data for demonstration
const mockProfile = {
  username: "janedoe",
  name: "Jane Doe",
  bio: "Senior Data Scientist passionate about AI ethics and open source",
  location: "San Francisco, CA",
  repositories: [
    {
      name: "ai-ethics-platform",
      description: "A comprehensive tool for ethical AI decision making and bias detection",
      language: "Python",
      stars: 450,
      forks: 89
    }
  ]
};

const mockLLMResponse = {
  iceBreakers: [
    "I noticed you're based in San Francisco and working on AI ethics. What got you interested in this field?",
    "Your GitHub profile shows you're passionate about open source. What's your favorite part about contributing?"
  ],
  projectDeepDives: [
    "That ai-ethics-platform project looks really interesting! What was the biggest challenge you ran into while building it?",
    "I'm curious about your dataviz-dashboard - how did you make all that complex data easy to understand?"
  ],
  technicalInsights: [
    "I see you work with Python and JavaScript. How do you decide which one to use for different projects?",
    "Your repos show you're into both ML and web dev. How do you keep up with all the new libraries and frameworks?"
  ],
  skillsPractice: [
    "Given your work on AI ethics, how do you balance innovation with responsible development?",
    "You seem really good at data viz. What tools do you find most effective for explaining complex stuff to non-tech people?"
  ]
};

test.describe('Demo: LLM Model Behavior Testing', () => {
  test.beforeEach(async ({ page }) => {
    // Mock Chrome API for extension functionality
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

    // Mock LLM API responses
    await page.route('**/api/generate-questions', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockLLMResponse)
      });
    });

    await page.goto('/dist/src/popup/popup.html');
  });

  test('Complete user journey: Profile scraping to question generation', async ({ page }) => {
    await expect(page.locator('h1')).toContainText('Repo Chat');
    await page.click('button:has-text("Scrape Profile")');
    await expect(page.locator('text=Jane Doe')).toBeVisible();
    await expect(page.locator('text=Senior Data Scientist passionate about AI ethics and open source')).toBeVisible();
    await expect(page.locator('text=San Francisco, CA')).toBeVisible();
    await page.selectOption('select:first-child', 'casual');
    await page.selectOption('select:last-child', 'medium');
    await page.click('button:has-text("Generate Questions")');
    await expect(page.locator('text=Ice Breakers')).toBeVisible();
    await expect(page.locator('text=Project Deep Dives')).toBeVisible();
    await expect(page.locator('text=Technical Insights')).toBeVisible();
    await expect(page.locator('text=Skills Practice')).toBeVisible();
    await expect(page.locator('text=I noticed you\'re based in San Francisco')).toBeVisible();
    await expect(page.locator('text=That ai-ethics-platform project looks really interesting')).toBeVisible();
    await expect(page.locator('text=I see you work with Python and JavaScript')).toBeVisible();
    await expect(page.locator('text=Given your work on AI ethics')).toBeVisible();
  });

  test('LLM responses adapt to different styles', async ({ page }) => {

    await page.click('button:has-text("Scrape Profile")');
    await page.selectOption('select:first-child', 'casual');
    await page.selectOption('select:last-child', 'medium');
    await page.click('button:has-text("Generate Questions")');
    await expect(page.locator('text=What got you interested in this field?')).toBeVisible();
    await expect(page.locator('text=That ai-ethics-platform project looks really interesting')).toBeVisible();
    await expect(page.locator('text=Your repos show you\'re into both ML and web dev')).toBeVisible();

    await page.route('**/api/generate-questions', async route => {
      const formalResponse = {
        iceBreakers: [
          "I observed that you're located in San Francisco and have established expertise in AI ethics. Could you share what initially motivated your involvement in open source initiatives within this domain?"
        ],
        projectDeepDives: [
          "Your ai-ethics-platform repository has garnered substantial community interest with 450 stars. What were the primary technical obstacles you encountered during the development of this comprehensive bias detection system?"
        ],
        technicalInsights: [
          "I notice you utilize both Python and JavaScript in your projects. What criteria do you employ when selecting the appropriate technology stack for different initiatives?"
        ],
        skillsPractice: [
          "Given your expertise in AI ethics, how do you approach balancing innovative development with responsible AI practices in your current role?"
        ]
      };
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(formalResponse)
      });
    });

    await page.selectOption('select:first-child', 'formal');
    await page.click('button:has-text("Generate Questions")');
    await expect(page.locator('text=I observed that you\'re located in San Francisco')).toBeVisible();
    await expect(page.locator('text=garnered substantial community interest')).toBeVisible();
    await expect(page.locator('text=What criteria do you employ when selecting')).toBeVisible();
  });

  test('LLM responses include profile-specific context', async ({ page }) => {
    await page.click('button:has-text("Scrape Profile")');
    await page.selectOption('select:first-child', 'casual');
    await page.selectOption('select:last-child', 'medium');
    await page.click('button:has-text("Generate Questions")');

    await expect(page.locator('text=San Francisco')).toBeVisible();
    await expect(page.locator('text=AI ethics')).toBeVisible();
    await expect(page.locator('text=ai-ethics-platform')).toBeVisible();
    await expect(page.locator('text=Python and JavaScript')).toBeVisible();
  });

  test('LLM handles errors gracefully', async ({ page }) => {
    await page.click('button:has-text("Scrape Profile")');
    await page.selectOption('select:first-child', 'casual');
    await page.selectOption('select:last-child', 'medium');

    await page.route('**/api/generate-questions', async route => {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Internal server error' })
      });
    });

    await page.click('button:has-text("Generate Questions")');

    await expect(page.locator('text=Failed to generate questions')).toBeVisible();
  });
}); 