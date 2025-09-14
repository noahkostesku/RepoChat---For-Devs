interface AIRequest {
  profile: any;
  style: 'casual' | 'formal';
  length: 'short' | 'medium';
  llmConfig?: {
    model: 'open-source' | 'openai' | 'gemini';
    openaiApiKey?: string;
    geminiApiKey?: string;
  };
}

interface AIResponse {
  iceBreakers: string[];
  projectDeepDives: string[];
  technicalInsights: string[];
  skillsPractice: string[];
  repositorySummaries: { [key: string]: string };
}

interface RateLimitInfo {
  lastRequest: number;
  requestCount: number;
}

interface OllamaStatus {
  isRunning: boolean;
  hasModel: boolean;
  modelName: string;
  error?: string;
  corsIssue?: boolean;
}

const RATE_LIMIT_WINDOW = 10000; 
const MAX_REQUESTS_PER_WINDOW = 1;
const OLLAMA_BASE_URL = 'http://localhost:11434';
const DEEPSEEK_MODEL = 'deepseek-r1:7b';

let rateLimitInfo: RateLimitInfo = {
  lastRequest: 0,
  requestCount: 0
};

function isRateLimited(): boolean {
  const now = Date.now();
  
  if (now - rateLimitInfo.lastRequest > RATE_LIMIT_WINDOW) {
    rateLimitInfo = { lastRequest: now, requestCount: 1 };
    return false;
  }
  
  if (rateLimitInfo.requestCount >= MAX_REQUESTS_PER_WINDOW) {
    return true;
  }
  
  rateLimitInfo.requestCount++;
  return false;
}

async function checkOllamaStatus(): Promise<OllamaStatus> {
  const status: OllamaStatus = {
    isRunning: false,
    hasModel: false,
    modelName: DEEPSEEK_MODEL
  };

  try {
    const response = await fetch(`${OLLAMA_BASE_URL}/api/tags`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
      signal: AbortSignal.timeout(5000)
    });

    if (!response.ok) {
      status.error = `Ollama server responded with status ${response.status}`;
      return status;
    }

    status.isRunning = true;

    const data = await response.json();
    const models = data.models || [];
    
    status.hasModel = models.some((model: any) => 
      model.name === DEEPSEEK_MODEL || 
      model.name.startsWith('deepseek-r1')
    );

    if (!status.hasModel) {
      status.error = `Model ${DEEPSEEK_MODEL} not found. Available models: ${models.map((m: any) => m.name).join(', ')}`;
    }

    return status;

  } catch (error) {
    console.error('Ollama status check failed:', error);
    
    if (error instanceof Error) {
      if (error.name === 'AbortError' || error.name === 'TimeoutError') {
        status.error = 'Connection to Ollama timed out. Make sure Ollama is running.';
      } else if (error.message.includes('Failed to fetch') || error.message.includes('NetworkError')) {
        status.corsIssue = true;
        status.error = 'Cannot connect to Ollama. This might be a CORS issue or Ollama is not running.';
      } else {
        status.error = `Connection failed: ${error.message}`;
      }
    } else {
      status.error = 'Unknown connection error';
    }

    return status;
  }
}

async function callOllamaAPI(prompt: string): Promise<string> {

  const status = await checkOllamaStatus();
  
  if (!status.isRunning) {
    if (status.corsIssue) {
      throw new Error(`Ollama CORS Error: ${status.error}\n\nTo fix this, restart Ollama with CORS enabled:\nOLLAMA_ORIGINS="*" ollama serve`);
    }
    throw new Error(`Ollama Connection Error: ${status.error}`);
  }

  if (!status.hasModel) {
    throw new Error(`Ollama Model Error: ${status.error}\n\nTo fix this, run:\nollama pull ${DEEPSEEK_MODEL}`);
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 120000); // 120 second timeout
  
  try {
    const response = await fetch(`${OLLAMA_BASE_URL}/api/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: DEEPSEEK_MODEL,
        prompt: createEnhancedPrompt(prompt),
        stream: false,
        options: {
          temperature: 0.2,
          num_predict: 2000,
          top_k: 40,
          top_p: 0.9,
          stop: ["\n\n---", "```", "</think>"]
        }
      })
    });
    
    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorText = await response.text().catch(() => 'Unknown error');
      throw new Error(`Ollama API request failed: ${response.status} ${response.statusText}. ${errorText}`);
    }

    const data = await response.json();
    console.log('Ollama API response:', data);
    
    const responseText = data.response || data.content || '';
    
    if (!responseText || responseText.trim().length === 0) {
      throw new Error('Ollama returned an empty response. The model might be overloaded or the prompt might be too complex.');
    }
    
    return responseText;
  } catch (error) {
    clearTimeout(timeoutId);
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('Ollama request timed out after 120 seconds. The model might be processing a complex request.');
    }
    throw error;
  }
}

function createEnhancedPrompt(userPrompt: string): string {
  return `You are a helpful assistant that generates coffee chat questions based on GitHub repositories. You must respond with ONLY a valid JSON object, no other text.

EXAMPLE OUTPUT:
{
  "iceBreakers": [
    "What inspired you to start this project?",
    "How did you come up with the name for this repository?",
    "What's been the most rewarding part of working on this?"
  ],
  "projectDeepDives": [
    "Can you walk me through the main architecture of this project?",
    "What was the biggest technical challenge you faced?",
    "How do you handle data persistence in this application?"
  ],
  "technicalInsights": [
    "Why did you choose React over other frameworks for this project?",
    "How do you ensure code quality and maintainability?",
    "What testing strategies do you use?"
  ],
  "skillsPractice": [
    "What would you recommend for someone wanting to contribute?",
    "Which part of the codebase would be good for a beginner?",
    "What skills did you develop while building this?"
  ]
}

USER REQUEST:
${userPrompt}

IMPORTANT: Return ONLY the JSON object above. Do not include any explanations, markdown formatting, or additional text. Start with { and end with }.`;
}

