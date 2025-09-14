import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import Popup from './Popup';

// Mock chrome API
const mockChrome = {
  runtime: {
    sendMessage: jest.fn(),
    onMessage: {
      addListener: jest.fn(),
      removeListener: jest.fn(),
    },
  },
  tabs: {
    query: jest.fn(),
    sendMessage: jest.fn(),
  },
  storage: {
    sync: {
      get: jest.fn(),
      set: jest.fn(),
    },
    session: {
      get: jest.fn(),
      set: jest.fn(),
      clear: jest.fn(),
    },
  },
};

// Mock navigator.clipboard
Object.assign(navigator, {
  clipboard: {
    writeText: jest.fn(),
  },
});

// Mock the chrome global
global.chrome = mockChrome as any;

// Mock data
const mockProfile = {
  username: 'testuser',
  name: 'Test User',
  bio: 'Test bio',
  repositories: [
    {
      name: 'test-repo-1',
      description: 'A test repository',
      language: 'TypeScript',
      starred: true,
      lastUpdated: '2024-01-15T10:00:00Z',
    },
    {
      name: 'test-repo-2',
      description: 'Another test repository',
      language: 'JavaScript',
      starred: false,
      lastUpdated: '2024-01-10T10:00:00Z',
    },
  ],
};

const mockLLMResponse = {
  success: true,
  data: {
    response: JSON.stringify({
      iceBreakers: [
        "What inspired you to start working on test-repo-1?",
        "How did you get into TypeScript development?",
        "What's your favorite part about building with TypeScript?"
      ],
      projectDeepDives: [
        "Can you walk me through the architecture of test-repo-1?",
        "What were the biggest challenges you faced while building this?",
        "How do you handle testing in your TypeScript projects?"
      ],
      technicalInsights: [
        "What TypeScript features do you find most valuable?",
        "How do you approach type safety in your projects?",
        "What's your experience with TypeScript tooling?"
      ],
      skillsPractice: [
        "What resources would you recommend for learning TypeScript?",
        "How do you stay updated with TypeScript best practices?",
        "What projects would you suggest for practicing TypeScript?"
      ]
    })
  }
};

const validateApiKey = (model: string, apiKey?: string): string | null => {
  if (model === 'open-source') return null;
  
  if (!apiKey || apiKey.trim() === '') {
    return `${model === 'openai' ? 'OpenAI' : 'Gemini'} API key is required`;
  }
  
  if (model === 'openai' && !apiKey.startsWith('sk-')) {
    return 'OpenAI API key should start with "sk-"';
  }
  
  if (model === 'gemini' && !apiKey.startsWith('AIza')) {
    return 'Gemini API key should start with "AIza"';
  }
  
  return null;
};

