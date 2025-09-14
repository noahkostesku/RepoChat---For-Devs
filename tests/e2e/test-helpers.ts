import { Page, expect } from '@playwright/test';

// Mock profile data for testing
export const mockProfile = {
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
    },
    {
      name: "ml-pipeline-toolkit",
      description: "End-to-end machine learning pipeline toolkit for data scientists",
      language: "Python",
      stars: 156,
      forks: 32,
      lastUpdated: "2 weeks ago",
      topics: ["machine-learning", "pipeline", "data-science", "automation"]
    }
  ],
  languages: ["Python", "JavaScript", "TypeScript", "SQL", "R"],
  pinnedRepos: ["ai-ethics-platform", "dataviz-dashboard", "ml-pipeline-toolkit"],
  contributions: 2847,
  followers: 892,
  following: 156
};

export const llmResponsePatterns = {
  casual: {
    iceBreakers: [
      "Hey! I noticed you're based in San Francisco and working on AI ethics. What got you interested in this field?",
      "Your GitHub profile is pretty impressive! What's the story behind your journey into open source?"
    ],
    projectDeepDives: [
      "That ai-ethics-platform project looks really cool! What was the biggest challenge you ran into while building it?",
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
  },
  formal: {
    iceBreakers: [
      "I observed that you're located in San Francisco and have established expertise in AI ethics. Could you share what initially motivated your involvement in open source initiatives within this domain?",
      "Your professional background demonstrates significant contributions to the open source community. What pivotal experience led you to pursue this career trajectory?"
    ],
    projectDeepDives: [
      "Your ai-ethics-platform repository has garnered substantial community interest with 450 stars. What were the primary technical obstacles you encountered during the development of this comprehensive bias detection system?",
      "Regarding your dataviz-dashboard project, could you elaborate on your methodology for transforming complex business analytics into accessible insights for stakeholder consumption?"
    ],
    technicalInsights: [
      "I notice you utilize both Python and JavaScript in your projects. What criteria do you employ when selecting the appropriate technology stack for different initiatives?",
      "Your repositories demonstrate proficiency in both machine learning and web development. How do you maintain current knowledge of evolving frameworks and libraries in both domains?"
    ],
    skillsPractice: [
      "Given your expertise in AI ethics, how do you approach balancing innovative development with responsible AI practices in your current role?",
      "Your repositories exhibit strong data visualization capabilities. What methodologies do you find most effective for communicating complex technical concepts to non-technical stakeholders?"
    ]
  }
};

export async function setupChromeMocks(page: Page) {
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
}

export async function mockLLMResponse(page: Page, response: any, endpoint: string = '**/api/generate-questions') {
  await page.route(endpoint, async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(response)
    });
  });
}

export async function mockLLMError(page: Page, status: number = 500, error: string = 'Internal server error') {
  await page.route('**/api/generate-questions', async route => {
    await route.fulfill({
      status,
      contentType: 'application/json',
      body: JSON.stringify({ error })
    });
  });
}

export async function setupTestState(page: Page, style: string = 'casual', length: string = 'medium') {
  await page.click('button:has-text("Scrape Profile")');
  await page.selectOption('select:first-child', style);
  await page.selectOption('select:last-child', length);
}

export async function generateQuestions(page: Page) {
  await page.click('button:has-text("Generate Questions")');
  await page.waitForSelector('text=Ice Breakers', { timeout: 10000 });
}

export async function verifyQuestionCategories(page: Page) {
  await expect(page.locator('text=Ice Breakers')).toBeVisible();
  await expect(page.locator('text=Project Deep Dives')).toBeVisible();
  await expect(page.locator('text=Technical Insights')).toBeVisible();
  await expect(page.locator('text=Skills Practice')).toBeVisible();
}

export function createPersonalizedResponse(style: 'casual' | 'formal' = 'casual') {
  const baseResponse = llmResponsePatterns[style];
  
  return {
    ...baseResponse,
    iceBreakers: [
      ...baseResponse.iceBreakers,
      `I see you have ${mockProfile.contributions} contributions on GitHub! What keeps you motivated to maintain such an active open source presence?`
    ],
    projectDeepDives: [
      ...baseResponse.projectDeepDives,
      `Your ${mockProfile.repositories[0].name} repository has ${mockProfile.repositories[0].stars} stars and ${mockProfile.repositories[0].forks} forks. What were the biggest technical challenges you faced while building that comprehensive bias detection tool?`
    ]
  };
}

export function createLengthSpecificResponse(length: 'short' | 'medium' | 'long') {
  const shortResponse = {
    iceBreakers: ["What inspired your AI ethics work?"],
    projectDeepDives: ["Biggest challenge with ai-ethics-platform?"],
    technicalInsights: ["How do you choose Python vs JavaScript?"],
    skillsPractice: ["How do you balance AI innovation with ethics?"]
  };

  const mediumResponse = llmResponsePatterns.casual;

  const longResponse = {
    iceBreakers: [
      "I noticed you're based in San Francisco and have a strong focus on AI ethics. What inspired you to start contributing to open source projects in this area? Could you share the story behind your journey and what keeps you motivated to work on these important issues?"
    ],
    projectDeepDives: [
      "Your ai-ethics-platform repository has 450 stars and 89 forks, which shows significant community interest. What were the biggest technical challenges you faced while building that comprehensive bias detection tool? I'd love to hear about the architecture decisions, the algorithms you implemented, and how you approached making complex ethical concepts accessible to developers."
    ],
    technicalInsights: [
      "I see you work primarily with Python and JavaScript, with additional experience in TypeScript, SQL, and R. How do you decide which language to use for different types of projects? What's your approach to learning new technologies when starting a new project, and how do you stay current with both Python ML libraries and JavaScript frameworks?"
    ],
    skillsPractice: [
      "Given your experience with both technical and ethical aspects of AI, how do you balance innovation with responsible development in your current role? Your repositories show strong data visualization skills - what tools or techniques do you find most effective for communicating insights to non-technical audiences, and how do you approach debugging complex ML pipelines?"
    ]
  };

  switch (length) {
    case 'short':
      return shortResponse;
    case 'long':
      return longResponse;
    default:
      return mediumResponse;
  }
}

export async function verifyResponseQuality(page: Page, expectedPatterns: string[]) {
  for (const pattern of expectedPatterns) {
    await expect(page.locator(`text=${pattern}`)).toBeVisible();
  }
}

export async function testLLMModel(page: Page, model: string, apiKey?: string) {
  await page.click('button:has-text("Settings")');
  await page.selectOption('select[name="model"]', model);
  
  if (apiKey) {
    if (model === 'openai') {
      await page.fill('input[name="openaiApiKey"]', apiKey);
    } else if (model === 'gemini') {
      await page.fill('input[name="geminiApiKey"]', apiKey);
    }
  }
  
  await page.click('button:has-text("Save")');
}

export async function verifyAPIKeyValidation(page: Page, model: string, invalidKey: string, validKey: string) {
  await testLLMModel(page, model, invalidKey);
  
  if (model === 'openai') {
    await expect(page.locator('text=OpenAI API key should start with "sk-"')).toBeVisible();
  } else if (model === 'gemini') {
    await expect(page.locator('text=Gemini API key should start with "AIza"')).toBeVisible();
  }
  
  await testLLMModel(page, model, validKey);
  
  if (model === 'openai') {
    await expect(page.locator('text=OpenAI API key should start with "sk-"')).not.toBeVisible();
  } else if (model === 'gemini') {
    await expect(page.locator('text=Gemini API key should start with "AIza"')).not.toBeVisible();
  }
} 