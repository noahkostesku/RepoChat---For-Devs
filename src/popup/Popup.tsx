import React, { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { SanitizedProfile } from '../common/sanitize';
import { EnhancedLLMResponseParser } from '../common/llmResponseParser';

interface Questions {
  iceBreakers: string[];
  projectDeepDives: string[];
  technicalInsights: string[];
  skillsPractice: string[];
}

interface PopupProps {}

// Add LLM model types
type LLMModel = 'open-source' | 'openai' | 'gemini';

// Add LLM configuration interface
interface LLMConfig {
  model: LLMModel;
  openaiApiKey?: string;
  geminiApiKey?: string;
}

const AnimatedDots: React.FC = () => {
  const [dots, setDots] = useState('');
  useEffect(() => {
    const interval = setInterval(() => {
      setDots((prev) => (prev.length < 3 ? prev + '.' : ''));
    }, 400);
    return () => clearInterval(interval);
  }, []);
  return <span>{dots}</span>;
};

// Removed: Using LLMResponseParser instead
/*
function extractFirstJsonObject(text: string): string | null {
  // First try to find JSON after any <think> tags
  const thinkMatch = text.match(/<think>[\s\S]*?<\/think>\s*(\{[\s\S]*\})/);
  if (thinkMatch && thinkMatch[1]) {
    return thinkMatch[1];
  }
  
  // Try to find JSON inside markdown code blocks
  const codeBlockMatch = text.match(/```(?:json)?\s*(\{[\s\S]*?\})\s*```/);
  if (codeBlockMatch && codeBlockMatch[1]) {
    return codeBlockMatch[1];
  }
  
  // Fallback to original method - find the first complete JSON object
  const match = text.match(/\{[\s\S]*\}/);
  if (!match) return null;
  
  const jsonStr = match[0];
  
  // Try to parse it to see if it's complete
  try {
    JSON.parse(jsonStr);
    return jsonStr; // If it parses successfully, it's complete
  } catch (e) {
    // If it doesn't parse, try to find a more complete JSON object
    // Look for the last complete object by finding balanced braces
    let braceCount = 0;
    let startIndex = -1;
    let endIndex = -1;
    
    for (let i = 0; i < text.length; i++) {
      if (text[i] === '{') {
        if (braceCount === 0) {
          startIndex = i;
        }
        braceCount++;
      } else if (text[i] === '}') {
        braceCount--;
        if (braceCount === 0 && startIndex !== -1) {
          endIndex = i;
          break;
        }
      }
    }
    
    if (startIndex !== -1 && endIndex !== -1) {
      const potentialJson = text.substring(startIndex, endIndex + 1);
      try {
        JSON.parse(potentialJson);
        return potentialJson;
      } catch (e2) {
        // If still can't parse, return the original match but log the issue
        console.warn('Could not find complete JSON object, returning partial match');
        return jsonStr;
      }
    }
    
    return jsonStr; // Return the original match as fallback
  }
}
*/

function isRepoRecent(repo: any) {
  if (!repo.lastUpdated) return false;
  const lastUpdated = new Date(repo.lastUpdated);
  const fiveYearsAgo = new Date();
  fiveYearsAgo.setFullYear(fiveYearsAgo.getFullYear() - 5);
  return lastUpdated > fiveYearsAgo;
}

function hasContent(repo: any) {
  return (
    (repo.description && repo.description.trim().length > 0) ||
    (repo.language && repo.language.trim().length > 0)
    // Optionally: check for README if detailed data is available
  );
}

function isRepoSelectable(repo: any) {
  return isRepoRecent(repo) && hasContent(repo);
}

const Popup: React.FC<PopupProps> = () => {
  const [profile, setProfile] = useState<SanitizedProfile | null>(null);
  const [questions, setQuestions] = useState<Array<{ repo: any; questions: Questions | null }>>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [style, setStyle] = useState<'' | 'casual' | 'formal'>('');
  const [length, setLength] = useState<'' | 'short' | 'medium' | 'long'>('');
  const [regenerating, setRegenerating] = useState<{ [key: string]: boolean }>({});
  const [settingsChosen, setSettingsChosen] = useState(false);
  const [repoSourceUsed, setRepoSourceUsed] = useState<'starred' | 'mywork' | null>(null);
  const [isAnyOperationInProgress, setIsAnyOperationInProgress] = useState(false);
  const [selectedRepos, setSelectedRepos] = useState<any[]>([]);

  // Add LLM configuration state
  const [llmConfig, setLlmConfig] = useState<LLMConfig>({
    model: 'open-source'
  });
  const [apiKeyError, setApiKeyError] = useState<string | null>(null);

  // Load saved LLM configuration on component mount
  useEffect(() => {
    chrome.storage.sync.get(['llmConfig'], (result) => {
      console.log('Loaded llmConfig from storage:', result.llmConfig);
      if (result.llmConfig) {
        setLlmConfig(result.llmConfig);
      }
    });
  }, []);

  // Save LLM configuration when it changes
  useEffect(() => {
    console.log('Saving llmConfig to storage:', llmConfig);
    chrome.storage.sync.set({ llmConfig });
  }, [llmConfig]);

  // Add canGenerate definition after state declarations and before usage
  const canGenerate = style && length && profile && !isAnyOperationInProgress && llmConfig.model;

  // Validate API keys based on selected model
  const validateApiKey = (model: LLMModel, apiKey?: string): string | null => {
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

  // Update API key validation when model or keys change
  useEffect(() => {
    const error = validateApiKey(llmConfig.model, 
      llmConfig.model === 'openai' ? llmConfig.openaiApiKey : 
      llmConfig.model === 'gemini' ? llmConfig.geminiApiKey : undefined
    );
    setApiKeyError(error);
  }, [llmConfig]);

  const scrapeProfile = async () => {
    try {
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
      if (!tab.url?.includes('github.com') || !tab.url?.includes('tab=repositories')) {
        setError('Please navigate to the Repositories tab of a GitHub profile to use this extension.');
        return;
      }
      const response = await chrome.tabs.sendMessage(tab.id!, { action: 'scrapeProfile' });
      if (response.success) {
        setProfile(response.data);
        setError(null);
        console.log('Profile data:', response.data);
      } else {
        setError(response.error || 'Failed to scrape profile data');
      }
    } catch (error) {
      setError('Failed to access GitHub profile. Please refresh the page and try again.');
    }
  };

  useEffect(() => {
    scrapeProfile();
  }, []);

  useEffect(() => {
    const hasAnyRegeneration = Object.values(regenerating).some(Boolean);
    setIsAnyOperationInProgress(loading || hasAnyRegeneration);
  }, [loading, regenerating]);

  useEffect(() => {
    // Do not preselect any repositories by default
    setSelectedRepos([]);
  }, [profile]);

  const generateQuestions = async (_profileData: SanitizedProfile, customStyle?: string, _customLength?: string) => {
    if (isAnyOperationInProgress) return;
    setLoading(true);
    setError(null);
    try {
      let repoDataToUse = selectedRepos;
      if (!repoDataToUse || repoDataToUse.length === 0) {
        setError('Please select at least one repository.');
        setLoading(false);
        return;
      }
      if (!llmConfig.model) {
        setError('Please select an AI model before generating questions.');
        setLoading(false);
        return;
      }
      console.log('Generating questions with llmConfig:', llmConfig);
      // For each repo, retrieve relevant chunks and call LLM in parallel
      const results = await Promise.all(repoDataToUse.map(async (repo) => {
        // TODO: Replace this with actual vector search retrieval if available
        // For now, just use the repo description as context
        // const context = repo.description || '';
        const prompt = `Generate coffee chat questions for this GitHub repo using its content:\n\n${repo.name}${repo.language ? ` (${repo.language})` : ''}${repo.description ? `: ${repo.description}` : ''}${repo.starred ? ' ⭐' : ''}\n\nGenerate exactly 3 questions for each category:\n- iceBreakers: casual conversation starters\n- projectDeepDives: technical project discussions\n- technicalInsights: technology and architecture questions\n- skillsPractice: learning and skill development questions\n\nStyle: ${customStyle || style}.\n\nIMPORTANT: Return ONLY a complete, valid JSON object with these exact keys: iceBreakers, projectDeepDives, technicalInsights, skillsPractice. Each value should be an array of 3 strings (the questions). Do NOT include repositorySummaries. Do NOT wrap questions in objects with \"question\" properties. Use double quotes for all keys and string values. Do not include any explanation, commentary, or markdown formatting. Start with { and end with }.`;
        const response = await chrome.runtime.sendMessage({
          action: 'generateQuestions',
          prompt,
          temperature: 0.2,
          llmConfig
        });
        let questions = null;
        if (response.success) {
          // Use the unified parser to handle different LLM providers
          const provider = llmConfig.model === 'open-source' ? 'ollama' : 
                          llmConfig.model === 'openai' ? 'openai' : 'gemini';
          
          const parsedResult = EnhancedLLMResponseParser.parseResponse(response.data.response, provider);
          
          if (parsedResult.success && parsedResult.data) {
            questions = parsedResult.data;
            console.log('Successfully parsed questions:', questions);
          } else {
            console.error('Failed to parse LLM response:', parsedResult.error);
            console.error('Raw response:', parsedResult.rawResponse);
          }
        } else {
          console.error('LLM request failed:', response.error);
        }
        return { repo, questions };
      }));
      // Display as vertical list
      setQuestions(results);
    } catch (error) {
      setError('Failed to generate questions. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSettingsSubmit = () => {
    console.log('handleSettingsSubmit called. canGenerate:', canGenerate, 'llmConfig:', llmConfig, 'apiKeyError:', apiKeyError);
    if (canGenerate && profile) {
      setSettingsChosen(true);
      generateQuestions(profile);
    }
  };

  const handleStyleChange = (newStyle: '' | 'casual' | 'formal') => {
    if (isAnyOperationInProgress) return; // Prevent changes during operations
    setStyle(newStyle);
    setSettingsChosen(false);
    setQuestions([]);
  };

  const handleLengthChange = (newLength: '' | 'short' | 'medium' | 'long') => {
    if (isAnyOperationInProgress) return; // Prevent changes during operations
    setLength(newLength);
    setSettingsChosen(false);
    setQuestions([]);
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch (error) {
      console.error('Failed to copy to clipboard:', error);
    }
  };

  const copyAllQuestions = async () => {
    if (!questions || isAnyOperationInProgress) return;
    const allQuestions = [
      'ICE BREAKERS',
      ...questions.map(result => result.questions?.iceBreakers || []),
      '',
      'PROJECT DEEP-DIVES',
      ...questions.map(result => result.questions?.projectDeepDives || []),
      '',
      'TECHNICAL INSIGHTS',
      ...questions.map(result => result.questions?.technicalInsights || []),
      '',
      'SKILLS PRACTICE',
      ...questions.map(result => result.questions?.skillsPractice || [])
    ].join('\n');
    await copyToClipboard(allQuestions);
  };

  const regenerateGroup = async (category: keyof Questions) => {
    if (!profile || isAnyOperationInProgress || regenerating[category]) return;
    setRegenerating((prev) => ({ ...prev, [category]: true }));
    setError(null); // Clear any previous errors
    try {
      let repoDataToUse = null;
      let detailedRepos = null;
      if (profile.repositories && profile.repositories.length > 0) {
        repoDataToUse = profile.repositories.slice(0, 3);
        setRepoSourceUsed('mywork');
        try {
          const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
          const detailedResponse = await chrome.tabs.sendMessage(tab.id!, {
            action: 'scrapeDetailedRepositories',
            username: profile.username,
            repos: repoDataToUse
          });
          if (detailedResponse.success) {
            detailedRepos = detailedResponse.data;
          }
        } catch (error) {
          console.warn('Failed to get detailed repository info, proceeding with basic data:', error);
        }
      } else {
        setError('No repositories found on this profile.');
        setRegenerating((prev) => ({ ...prev, [category]: false }));
        setRepoSourceUsed(null);
        return;
      }
      const promptRepos = repoSourceUsed === 'starred' ? repoDataToUse : detailedRepos || repoDataToUse;
      const response = await chrome.runtime.sendMessage({
        action: 'regenerateQuestion',
        prompt: `Generate exactly 3 coffee chat questions for the ${category} category based on these GitHub repositories:\n\n${promptRepos.map((repo: any) => 
          `${repo.name}${repo.language ? ` (${repo.language})` : ''}${repo.description ? `: ${repo.description}` : ''}${repo.starred ? ' ⭐' : ''}`
        ).join('\n')}\n\nCategory: ${category}\n- iceBreakers: casual conversation starters\n- projectDeepDives: technical project discussions\n- technicalInsights: technology and architecture questions\n- skillsPractice: learning and skill development questions\n\nStyle: ${style}.\n\nIMPORTANT: Return ONLY a complete, valid JSON object with this exact key: ${category}. The value should be an array of 3 strings (the questions). Do NOT wrap questions in objects with "question" properties. Use double quotes for all keys and string values. Do not include any explanation, commentary, or markdown formatting. Start with { and end with }.`,
        temperature: 0.2,
        llmConfig: llmConfig
      });
      if (response.success) {
        try {
          // Use the unified parser to handle different LLM providers
          const provider = llmConfig.model === 'open-source' ? 'ollama' : 
                          llmConfig.model === 'openai' ? 'openai' : 'gemini';
          
          const parsedResult = EnhancedLLMResponseParser.parseResponse(response.data.response, provider);
          
          if (!parsedResult.success || !parsedResult.data) {
            throw new Error(parsedResult.error || 'Failed to parse LLM response');
          }
          
          const questionsData = parsedResult.data;
          const categoryQuestions = questionsData[category];
          
          if (!categoryQuestions || !Array.isArray(categoryQuestions)) {
            throw new Error(`Missing or invalid ${category} array in response`);
          }
          
          const transformedQuestions = categoryQuestions
            .filter(q => q && q.trim().length > 0)
            .slice(0, 3); // Ensure max 3 questions
          
          // Ensure we have exactly 3 questions, pad with defaults if needed
          while (transformedQuestions.length < 3) {
            transformedQuestions.push(`[Question ${transformedQuestions.length + 1} could not be generated. Please try again.]`);
          }
          
                      setQuestions((prev) => {
              if (!prev || prev.length === 0) return prev;
              const updated = [...prev];
              const existingQuestions = prev[0].questions || {
                iceBreakers: [],
                projectDeepDives: [],
                technicalInsights: [],
                skillsPractice: []
              };
              const newQuestions = {
                ...existingQuestions,
                [category]: transformedQuestions.slice(0, 3)
              };
              updated[0] = { repo: prev[0].repo, questions: newQuestions };
              return updated;
            });
        } catch (e) {
          console.error('Error parsing regenerated questions:', e);
          setError(`Failed to parse regenerated ${category} questions. The response may be malformed. Please try again.`);
          // Don't update the questions state, keep the existing ones
        }
      } else {
        setError(response.error || 'Failed to regenerate questions. Please try again.');
      }
    } catch (error) {
      console.error('Error during question regeneration:', error);
      setError('Failed to regenerate questions. Please try again.');
    } finally {
      setRegenerating((prev) => ({ ...prev, [category]: false }));
    }
  };

  const maxSelectable = Math.min(getAllAvailableRepos().length, 1);
  const hasRepos = getAllAvailableRepos().length > 0;

  function getAllAvailableRepos(): any[] {
    if (!profile || !profile.repositories) return [];
    return profile.repositories.slice(0, 10);
  }

  function getSortedRepos(): any[] {
    const repos = getAllAvailableRepos();
    return repos
      .slice()
      .sort((a: any, b: any) => {
        // Starred first
        if (a.starred && !b.starred) return -1;
        if (!a.starred && b.starred) return 1;
        // Then by recency
        const dateA = a.lastUpdated ? new Date(a.lastUpdated).getTime() : 0;
        const dateB = b.lastUpdated ? new Date(b.lastUpdated).getTime() : 0;
        return dateB - dateA;
      });
  }

  // 1. Add a block at the top for AI model selection and API key
  <div className="mb-6 p-4 bg-white border border-gray-200 rounded-lg shadow-sm flex flex-col gap-2">
    <label className="block text-xs font-medium text-gray-700 mb-1">AI Model</label>
    <select
      value={llmConfig.model}
      onChange={e => {
        const newModel = e.target.value as LLMModel;
        setLlmConfig(prev => ({ ...prev, model: newModel }));
        setSettingsChosen(false);
        setQuestions([]);
      }}
      disabled={isAnyOperationInProgress}
      className="w-full px-3 py-2 border border-gray-300 rounded-md text-[13px] bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed"
    >
      <option value="" disabled hidden>Select an AI model...</option>
      <option value="open-source">Ollama/DeepSeek (Local)</option>
      <option value="openai">OpenAI GPT-3.5</option>
      <option value="gemini">Google Gemini</option>
    </select>
    <div className="text-xs text-gray-500 mt-1">
      {llmConfig.model === 'open-source' && 'Using local Ollama model (deepseek-r1:7b) - Free'}
      {llmConfig.model === 'openai' && 'Using OpenAI GPT-3.5 Turbo - Paid API'}
      {llmConfig.model === 'gemini' && 'Using Google Gemini Pro - Paid API'}
    </div>
    {llmConfig.model === 'openai' && (
      <div className="mt-2">
        <label className="block text-xs font-medium text-gray-700 mb-1">OpenAI API Key</label>
        <input
          type="password"
          value={llmConfig.openaiApiKey || ''}
          onChange={e => {
            setLlmConfig(prev => ({ ...prev, openaiApiKey: e.target.value }));
            setSettingsChosen(false);
            setQuestions([]);
          }}
          placeholder="sk-..."
          disabled={isAnyOperationInProgress}
          className="w-full px-3 py-2 border border-gray-300 rounded-md text-[13px] bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed"
        />
        {apiKeyError && (
          <div className="text-xs text-red-600 mt-1">{apiKeyError}</div>
        )}
        <div className="text-xs text-gray-500 mt-1">
          Get your API key from <a href="https://platform.openai.com/api-keys" target="_blank" className="text-blue-600 hover:underline">OpenAI Platform</a>
        </div>
      </div>
    )}
    {llmConfig.model === 'gemini' && (
      <div className="mt-2">
        <label className="block text-xs font-medium text-gray-700 mb-1">Gemini API Key</label>
        <input
          type="password"
          value={llmConfig.geminiApiKey || ''}
          onChange={e => {
            setLlmConfig(prev => ({ ...prev, geminiApiKey: e.target.value }));
            setSettingsChosen(false);
            setQuestions([]);
          }}
          placeholder="AIza..."
          disabled={isAnyOperationInProgress}
          className="w-full px-3 py-2 border border-gray-300 rounded-md text-[13px] bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed"
        />
        {apiKeyError && (
          <div className="text-xs text-red-600 mt-1">{apiKeyError}</div>
        )}
        <div className="text-xs text-gray-500 mt-1">
          Get your API key from <a href="https://makersuite.google.com/app/apikey" target="_blank" className="text-blue-600 hover:underline">Google AI Studio</a>
        </div>
      </div>
    )}
    {(!llmConfig.model || (llmConfig.model === 'openai' || llmConfig.model === 'gemini') && apiKeyError) && (
      <div className="text-xs text-yellow-700 bg-yellow-50 border border-yellow-200 rounded p-2 mt-2">
        Please select an AI model{(llmConfig.model === 'openai' || llmConfig.model === 'gemini') ? ' and enter a valid API key' : ''} to continue.
      </div>
    )}
  </div>

  // Check if user can select repositories (requires valid LLM model and API key if needed)
  const canSelectRepos = llmConfig.model && !apiKeyError;

  if (error) {
    const isOllamaError = error.includes('Ollama') || error.includes('not running');
    const isOpenAIError = error.includes('OpenAI') || error.includes('Invalid OpenAI API key');
    const isGeminiError = error.includes('Gemini') || error.includes('Invalid Gemini API key');
    
    return (
      <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
        <div className="flex items-center">
          <svg className="w-5 h-5 text-red-400 mr-2" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
          </svg>
          <div className="text-red-800 text-sm">
            <div>{error}</div>
            {isOllamaError && (
              <div className="mt-2 text-xs">
                <b>To fix this:</b>
                <ol className="list-decimal ml-4 mt-1">
                  <li>Install Ollama from <a href="https://ollama.ai/download" target="_blank" className="text-blue-600 hover:underline">ollama.ai</a></li>
                  <li>Run <code className="bg-gray-100 px-1 rounded">ollama pull deepseek-r1:7b</code> in your terminal</li>
                  <li>Start Ollama with <code className="bg-gray-100 px-1 rounded">ollama serve</code></li>
                  <li>Refresh this extension</li>
                </ol>
              </div>
            )}
            {isOpenAIError && (
              <div className="mt-2 text-xs">
                <b>To fix this:</b>
                <ol className="list-decimal ml-4 mt-1">
                  <li>Get your API key from <a href="https://platform.openai.com/api-keys" target="_blank" className="text-blue-600 hover:underline">OpenAI Platform</a></li>
                  <li>Make sure your API key starts with "sk-"</li>
                  <li>Check that you have sufficient credits in your OpenAI account</li>
                </ol>
              </div>
            )}
            {isGeminiError && (
              <div className="mt-2 text-xs">
                <b>To fix this:</b>
                <ol className="list-decimal ml-4 mt-1">
                  <li>Get your API key from <a href="https://makersuite.google.com/app/apikey" target="_blank" className="text-blue-600 hover:underline">Google AI Studio</a></li>
                  <li>Make sure your API key starts with "AIza"</li>
                  <li>Check that you have sufficient quota in your Google Cloud project</li>
                </ol>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full bg-white">
      {/* Header */}
      <div className="bg-primary-600 p-6 text-center">
        <h1 className="text-2xl font-bold text-white tracking-tight flex items-center justify-center gap-2">
          Repo Chat
        </h1>
        <p className="text-xs text-blue-100 mt-1">Select 1 repository (sorted by most recently updated) and click Generate Questions.</p>
      </div>

      {/* Disclaimer */}
      <div className="bg-blue-100 border-l-4 border-blue-500 p-4 mb-4 flex items-start max-w-2xl mx-auto">
        <span className="mr-2 mt-1 text-blue-500">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M12 20a8 8 0 100-16 8 8 0 000 16z" /></svg>
        </span>
        <div className="text-xs text-blue-900">
          <b>Repo Chat</b> helps you generate tailored coffee chat questions and clear summaries for any GitHub profile.<br/>
          <ul className="list-disc ml-4 mt-1">
            <li>Use <b>Questions</b> to get ice breakers, deep-dives, technical insights, and skills practice prompts based on the profile's real repositories and activity.</li>
            <li>Use <b>Repository Summaries</b> to get explanations of each repository's purpose, key features, and technical details.</li>
          </ul>
          Edit or personalize the results to best fit your conversation!
        </div>
      </div>

      {/* AI Model Selection and API Keys */}
      <div className="bg-gray-50 border-b border-gray-200 p-4">
        <div className="max-w-xl mx-auto">
          <h2 className="text-sm font-semibold text-gray-800 mb-3">Choose AI Model</h2>
          
          {/* Model Selection */}
          <div className="mb-4">
            <label className="block text-xs font-medium text-gray-700 mb-2">AI Model</label>
            <div className="grid grid-cols-3 gap-2">
              <label className="flex items-center p-3 border border-gray-300 rounded-lg cursor-pointer hover:bg-blue-50 transition-colors">
                <input
                  type="radio"
                  name="llmModel"
                  value="open-source"
                  checked={llmConfig.model === 'open-source'}
                  onChange={(e) => {
                    console.log('Selected model:', e.target.value);
                    setLlmConfig({ ...llmConfig, model: e.target.value as LLMModel });
                  }}
                  className="mr-2"
                />
                <div>
                  <div className="text-sm font-medium text-gray-900">Ollama</div>
                  <div className="text-xs text-gray-500">Local (Free)</div>
                </div>
              </label>
              
              <label className="flex items-center p-3 border border-gray-300 rounded-lg cursor-pointer hover:bg-blue-50 transition-colors">
                <input
                  type="radio"
                  name="llmModel"
                  value="openai"
                  checked={llmConfig.model === 'openai'}
                  onChange={(e) => {
                    console.log('Selected model:', e.target.value);
                    setLlmConfig({ ...llmConfig, model: e.target.value as LLMModel });
                  }}
                  className="mr-2"
                />
                <div>
                  <div className="text-sm font-medium text-gray-900">OpenAI</div>
                  <div className="text-xs text-gray-500">GPT-4</div>
                </div>
              </label>
              
              <label className="flex items-center p-3 border border-gray-300 rounded-lg cursor-pointer hover:bg-blue-50 transition-colors">
                <input
                  type="radio"
                  name="llmModel"
                  value="gemini"
                  checked={llmConfig.model === 'gemini'}
                  onChange={(e) => {
                    console.log('Selected model:', e.target.value);
                    setLlmConfig({ ...llmConfig, model: e.target.value as LLMModel });
                  }}
                  className="mr-2"
                />
                <div>
                  <div className="text-sm font-medium text-gray-900">Gemini</div>
                  <div className="text-xs text-gray-500">Gemini Pro</div>
                </div>
              </label>
            </div>
          </div>

          {/* API Key Inputs */}
          {llmConfig.model === 'openai' && (
            <div className="mb-4">
              <label className="block text-xs font-medium text-gray-700 mb-1">OpenAI API Key</label>
              <input
                type="password"
                value={llmConfig.openaiApiKey || ''}
                onChange={e => setLlmConfig({ ...llmConfig, openaiApiKey: e.target.value })}
                placeholder="sk-..."
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
              {apiKeyError && llmConfig.model === 'openai' && (
                <div className="text-xs text-red-600 mt-1">{apiKeyError}</div>
              )}
            </div>
          )}

          {llmConfig.model === 'gemini' && (
            <div className="mb-4">
              <label className="block text-xs font-medium text-gray-700 mb-1">Gemini API Key</label>
              <input
                type="password"
                value={llmConfig.geminiApiKey || ''}
                onChange={e => setLlmConfig({ ...llmConfig, geminiApiKey: e.target.value })}
                placeholder="AIza..."
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
              {apiKeyError && llmConfig.model === 'gemini' && (
                <div className="text-xs text-red-600 mt-1">{apiKeyError}</div>
              )}
            </div>
          )}

          {/* Model-specific instructions */}
          {llmConfig.model === 'open-source' && (
            <div className="text-xs text-blue-700 bg-blue-50 p-3 rounded border border-blue-200">
              <strong>Ollama Setup:</strong> Make sure Ollama is running with <code className="bg-blue-100 px-1 rounded">ollama serve</code> and you have the deepseek-r1:7b model installed.
            </div>
          )}
          
          {/* Debug: Show current model selection */}
          <div className="text-xs text-gray-600 bg-gray-50 p-2 rounded border border-gray-200">
            <strong>Current Model:</strong> {llmConfig.model} {llmConfig.model === 'openai' && llmConfig.openaiApiKey ? '(API Key: ✓)' : llmConfig.model === 'openai' ? '(API Key: ✗)' : ''} {llmConfig.model === 'gemini' && llmConfig.geminiApiKey ? '(API Key: ✓)' : llmConfig.model === 'gemini' ? '(API Key: ✗)' : ''}
          </div>
        </div>
      </div>

      {/* Main content wrapper for better centering and spacing */}
      <div className="px-6 pb-8 pt-4 max-w-xl mx-auto">
        {/* Questions Section */}
        <div className="mb-8">
          <h2 className="text-base font-semibold text-gray-800 mb-2">Generate Questions</h2>
          <div className="bg-blue-50 border-l-4 border-blue-400 p-3 mb-4 rounded">
            <span className="text-xs text-blue-900">Select 1 repository to generate questions about.</span>
          </div>
          {/* Repository Selection */}
          <div className="mb-4">
            <label className="block text-xs font-medium text-gray-700 mb-1">Repositories</label>
            {!canSelectRepos && (
              <div className="text-xs text-blue-700 bg-blue-50 p-3 rounded border border-blue-200 mb-3">
                Please select an AI model above before choosing repositories.
              </div>
            )}
            <div className={`max-h-40 overflow-y-auto border rounded bg-white ${!canSelectRepos ? 'opacity-50' : ''}`}>
              {!hasRepos ? (
                <div className="text-xs text-gray-500 p-2 text-center">No repositories found. Make sure you're on a GitHub profile page with public repositories.</div>
              ) : (
                getSortedRepos().map((repo: any) => {
                  const selectable = isRepoSelectable(repo);
                  return (
                    <label key={repo.name} className={`flex flex-col px-2 py-1 border-b last:border-b-0 ${canSelectRepos ? 'cursor-pointer hover:bg-blue-50' : 'cursor-not-allowed'}`}>
                      <div className="flex items-center min-w-0">
                        <input
                          type="checkbox"
                          checked={!!selectedRepos.find(r => r.name === repo.name)}
                          onChange={e => {
                            if (e.target.checked) {
                              if (selectedRepos.length < maxSelectable) {
                                setSelectedRepos([...selectedRepos, repo]);
                              }
                            } else {
                              setSelectedRepos(selectedRepos.filter(r => r.name !== repo.name));
                            }
                          }}
                          disabled={!canSelectRepos || !selectable || (selectedRepos.length >= maxSelectable && !selectedRepos.find(r => r.name === repo.name))}
                          className="mr-2 flex-shrink-0"
                        />
                        {repo.starred && <span aria-label="Starred repository" title="Starred" className="text-yellow-500 mr-1 flex-shrink-0 font-bold">⭐</span>}
                        <span className={`text-sm text-gray-800 truncate max-w-[140px] ${repo.starred ? 'font-semibold text-yellow-700' : ''} ${!selectable ? 'opacity-50' : ''}`} title={repo.name}>{repo.name}</span>
                        {repo.language && <span className="ml-2 text-xs text-gray-500 truncate max-w-[60px]" title={repo.language}>({repo.language})</span>}
                      </div>
                      {repo.lastUpdated && (
                        <span className="ml-6 text-xs text-gray-400 mt-0.5 truncate" title={formatTimeAgo(repo.lastUpdated)}>
                          Updated {formatTimeAgo(repo.lastUpdated)}
                        </span>
                      )}
                      {!selectable && (
                        <span className="text-xs text-red-400 ml-6" title="This repository is too old (over 5 years) or missing description/language and cannot be selected.">
                          (not selectable: too old or missing info)
                        </span>
                      )}
                    </label>
                  );
                })
              )}
            </div>
            {/* Only show selection count if there are repos */}
            {hasRepos && (
              <div className="text-xs text-gray-500 mt-1">{selectedRepos.length} of {maxSelectable} selected</div>
            )}
            {/* Only show error if there are repos */}
            {hasRepos && selectedRepos.length === 0 && settingsChosen && (
              <div className="text-xs text-red-600 mt-2">Please select at least one repository.</div>
            )}
          </div>

          <div className="flex gap-4 justify-center">
            <div className="flex-1 max-w-xs">
              <label htmlFor="style-select" className="block text-xs font-medium text-gray-700 mb-1">Style</label>
              <select
                id="style-select"
                value={style}
                onChange={e => handleStyleChange(e.target.value as '' | 'casual' | 'formal')}
                disabled={isAnyOperationInProgress}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-[10px] bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <option value="" disabled hidden>Select style</option>
                <option value="casual">Casual</option>
                <option value="formal">Formal</option>
              </select>
            </div>
            <div className="flex-1 max-w-xs">
              <label htmlFor="length-select" className="block text-xs font-medium text-gray-700 mb-1">Length</label>
              <select
                id="length-select"
                value={length}
                onChange={e => handleLengthChange(e.target.value as '' | 'short' | 'medium' | 'long')}
                disabled={isAnyOperationInProgress}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-[10px] bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <option value="" disabled hidden>Select length</option>
                <option value="short">Short</option>
                <option value="medium">Medium</option>
                <option value="long">Long</option>
              </select>
            </div>
          </div>
          {!settingsChosen && (
            <div className="flex justify-center mt-4">
              <button
                onClick={handleSettingsSubmit}
                disabled={!canGenerate || selectedRepos.length === 0 || !hasRepos}
                className="px-6 py-2 bg-primary-600 text-white text-sm rounded-md hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Generate Questions
              </button>
            </div>
          )}
        </div>

        {/* Questions Content */}
        {!hasRepos ? (
          <div className="p-8 text-center text-gray-500">
            <p>No repositories found. Make sure you're on a GitHub profile page with public repositories.</p>
          </div>
        ) : loading ? (
          <div className="p-8 text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
            <p className="text-gray-600 mt-2">Generating questions...</p>
            <p className="text-xs text-gray-500 mt-1">This may take 30-60 seconds</p>
          </div>
        ) : (settingsChosen && questions.length > 0) ? (
          <div className="space-y-6">
            {/* Copy All & Regenerate All Buttons */}
            <div className="flex justify-end gap-2 mb-2">
              <button
                onClick={copyAllQuestions}
                disabled={isAnyOperationInProgress}
                className="px-4 py-2 bg-primary-600 text-white text-sm rounded-md hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Copy All Questions
              </button>
            </div>
            {/* Render each section */}
            {questions.map((result, index) => (
              <div key={index} className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="text-lg font-semibold text-gray-900">{result.repo.name}</h4>
                  <button
                    onClick={() => copyToClipboard(result.repo.description || '')}
                    disabled={isAnyOperationInProgress}
                    className="px-3 py-1 text-xs bg-gray-200 text-gray-600 rounded hover:bg-gray-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Copy Description
                  </button>
                </div>
                <QuestionSection
                  title="Ice Breakers"
                  questions={result.questions?.iceBreakers || []}
                  icon={<img src="/icons/IceBreaker.png" alt="Ice Breakers" className="w-7 h-7 object-contain rounded" />}
                  category="iceBreakers"
                  onRegenerateGroup={regenerateGroup}
                  regenerating={regenerating}
                  copyToClipboard={copyToClipboard}
                  isAnyOperationInProgress={isAnyOperationInProgress}
                />
                <QuestionSection
                  title="Project Deep-Dives"
                  questions={result.questions?.projectDeepDives || []}
                  icon={<img src="/icons/DeepDive.png" alt="Project Deep-Dives" className="w-7 h-7 object-contain rounded" />}
                  category="projectDeepDives"
                  onRegenerateGroup={regenerateGroup}
                  regenerating={regenerating}
                  copyToClipboard={copyToClipboard}
                  isAnyOperationInProgress={isAnyOperationInProgress}
                />
                <QuestionSection
                  title="Technical Insights"
                  questions={result.questions?.technicalInsights || []}
                  icon={<img src="/icons/DeepDive.png" alt="Technical Insights" className="w-7 h-7 object-contain rounded" />}
                  category="technicalInsights"
                  onRegenerateGroup={regenerateGroup}
                  regenerating={regenerating}
                  copyToClipboard={copyToClipboard}
                  isAnyOperationInProgress={isAnyOperationInProgress}
                />
                <QuestionSection
                  title="Skills Practice"
                  questions={result.questions?.skillsPractice || []}
                  icon={<img src="/icons/SkillsPractice.png" alt="Skills Practice" className="w-7 h-7 object-contain rounded" />}
                  category="skillsPractice"
                  onRegenerateGroup={regenerateGroup}
                  regenerating={regenerating}
                  copyToClipboard={copyToClipboard}
                  isAnyOperationInProgress={isAnyOperationInProgress}
                />
              </div>
            ))}
          </div>
        ) : (
          <div className="p-8 text-center text-gray-500">
            <p>Select style and length, then click Generate Questions to get started.</p>
          </div>
        )}

        {/* Repository Summaries Section */}
        <RepositorySummarySection profile={profile} isAnyOperationInProgress={isAnyOperationInProgress} llmConfig={llmConfig} selectedRepos={selectedRepos} />
      </div>
    </div>
  );
};

interface QuestionSectionProps {
  title: string;
  questions: string[];
  icon: React.ReactNode;
  category: keyof Questions;
  onRegenerateGroup: (category: keyof Questions) => void;
  regenerating: { [key: string]: boolean };
  copyToClipboard: (text: string) => void;
  isAnyOperationInProgress: boolean;
}

const QuestionSection: React.FC<QuestionSectionProps> = ({ 
  title, 
  questions, 
  icon, 
  category, 
  onRegenerateGroup, 
  regenerating, 
  copyToClipboard, 
  isAnyOperationInProgress 
}) => {
  const isLoadingGroup = !!regenerating[category];
  return (
    <div className="bg-gray-50 rounded-lg p-4">
      <div className="flex items-center mb-3 justify-between">
        <div className="flex items-center">
          <span className="text-lg mr-2">{icon}</span>
          <h3 className="font-semibold text-gray-900">{title}</h3>
        </div>
        <button
          onClick={() => onRegenerateGroup(category)}
          className="px-2 py-1 text-xs bg-primary-100 text-primary-700 rounded hover:bg-primary-200 transition-colors flex items-center gap-1 disabled:opacity-50 disabled:cursor-not-allowed"
          title={`Regenerate all ${title}`}
          disabled={isAnyOperationInProgress}
        >
          {isLoadingGroup ? (
            <>
              <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" stroke="#3b82f6" strokeWidth="4" fill="none" /></svg>
              <span className="ml-1">Regenerating Questions<AnimatedDots /></span>
            </>
          ) : (
            <>
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12a7.5 7.5 0 1115 0 7.5 7.5 0 01-15 0zm7.5-4.5v4.25l2.5 1.5" /></svg>
              <span className="ml-1">Regenerate Questions</span>
            </>
          )}
        </button>
      </div>
      <div className="space-y-2">
        {questions && Array.isArray(questions) && questions.length > 0 ? (
          questions.map((question, index) => (
            <div key={index} className="flex items-start gap-2">
              <div className="flex-1 bg-white p-3 rounded border text-sm text-gray-700">
                {question || `[Question ${index + 1} could not be generated]`}
              </div>
              <button
                onClick={() => copyToClipboard(question || '')}
                disabled={isAnyOperationInProgress}
                className="px-2 py-1 text-xs bg-gray-200 text-gray-600 rounded hover:bg-gray-300 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                title="Copy this question"
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-4 h-4"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-3-3v6m-7.5 3A2.25 2.25 0 004.5 21h15a2.25 2.25 0 002.25-2.25v-11.5A2.25 2.25 0 0019.5 5.25h-3.379a.75.75 0 01-.53-.22l-1.342-1.342a.75.75 0 00-1.06 0L9.847 5.03a.75.75 0 01-.53.22H5.25A2.25 2.25 0 003 7.25v11.5z" /></svg>
              </button>
            </div>
          ))
        ) : (
          <div className="bg-yellow-50 p-3 rounded border text-sm text-yellow-700">
            <div className="font-semibold text-yellow-700 mb-1">No Questions Available</div>
            <div className="text-yellow-600">Questions could not be generated for this category. Please try regenerating.</div>
          </div>
        )}
      </div>
    </div>
  );
};

interface RepositorySummarySectionProps {
  profile: SanitizedProfile | null;
  isAnyOperationInProgress: boolean;
  llmConfig: LLMConfig;
  selectedRepos: any[];
}

const RepositorySummarySection: React.FC<RepositorySummarySectionProps> = ({ profile, isAnyOperationInProgress, llmConfig, selectedRepos }) => {
  const [summaryLength, setSummaryLength] = useState<'' | 'short' | 'medium' | 'long'>('');
  const [summary, setSummary] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [generated, setGenerated] = useState(false);

  // Use the first selected repository for summary
  const selectedRepo = selectedRepos && selectedRepos.length > 0 ? selectedRepos[0] : null;
  const detailedRepo = null; // If you have logic to fetch detailed repo info, add it here

  // 3. Define cacheKey
  const cacheKey = selectedRepo && summaryLength ? `summary_${selectedRepo.name}_${summaryLength}` : '';

  // Reset summary when repository selection or length changes
  useEffect(() => {
    setSummary('');
    setGenerated(false);
    setError(null);
  }, [selectedRepo, summaryLength]);

  const canGenerate = summaryLength && selectedRepo && profile && !isAnyOperationInProgress && !loading && llmConfig.model;

  const generateSummaries = async () => {
    if (!canGenerate || !profile || !selectedRepo) return;
    setLoading(true);
    setError(null);
    try {
      const response = await chrome.runtime.sendMessage({
        action: 'generateSummaries',
        prompt: `Write ONE clear, detailed summary of this GitHub repository in plain English. This is for a coffee chat conversation, so make it conversational and informative. Focus on what the project does, why it's interesting, and what makes it notable.\n\nLength: ${summaryLength}\n- Short: Write 2-3 sentences. Be concise but informative.\n- Medium: Write at least 5 sentences, but no more than 7. Do not write fewer than 5 sentences.\n- Long: Write at least 10 sentences, but no more than 15. Do not write fewer than 10 sentences. Go into detail about the project's features, purpose, and any interesting technical aspects.\n\nRepository: ${JSON.stringify(selectedRepo)}\n${detailedRepo ? `Detailed Repository Data: ${JSON.stringify(detailedRepo)}` : ''}\nProfile context: ${JSON.stringify({ username: profile.username, name: profile.name, bio: profile.bio })}\n\nIf there is not enough information to form a meaningful summary (for example, if the repository is empty or contains no code), respond with: "There is not enough information in this repository to generate a meaningful summary."\n\nReturn only the summary text, no JSON, no formatting, no extra text.`,
        temperature: 0.2,
        llmConfig: llmConfig
      });

      if (response.success) {
        try {
          let summaryText = response.data.response;
          // Clean up the response in case it still contains JSON or extra formatting
          if (summaryText.includes('{') && summaryText.includes('}')) {
            const jsonMatch = summaryText.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
              try {
                const parsed = JSON.parse(jsonMatch[0]);
                summaryText = Object.values(parsed)[0] as string;
              } catch {
                const textMatch = summaryText.match(/"([^"]+)"/);
                if (textMatch) {
                  summaryText = textMatch[1];
                }
              }
            }
          }
          summaryText = summaryText
            .replace(/<think>[\s\S]*?<\/think>/gi, '')
            .replace(/<\/?[\w:-]+>/g, '')
            .replace(/^['"]|['"]$/g, '')
            .replace(/\\n/g, '\n')
            .replace(/\\/g, '')
            .trim();
          if (!summaryText || summaryText.length < 10) {
            throw new Error('Summary is too short or empty');
          }
          setSummary(summaryText);
          setGenerated(true);
          setError(null);
          chrome.storage.local.set({ [cacheKey]: summaryText });
        } catch (e) {
          setError('Failed to process summary response. Please try again.');
          setGenerated(false);
        }
      } else {
        setError(response.error || 'Failed to generate summary. Please try again.');
        setGenerated(false);
      }
    } catch (error) {
      setError('Failed to generate summary. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const copySummary = async () => {
    if (!summary || isAnyOperationInProgress) return;
    const textToCopy = `${selectedRepo?.name || ''} Summary:\n\n${summary}`;
    try {
      await navigator.clipboard.writeText(textToCopy);
    } catch (error) {
      // ignore
    }
  };

  return (
    <div className="mb-8">
      <h2 className="text-base font-semibold text-gray-800 mb-2">Generate Repository Summary</h2>
      <div className="flex gap-4 justify-center">
        <div className="flex-1 max-w-xs">
          <label htmlFor="summary-length-select" className="block text-xs font-medium text-gray-700 mb-1">Length</label>
          <select
            id="summary-length-select"
            value={summaryLength}
            onChange={(e) => setSummaryLength(e.target.value as '' | 'short' | 'medium' | 'long')}
            disabled={isAnyOperationInProgress || loading}
            className="w-full px-3 py-2 border border-gray-300 rounded-md text-[10px] bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <option value="" disabled hidden>Select length</option>
            <option value="short">Short</option>
            <option value="medium">Medium</option>
            <option value="long">Long</option>
          </select>
        </div>
      </div>
      {!selectedRepo && (
        <div className="text-gray-500 text-xs mt-2 text-center p-3 bg-gray-50 rounded">
          Please select a repository above to generate a summary.
        </div>
      )}
      {!generated && (
        <div className="flex justify-center mt-4">
          <button
            onClick={generateSummaries}
            disabled={!canGenerate}
            className="px-6 py-2 bg-blue-600 text-white text-sm rounded-md hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Generating...' : 'Generate Summary'}
          </button>
        </div>
      )}
      {generated && summary && (
        <div className="flex flex-col items-center mt-4 gap-4">
          <div className="flex gap-2">
            <button
              onClick={copySummary}
              disabled={isAnyOperationInProgress || loading}
              className="px-4 py-2 bg-blue-100 text-blue-700 text-sm rounded-md hover:bg-blue-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Copy Summary
            </button>
            <button
              onClick={generateSummaries}
              disabled={isAnyOperationInProgress || loading}
              className="px-4 py-2 bg-blue-100 text-blue-700 text-sm rounded-md hover:bg-blue-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {loading && (
                <svg className="animate-spin h-4 w-4 text-blue-700" viewBox="0 0 24 24">
                  <circle cx="12" cy="12" r="10" stroke="#3b82f6" strokeWidth="4" fill="none" />
                </svg>
              )}
              Regenerate Summary
            </button>
          </div>
          <div className="w-full bg-white p-6 rounded-lg border shadow-sm">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-gray-900 text-lg">{selectedRepo?.name}</h3>
              <span className="text-xs text-gray-500 bg-gray-100 px-2 py-1 rounded">
                {summaryLength} summary
              </span>
            </div>
            <div className="text-gray-700 leading-relaxed whitespace-pre-line">
              {summary}
            </div>
          </div>
        </div>
      )}
      {error && (
        <div className="text-red-600 text-xs mt-2 p-3 bg-red-50 rounded border border-red-200">
          <strong>Error:</strong> {error}
        </div>
      )}
      {profile?.repositories && profile.repositories.length === 0 && (
        <div className="text-gray-500 text-xs mt-2 text-center p-3 bg-gray-50 rounded">
          No repositories found on this GitHub profile. Make sure you're on a profile page with public repositories.
        </div>
      )}
      {profile?.repositories && profile.repositories.length > 0 && !generated && !loading && !selectedRepo && (
        <div className="text-gray-500 text-xs mt-2 text-center">
          Select a repository above, then click Generate Summary to get started.
        </div>
      )}
    </div>
  );
};

// Add this utility function at the top or bottom of the file
function formatTimeAgo(dateString: string): string {
  if (!dateString) return '';
  const now = new Date();
  const date = new Date(dateString);
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);
  if (isNaN(seconds)) return '';
  if (seconds < 60) return 'just now';
  const intervals: [number, string][] = [
    [60, 'minute'],
    [60 * 60, 'hour'],
    [60 * 60 * 24, 'day'],
    [60 * 60 * 24 * 7, 'week'],
    [60 * 60 * 24 * 30, 'month'],
    [60 * 60 * 24 * 365, 'year'],
  ];
  let interval = seconds;
  let unit = 'second';
  for (let i = intervals.length - 1; i >= 0; i--) {
    if (seconds >= intervals[i][0]) {
      interval = Math.floor(seconds / intervals[i][0]);
      unit = intervals[i][1];
      break;
    }
  }
  return `${interval} ${unit}${interval !== 1 ? 's' : ''} ago`;
}

const container = document.getElementById('root');
if (container) {
  const root = createRoot(container);
  root.render(<Popup />);
}

export default Popup; 