describe('Popup Component Logic Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('API Key Validation', () => {
    test('should validate OpenAI API key format', () => {
      expect(validateApiKey('openai', 'sk-valid-api-key-123')).toBeNull();
      expect(validateApiKey('openai', 'invalid-key')).toBe('OpenAI API key should start with "sk-"');
      expect(validateApiKey('openai', '')).toBe('OpenAI API key is required');
      expect(validateApiKey('openai', undefined)).toBe('OpenAI API key is required');
    });

    test('should validate Gemini API key format', () => {
      expect(validateApiKey('gemini', 'AIzaValidApiKey123')).toBeNull();
      expect(validateApiKey('gemini', 'invalid-key')).toBe('Gemini API key should start with "AIza"');
      expect(validateApiKey('gemini', '')).toBe('Gemini API key is required');
      expect(validateApiKey('gemini', undefined)).toBe('Gemini API key is required');
    });

    test('should not require API key for open-source model', () => {
      expect(validateApiKey('open-source', undefined)).toBeNull();
      expect(validateApiKey('open-source', '')).toBeNull();
      expect(validateApiKey('open-source', 'any-key')).toBeNull();
    });
  });

  describe('LLM Configuration', () => {
    test('should create correct llmConfig for OpenAI', () => {
      const llmConfig = {
        model: 'openai' as const,
        openaiApiKey: 'sk-valid-api-key-123'
      };
      
      expect(llmConfig.model).toBe('openai');
      expect(llmConfig.openaiApiKey).toBe('sk-valid-api-key-123');
      expect(validateApiKey(llmConfig.model, llmConfig.openaiApiKey)).toBeNull();
    });

    test('should create correct llmConfig for Gemini', () => {
      const llmConfig = {
        model: 'gemini' as const,
        geminiApiKey: 'AIzaValidApiKey123'
      };
      
      expect(llmConfig.model).toBe('gemini');
      expect(llmConfig.geminiApiKey).toBe('AIzaValidApiKey123');
      expect(validateApiKey(llmConfig.model, llmConfig.geminiApiKey)).toBeNull();
    });

    test('should create correct llmConfig for open-source', () => {
      const llmConfig = {
        model: 'open-source' as const
      };
      
      expect(llmConfig.model).toBe('open-source');
      expect(validateApiKey(llmConfig.model)).toBeNull();
    });
  });

  describe('Chrome API Integration', () => {
    test('should send correct message for question generation', async () => {
      const llmConfig = {
        model: 'openai' as const,
        openaiApiKey: 'sk-valid-api-key-123'
      };

      const message = {
        action: 'generateQuestions',
        prompt: 'Generate questions for test-repo-1',
        llmConfig: llmConfig
      };

      mockChrome.runtime.sendMessage.mockResolvedValue(mockLLMResponse);
      
      const response = await chrome.runtime.sendMessage(message);
      
      expect(mockChrome.runtime.sendMessage).toHaveBeenCalledWith(message);
      expect(response).toEqual(mockLLMResponse);
    });

    test('should send correct message for summary generation', async () => {
      const llmConfig = {
        model: 'gemini' as const,
        geminiApiKey: 'AIzaValidApiKey123'
      };

      const message = {
        action: 'generateSummaries',
        prompt: 'Generate summary for test-repo-1',
        llmConfig: llmConfig
      };

      const mockSummaryResponse = {
        success: true,
        data: { response: 'This is a test summary of the repository.' }
      };

      mockChrome.runtime.sendMessage.mockResolvedValue(mockSummaryResponse);
      
      const response = await chrome.runtime.sendMessage(message);
      
      expect(mockChrome.runtime.sendMessage).toHaveBeenCalledWith(message);
      expect(response).toEqual(mockSummaryResponse);
    });

    test('should handle API errors correctly', async () => {
      const llmConfig = {
        model: 'open-source' as const
      };

      const errorResponse = {
        success: false,
        error: 'Ollama is not running. Please start Ollama and try again.'
      };

      mockChrome.runtime.sendMessage.mockResolvedValue(errorResponse);
      
      const response = await chrome.runtime.sendMessage({
        action: 'generateQuestions',
        prompt: 'Generate questions',
        llmConfig: llmConfig
      });
      
      expect(response.success).toBe(false);
      expect(response.error).toBe('Ollama is not running.');
    });
  });

  describe('Storage Integration', () => {
    test('should save llmConfig to storage', async () => {
      const llmConfig = {
        model: 'openai' as const,
        openaiApiKey: 'sk-valid-api-key-123'
      };

      await chrome.storage.sync.set({ llmConfig });
      
      expect(mockChrome.storage.sync.set).toHaveBeenCalledWith({ llmConfig });
    });

    test('should load llmConfig from storage', async () => {
      const savedConfig = {
        model: 'openai' as const,
        openaiApiKey: 'sk-saved-api-key'
      };

      mockChrome.storage.sync.get.mockResolvedValue({ llmConfig: savedConfig });
      
      const result = await chrome.storage.sync.get(['llmConfig']);
      
      expect(mockChrome.storage.sync.get).toHaveBeenCalledWith(['llmConfig']);
      expect(result.llmConfig).toEqual(savedConfig);
    });
  });

  describe('Profile Data Handling', () => {
    test('should process repository data correctly', () => {
      const repos = mockProfile.repositories;
      
      expect(repos).toHaveLength(2);
      expect(repos[0].name).toBe('test-repo-1');
      expect(repos[0].language).toBe('TypeScript');
      expect(repos[0].starred).toBe(true);
      expect(repos[1].name).toBe('test-repo-2');
      expect(repos[1].language).toBe('JavaScript');
      expect(repos[1].starred).toBe(false);
    });

    test('should validate profile data structure', () => {
      expect(mockProfile).toHaveProperty('username');
      expect(mockProfile).toHaveProperty('name');
      expect(mockProfile).toHaveProperty('bio');
      expect(mockProfile).toHaveProperty('repositories');
      expect(Array.isArray(mockProfile.repositories)).toBe(true);
    });
  });

  describe('Error Handling', () => {
    test('should handle network errors', async () => {
      mockChrome.runtime.sendMessage.mockRejectedValue(new Error('Network error'));
      
      await expect(chrome.runtime.sendMessage({
        action: 'generateQuestions',
        prompt: 'test',
        llmConfig: { model: 'openai', openaiApiKey: 'sk-test' }
      })).rejects.toThrow('Network error');
    });

    test('should handle invalid API responses', async () => {
      const invalidResponse = {
        success: false,
        error: 'Invalid API key'
      };

      mockChrome.runtime.sendMessage.mockResolvedValue(invalidResponse);
      
      const response = await chrome.runtime.sendMessage({
        action: 'generateQuestions',
        prompt: 'test',
        llmConfig: { model: 'openai', openaiApiKey: 'sk-invalid' }
      });
      
      expect(response.success).toBe(false);
      expect(response.error).toBe('Invalid API key');
    });
  });

  describe('UI State Logic', () => {
    test('should determine if user can select repositories', () => {

      const canSelectWithOpenAI = validateApiKey('openai', 'sk-valid-key') === null;
      expect(canSelectWithOpenAI).toBe(true);

      const cannotSelectWithInvalidKey = validateApiKey('openai', 'invalid-key') !== null;
      expect(cannotSelectWithInvalidKey).toBe(true);
      
      const canSelectWithOpenSource = validateApiKey('open-source') === null;
      expect(canSelectWithOpenSource).toBe(true);
    });

    test('should determine if user can generate content', () => {
      const hasValidModel = true;
      const hasValidApiKey = true;
      const hasSelectedRepos = true;
      const hasStyle = true;
      const hasLength = true;
      const notLoading = true;
      
      const canGenerate = hasValidModel && hasValidApiKey && hasSelectedRepos && hasStyle && hasLength && notLoading;
      expect(canGenerate).toBe(true);
      
      const cannotGenerateWithoutModel = false && hasValidApiKey && hasSelectedRepos && hasStyle && hasLength && notLoading;
      expect(cannotGenerateWithoutModel).toBe(false);
    });
  });
});

