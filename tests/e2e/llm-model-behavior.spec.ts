import { test, expect } from '@playwright/test';

const llmResponsePatterns = {
  casual: {
    iceBreakers: [
      "Hey! I noticed you're based in San Francisco and working on AI ethics. What got you interested in this field?",
      "Your GitHub profile is pretty impressive! What's the story behind your journey into open source?"
    ],
    projectDeepDives: [
      "That ai-ethics-platform project looks really cool! What was the biggest challenge you ran into while building it?",
      "I'm curious about your dataviz-dashboard - how did you make all that complex data easy to understand?"
    ]
  },
  formal: {
    iceBreakers: [
      "I observed that you're located in San Francisco and have established expertise in AI ethics. Could you share what initially motivated your involvement in open source initiatives within this domain?",
      "Your professional background demonstrates significant contributions to the open source community. What pivotal experience led you to pursue this career trajectory?"
    ],
    projectDeepDives: [
      "Your ai-ethics-platform repository has garnered substantial community interest with 450 stars. What were the primary technical obstacles you encountered during the development of this comprehensive bias detection system?",
      "Regarding your dataviz-dashboard project, could you elaborate on your methodology for transforming complex business analytics into accessible insights for stakeholder consumption?"
    ]
  }
};

const mockProfile = {
  username: "janedoe",
  name: "Jane Doe",
  bio: "Senior Data Scientist passionate about AI ethics and open source",
  location: "San Francisco, CA",
  company: "Tech Innovations",
  repositories: [
    {
      name: "ai-ethics-platform",
      description: "A comprehensive tool for ethical AI decision making and bias detection",
      language: "Python",
      stars: 450,
      forks: 89,
      lastUpdated: "3 days ago"
    }
  ]
};