async function callOpenAIAPI(prompt: string, apiKey: string): Promise<string> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 60000);
  
  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [
          {
            role: 'system',
            content: 'You are a helpful assistant that generates coffee chat questions based on GitHub repositories. Always respond with valid JSON only.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.2,
        max_tokens: 2000
      })
    });
    
    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      if (response.status === 401) {
        throw new Error('Invalid OpenAI API key. Please check your API key and try again.');
      } else if (response.status === 429) {
        throw new Error('OpenAI rate limit exceeded. Please wait a moment and try again.');
      } else if (response.status === 403) {
        throw new Error('OpenAI API access denied. Please check your account status and billing.');
      } else {
        throw new Error(`OpenAI API error (${response.status}): ${errorData.error?.message || response.statusText}`);
      }
    }

    const data = await response.json();
    console.log('OpenAI API response:', data);
    return data.choices?.[0]?.message?.content || '';
  } catch (error) {
    clearTimeout(timeoutId);
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('OpenAI request timed out. Please try again.');
    }
    throw error;
  }
}

async function callGeminiAPI(prompt: string, apiKey: string): Promise<string> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 60000);
  
  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-pro:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: `You are a helpful assistant that generates coffee chat questions based on GitHub repositories. Always respond with valid JSON only.\n\n${prompt}`
              }
            ]
          }
        ],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 2000
        }
      })
    });
    
    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      if (response.status === 400) {
        throw new Error('Invalid Gemini API key or request format. Please check your API key.');
      } else if (response.status === 429) {
        throw new Error('Gemini rate limit exceeded. Please wait a moment and try again.');
      } else if (response.status === 403) {
        throw new Error('Gemini API access denied. Please check your API key and quota.');
      } else {
        throw new Error(`Gemini API error (${response.status}): ${errorData.error?.message || response.statusText}`);
      }
    }

    const data = await response.json();
    console.log('Gemini API response:', data);
    return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
  } catch (error) {
    clearTimeout(timeoutId);
    if (error instanceof Error && error.name === 'AbortError') {
      throw new Error('Gemini request timed out. Please try again.');
    }
    throw error;
  }
}

async function callLLM(prompt: string, llmConfig?: any): Promise<string> {
  const model = llmConfig?.model || 'open-source';
  console.log('callLLM called with model:', model, 'llmConfig:', llmConfig);
  
  try {
    switch (model) {
      case 'openai':
        if (!llmConfig?.openaiApiKey) {
          throw new Error('OpenAI API key is required but not provided.');
        }
        return await callOpenAIAPI(prompt, llmConfig.openaiApiKey);
        
      case 'gemini':
        if (!llmConfig?.geminiApiKey) {
          throw new Error('Gemini API key is required but not provided.');
        }
        return await callGeminiAPI(prompt, llmConfig.geminiApiKey);
        
      case 'open-source':
      default:
        return await callOllamaAPI(prompt);
    }
  } catch (error) {
    console.error(`LLM call failed for model ${model}:`, error);
    
    if (error instanceof Error) {
      throw new Error(`${model.toUpperCase()} Error: ${error.message}`);
    }
    throw error;
  }
}

chrome.runtime.onMessage.addListener((request, _sender, sendResponse) => {
  if (
    request.action === 'generateQuestions' ||
    request.action === 'generateSummary' ||
    request.action === 'regenerateQuestion' ||
    request.action === 'generateSummaries'
  ) {
    console.log('Received request with llmConfig:', request.llmConfig);
    
    if (!request.prompt || typeof request.prompt !== 'string') {
      sendResponse({ 
        success: false, 
        error: 'Invalid request: prompt is required and must be a string'
      });
      return true;
    }

    callLLM(request.prompt, request.llmConfig)
      .then(response => {
        console.log('LLM API call successful, response length:', response.length);
        sendResponse({ success: true, data: { response } });
      })
      .catch(err => {
        console.error('LLM API call failed:', err);
        
        const errorMessage = err instanceof Error ? err.message : 'Unknown error occurred';
        const isOllamaError = errorMessage.toLowerCase().includes('ollama');
        const isCorsError = errorMessage.toLowerCase().includes('cors');
        const isModelError = errorMessage.toLowerCase().includes('model');
        
        sendResponse({ 
          success: false, 
          error: errorMessage,
          needsOllama: isOllamaError,
          corsIssue: isCorsError,
          modelIssue: isModelError
        });
      });
    return true; 
  }
  
  if (request.action === 'checkOllamaStatus') {
    checkOllamaStatus().then(status => {
      sendResponse({ success: true, status });
    }).catch(error => {
      sendResponse({ 
        success: false, 
        error: error instanceof Error ? error.message : 'Status check failed'
      });
    });
    return true;
  }
  
  if (request.action === 'getCachedQuestions') {
    const cacheKey = `questions_${JSON.stringify(request.data)}`;
    chrome.storage.session.get([cacheKey])
      .then((result) => {
        sendResponse({ success: true, data: result[cacheKey] || null });
      })
      .catch((error) => {
        sendResponse({ success: false, error: error.message });
      });
    
    return true;
  }
});

chrome.runtime.onStartup.addListener(() => {
  chrome.storage.session.clear();
});

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.session.clear();
});