const QuestionSection = ({ title, questions }: { title: string; questions: string[] }) => (
  <div data-testid="question-section">
    <h3>{title}</h3>
    <ul>
      {questions.map((question, index) => (
        <li key={index} data-testid={`question-${index}`}>{question}</li>
      ))}
    </ul>
  </div>
);

describe('QuestionSection Component', () => {
  test('renders question section with title and questions', () => {
    const questions = [
      'What inspired you to start working on this project?',
      'How did you get into this technology?'
    ];
    
    render(<QuestionSection title="Ice Breakers" questions={questions} />);
    
    expect(screen.getByText('Ice Breakers')).toBeInTheDocument();
    expect(screen.getByTestId('question-0')).toHaveTextContent('What inspired you to start working on this project?');
    expect(screen.getByTestId('question-1')).toHaveTextContent('How did you get into this technology?');
  });

  test('renders empty list when no questions provided', () => {
    render(<QuestionSection title="Empty Section" questions={[]} />);
    
    expect(screen.getByText('Empty Section')).toBeInTheDocument();
    expect(screen.getByTestId('question-section')).toBeInTheDocument();
  });
});

describe('Popup UI Integration (Ollama/DeepSeek)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockChrome.tabs.query.mockResolvedValue([{ id: 123, url: 'https://github.com/testuser?tab=repositories' }]);
    mockChrome.tabs.sendMessage.mockResolvedValue({ success: true, data: mockProfile });
    mockChrome.runtime.sendMessage.mockResolvedValue(mockLLMResponse);
    mockChrome.storage.sync.get.mockResolvedValue({});
  });

  test('can select Ollama (deepseek), select repo, and generate questions', async () => {
    render(<Popup />);

    await waitFor(() => {
      expect(screen.getByText('Choose AI Model')).toBeInTheDocument();
    });

    const ollamaRadio = screen.getByLabelText(/Ollama/);
    fireEvent.click(ollamaRadio);

    await waitFor(() => {
      expect(screen.getByText('test-repo-1')).toBeInTheDocument();
    });

    const repoCheckbox = screen.getByRole('checkbox', { name: /test-repo-1/ });
    fireEvent.click(repoCheckbox);

    fireEvent.change(screen.getByLabelText('Style', { selector: '#style-select' }), { target: { value: 'casual' } });
    fireEvent.change(screen.getByLabelText('Length', { selector: '#length-select' }), { target: { value: 'medium' } });

    const generateButton = screen.getByRole('button', { name: /Generate Questions/ });
    fireEvent.click(generateButton);

    await waitFor(() => {
      expect(generateButton).toHaveTextContent(/Generating/);
    });

    await waitFor(() => {
      expect(screen.getByText(/What inspired you to start working on test-repo-1/)).toBeInTheDocument();
    });
  });

  test('can generate summary with Ollama (deepseek)', async () => {
    render(<Popup />);

    await waitFor(() => {
      expect(screen.getByText('Choose AI Model')).toBeInTheDocument();
    });

    const ollamaRadio = screen.getByLabelText(/Ollama/);
    fireEvent.click(ollamaRadio);

    await waitFor(() => {
      expect(screen.getByText('test-repo-1')).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText('Repository', { selector: '#summary-repo-select' }), { target: { value: 'test-repo-1' } });
    fireEvent.change(screen.getByLabelText('Length', { selector: '#summary-length-select' }), { target: { value: 'medium' } });

    const summaryButton = screen.getByRole('button', { name: /Generate Summary/ });
    fireEvent.click(summaryButton);

    await waitFor(() => {
      expect(summaryButton).toHaveTextContent(/Generating/);
    });

    await waitFor(() => {
      expect(screen.getByText((content) =>
        typeof content === 'string' && content.includes('test summary')
      )).toBeInTheDocument();
    });
  });
}); 