import { test, expect } from '@playwright/test';
import { 
  setupChromeMocks, 
  mockLLMResponse, 
  mockLLMError,
  setupTestState,
  generateQuestions,
  verifyQuestionCategories,
  llmResponsePatterns,
  createPersonalizedResponse,
  createLengthSpecificResponse,
  testLLMModel,
  verifyAPIKeyValidation
} from './test-helpers';

test.describe('LLM Model Behavior Testing', () => {
  test.beforeEach(async ({ page }) => {
    await setupChromeMocks(page);
    await page.goto('/dist/src/popup/popup.html');
  });

  test('LLM generates questions with correct style patterns', async ({ page }) => {

    await setupTestState(page, 'casual', 'medium');
    await mockLLMResponse(page, llmResponsePatterns.casual);
    await generateQuestions(page);

    await expect(page.locator('text=Hey! I noticed you\'re based in San Francisco')).toBeVisible();
    await expect(page.locator('text=That ai-ethics-platform project looks really cool')).toBeVisible();
    await expect(page.locator('text=pretty impressive')).toBeVisible();

    await setupTestState(page, 'formal', 'medium');
    await mockLLMResponse(page, llmResponsePatterns.formal);
    await generateQuestions(page);

    await expect(page.locator('text=I observed that you\'re located in San Francisco')).toBeVisible();
    await expect(page.locator('text=Your professional background demonstrates')).toBeVisible();
    await expect(page.locator('text=garnered substantial community interest')).toBeVisible();
  });

  test('LLM adapts responses to different lengths', async ({ page }) => {
    await setupTestState(page, 'casual', 'short');
    
    const shortResponse = createLengthSpecificResponse('short');
    await mockLLMResponse(page, shortResponse);
    await generateQuestions(page);

    await expect(page.locator('text=What inspired your AI ethics work?')).toBeVisible();
    await expect(page.locator('text=Biggest challenge with ai-ethics-platform?')).toBeVisible();

    await setupTestState(page, 'casual', 'long');
    const longResponse = createLengthSpecificResponse('long');
    await mockLLMResponse(page, longResponse);
    await generateQuestions(page);

    await expect(page.locator('text=Could you share the story behind your journey')).toBeVisible();
    await expect(page.locator('text=architecture decisions, the algorithms you implemented')).toBeVisible();
  });

  test('LLM includes profile-specific context in responses', async ({ page }) => {
    await setupTestState(page, 'casual', 'medium');
    
    const personalizedResponse = createPersonalizedResponse('casual');
    await mockLLMResponse(page, personalizedResponse);
    await generateQuestions(page);

    await expect(page.locator('text=San Francisco')).toBeVisible();
    await expect(page.locator('text=AI ethics')).toBeVisible();
    await expect(page.locator('text=450 stars and 89 forks')).toBeVisible();
    await expect(page.locator('text=ai-ethics-platform')).toBeVisible();
  });

  test('LLM maintains consistent response structure', async ({ page }) => {
    await setupTestState(page, 'casual', 'medium');
    await mockLLMResponse(page, llmResponsePatterns.casual);
    await generateQuestions(page);
    await verifyQuestionCategories(page);

    await expect(page.locator('text=What got you interested in this field?')).toBeVisible();
    await expect(page.locator('text=What was the biggest challenge you ran into')).toBeVisible();
    await expect(page.locator('text=How do you decide which one to use')).toBeVisible();
    await expect(page.locator('text=How do you balance innovation with responsible development')).toBeVisible();
  });

  test('LLM handles errors gracefully', async ({ page }) => {
    await setupTestState(page, 'casual', 'medium');
    
    await mockLLMError(page, 500, 'Internal server error');
    await generateQuestions(page);
    await expect(page.locator('text=Failed to generate questions')).toBeVisible();

    await mockLLMResponse(page, { invalid: 'response' });
    await generateQuestions(page);
    await expect(page.locator('text=Invalid response format')).toBeVisible();

    await mockLLMResponse(page, {});
    await generateQuestions(page);
    await expect(page.locator('text=No questions generated')).toBeVisible();
  });

  test('LLM model selection and API key validation', async ({ page }) => {

    await verifyAPIKeyValidation(page, 'openai', 'invalid-key', 'sk-valid-key-123');
    await verifyAPIKeyValidation(page, 'gemini', 'invalid-key', 'AIzaValidKey123');
    await testLLMModel(page, 'open-source');
    await expect(page.locator('text=API key is required')).not.toBeVisible();
  });

  test('LLM generates conversational and engaging questions', async ({ page }) => {
    await setupTestState(page, 'casual', 'medium');
    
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
    
    await mockLLMResponse(page, conversationalResponse);
    await generateQuestions(page);

    await expect(page.locator('text=What got you interested in this field?')).toBeVisible();
    await expect(page.locator('text=What\'s your favorite part about contributing')).toBeVisible();
    await expect(page.locator('text=That ai-ethics-platform project looks really interesting')).toBeVisible();
    await expect(page.locator('text=how did you make all that complex data easy to understand')).toBeVisible();
  });

  test('LLM responses are personalized based on repository metrics', async ({ page }) => {
    await setupTestState(page, 'casual', 'medium');
    
    const metricsResponse = {
      iceBreakers: [
        "I see you have 450 stars on your ai-ethics-platform! What's the story behind that project?",
        "Your dataviz-dashboard looks really interesting. What inspired you to build it?"
      ],
      projectDeepDives: [
        "The ai-ethics-platform has 89 forks, which shows strong community interest. What features are people most excited about?",
        "I noticed your dataviz-dashboard uses JavaScript. What made you choose that tech stack?"
      ]
    };
    
    await mockLLMResponse(page, metricsResponse);
    await generateQuestions(page);

    await expect(page.locator('text=450 stars on your ai-ethics-platform')).toBeVisible();
    await expect(page.locator('text=89 forks, which shows strong community interest')).toBeVisible();
    await expect(page.locator('text=dataviz-dashboard uses JavaScript')).toBeVisible();
  });
}); 