test.describe('LLM Model Behavior and Response Patterns', () => {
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

    await page.goto('/dist/src/popup/popup.html');
  });

  test('LLM responses follow style-specific patterns', async ({ page }) => {

    await page.click('button:has-text("Scrape Profile")');
    await page.selectOption('select:first-child', 'casual');
    await page.selectOption('select:last-child', 'medium');

    await page.route('**/api/generate-questions', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(llmResponsePatterns.casual)
      });
    });

    await page.click('button:has-text("Generate Questions")');

    await expect(page.locator('text=Hey! I noticed you\'re based in San Francisco')).toBeVisible();
    await expect(page.locator('text=That ai-ethics-platform project looks really cool')).toBeVisible();
    await expect(page.locator('text=pretty impressive')).toBeVisible();

    await page.selectOption('select:first-child', 'formal');
    
    await page.route('**/api/generate-questions', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(llmResponsePatterns.formal)
      });
    });

    await page.click('button:has-text("Generate Questions")');

    await expect(page.locator('text=I observed that you\'re located in San Francisco')).toBeVisible();
    await expect(page.locator('text=Your professional background demonstrates')).toBeVisible();
    await expect(page.locator('text=garnered substantial community interest')).toBeVisible();
  });

  test('LLM responses adapt to different lengths', async ({ page }) => {
    await page.click('button:has-text("Scrape Profile")');
    await page.selectOption('select:first-child', 'casual');

    await page.selectOption('select:last-child', 'short');
    
    await page.route('**/api/generate-questions', async route => {
      const shortResponse = {
        iceBreakers: ["What inspired your AI ethics work?"],
        projectDeepDives: ["Biggest challenge with ai-ethics-platform?"],
        technicalInsights: ["How do you choose Python vs JavaScript?"],
        skillsPractice: ["How do you balance AI innovation with ethics?"]
      };
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(shortResponse)
      });
    });

    await page.click('button:has-text("Generate Questions")');

    await expect(page.locator('text=What inspired your AI ethics work?')).toBeVisible();
    await expect(page.locator('text=Biggest challenge with ai-ethics-platform?')).toBeVisible();

    await page.selectOption('select:last-child', 'long');
    
    await page.route('**/api/generate-questions', async route => {
      const longResponse = {
        iceBreakers: [
          "I noticed you're based in San Francisco and have a strong focus on AI ethics. What inspired you to start contributing to open source projects in this area? Could you share the story behind your journey and what keeps you motivated to work on these important issues?"
        ],
        projectDeepDives: [
          "Your ai-ethics-platform repository has 450 stars and 89 forks, which shows significant community interest. What were the biggest technical challenges you faced while building that comprehensive bias detection tool? I'd love to hear about the architecture decisions, the algorithms you implemented, and how you approached making complex ethical concepts accessible to developers."
        ]
      };
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(longResponse)
      });
    });

    await page.click('button:has-text("Generate Questions")');

    await expect(page.locator('text=Could you share the story behind your journey')).toBeVisible();
    await expect(page.locator('text=architecture decisions, the algorithms you implemented')).toBeVisible();
  });

  test('LLM responses include profile-specific context', async ({ page }) => {
    await page.click('button:has-text("Scrape Profile")');
    await page.selectOption('select:first-child', 'casual');
    await page.selectOption('select:last-child', 'medium');

    await page.route('**/api/generate-questions', async route => {
      const contextualResponse = {
        iceBreakers: [
          "I noticed you're based in San Francisco and have a strong focus on AI ethics. What inspired you to start contributing to open source projects in this area?",
          "Your bio mentions being passionate about AI ethics and open source. What was the moment that made you realize this was the direction you wanted to take your career?"
        ],
        projectDeepDives: [
          "Your ai-ethics-platform repository has 450 stars and 89 forks. What were the biggest technical challenges you faced while building that comprehensive bias detection tool?",
          "I'm curious about your dataviz-dashboard project. How did you approach making complex business analytics accessible to stakeholders through real-time visualization?"
        ]
      };
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(contextualResponse)
      });
    });

    await page.click('button:has-text("Generate Questions")');

    await expect(page.locator('text=San Francisco')).toBeVisible();
    await expect(page.locator('text=AI ethics')).toBeVisible();
    await expect(page.locator('text=450 stars and 89 forks')).toBeVisible();
    await expect(page.locator('text=ai-ethics-platform')).toBeVisible();
    await expect(page.locator('text=dataviz-dashboard')).toBeVisible();
  });

  test('LLM responses maintain consistent structure across categories', async ({ page }) => {
    await page.click('button:has-text("Scrape Profile")');
    await page.selectOption('select:first-child', 'casual');
    await page.selectOption('select:last-child', 'medium');

    await page.route('**/api/generate-questions', async route => {
      const structuredResponse = {
        iceBreakers: [
          "What inspired your AI ethics work?",
          "How did you get into open source?"
        ],
        projectDeepDives: [
          "What challenges did you face with ai-ethics-platform?",
          "How did you approach the dataviz-dashboard?"
        ],
        technicalInsights: [
          "How do you choose between Python and JavaScript?",
          "What's your approach to learning new technologies?"
        ],
        skillsPractice: [
          "How do you balance innovation with ethics?",
          "What tools do you use for data visualization?"
        ]
      };
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(structuredResponse)
      });
    });

    await page.click('button:has-text("Generate Questions")');

    await expect(page.locator('text=Ice Breakers')).toBeVisible();
    await expect(page.locator('text=Project Deep Dives')).toBeVisible();
    await expect(page.locator('text=Technical Insights')).toBeVisible();
    await expect(page.locator('text=Skills Practice')).toBeVisible();

    await expect(page.locator('text=What inspired your AI ethics work?')).toBeVisible();
    await expect(page.locator('text=What challenges did you face with ai-ethics-platform?')).toBeVisible();
    await expect(page.locator('text=How do you choose between Python and JavaScript?')).toBeVisible();
    await expect(page.locator('text=How do you balance innovation with ethics?')).toBeVisible();
  });

  test('LLM responses handle edge cases gracefully', async ({ page }) => {
    await page.click('button:has-text("Scrape Profile")');
    await page.selectOption('select:first-child', 'casual');
    await page.selectOption('select:last-child', 'medium');

    await page.route('**/api/generate-questions', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({})
      });
    });

    await page.click('button:has-text("Generate Questions")');
    await expect(page.locator('text=No questions generated')).toBeVisible();

    await page.route('**/api/generate-questions', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ iceBreakers: "not an array" })
      });
    });

    await page.click('button:has-text("Generate Questions")');
    await expect(page.locator('text=Invalid response format')).toBeVisible();

    await page.route('**/api/generate-questions', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ 
          iceBreakers: ["Question 1"],
        })
      });
    });

    await page.click('button:has-text("Generate Questions")');
    await expect(page.locator('text=Question 1')).toBeVisible();
    await expect(page.locator('text=No questions available')).toBeVisible();
  });

  test('LLM responses are personalized based on repository data', async ({ page }) => {
    await page.click('button:has-text("Scrape Profile")');
    await page.selectOption('select:first-child', 'casual');
    await page.selectOption('select:last-child', 'medium');

    await page.route('**/api/generate-questions', async route => {
      const personalizedResponse = {
        iceBreakers: [
          "I see you have 450 stars on your ai-ethics-platform! What's the story behind that project?",
          "Your dataviz-dashboard looks really interesting. What inspired you to build it?"
        ],
        projectDeepDives: [
          "The ai-ethics-platform has 89 forks, which shows strong community interest. What features are people most excited about?",
          "I noticed your dataviz-dashboard uses JavaScript. What made you choose that tech stack?"
        ]
      };
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(personalizedResponse)
      });
    });

    await page.click('button:has-text("Generate Questions")');

    await expect(page.locator('text=450 stars on your ai-ethics-platform')).toBeVisible();
    await expect(page.locator('text=89 forks, which shows strong community interest')).toBeVisible();
    await expect(page.locator('text=dataviz-dashboard uses JavaScript')).toBeVisible();
  });

  test('LLM responses maintain conversation flow', async ({ page }) => {
    await page.click('button:has-text("Scrape Profile")');
    await page.selectOption('select:first-child', 'casual');
    await page.selectOption('select:last-child', 'medium');

    await page.route('**/api/generate-questions', async route => {
      const conversationalResponse = {
        iceBreakers: [
          "I noticed you're based in San Francisco and working on AI ethics. What got you interested in this field?",
          "Your GitHub shows you're really passionate about open source. What's your favorite part about contributing to the community?"
        ],
        projectDeepDives: [
          "That ai-ethics-platform project looks really interesting! What was the biggest challenge you ran into while building it?",
          "I'm curious about your dataviz-dashboard - how did you make all that complex data easy to understand?"
        ]
      };
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(conversationalResponse)
      });
    });

    await page.click('button:has-text("Generate Questions")');

    await expect(page.locator('text=What got you interested in this field?')).toBeVisible();
    await expect(page.locator('text=What\'s your favorite part about contributing')).toBeVisible();
    await expect(page.locator('text=That ai-ethics-platform project looks really interesting')).toBeVisible();
    await expect(page.locator('text=how did you make all that complex data easy to understand')).toBeVisible();
  });
}); 