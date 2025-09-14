export interface ParsedLLMResponse {
  success: boolean;
  data?: any;
  error?: string;
  rawResponse?: string;
  warnings?: string[];
}

export interface QuestionsData {
  iceBreakers: string[];
  projectDeepDives: string[];
  technicalInsights: string[];
  skillsPractice: string[];
}


export class EnhancedLLMResponseParser {
  
  static parseResponse(rawResponse: string, provider: 'ollama' | 'openai' | 'gemini'): ParsedLLMResponse {
    const warnings: string[] = [];
    
    try {
      console.log(`[EnhancedLLMResponseParser] Parsing ${provider} response:`, rawResponse.substring(0, 200) + '...');
      
      if (!rawResponse || typeof rawResponse !== 'string') {
        return {
          success: false,
          error: 'Invalid response: empty or non-string response received',
          rawResponse: String(rawResponse)
        };
      }

      if (rawResponse.trim().length === 0) {
        return {
          success: false,
          error: 'Empty response received from LLM',
          rawResponse
        };
      }
      
      const cleanedResponse = this.cleanResponse(rawResponse, provider);
      console.log('[EnhancedLLMResponseParser] Cleaned response:', cleanedResponse.substring(0, 200) + '...');
      
      const jsonExtractionResult = this.extractJSONWithFallback(cleanedResponse);
      if (!jsonExtractionResult.success) {
        return {
          success: false,
          error: jsonExtractionResult.error || 'No valid JSON found in response',
          rawResponse,
          warnings: jsonExtractionResult.warnings
        };
      }
      
      console.log('[EnhancedLLMResponseParser] Extracted JSON:', jsonExtractionResult.json);
      
      let parsedData;
      try {
        parsedData = JSON.parse(jsonExtractionResult.json!);
      } catch (parseError) {
        return {
          success: false,
          error: `JSON parsing failed: ${parseError instanceof Error ? parseError.message : 'Unknown parsing error'}`,
          rawResponse,
          warnings: jsonExtractionResult.warnings
        };
      }
      
      console.log('[EnhancedLLMResponseParser] Parsed data:', parsedData);
      
      const normalizedData = this.normalizeQuestionsData(parsedData);
      
      if (!this.validateQuestionsData(normalizedData)) {
        warnings.push('Generated questions data is incomplete or empty');
      }
      
      return {
        success: true,
        data: normalizedData,
        rawResponse,
        warnings: [...(jsonExtractionResult.warnings || []), ...warnings]
      };
      
    } catch (error) {
      console.error('[EnhancedLLMResponseParser] Parse error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown parsing error',
        rawResponse,
        warnings
      };
    }
  }
  
  private static cleanResponse(response: string, provider: 'ollama' | 'openai' | 'gemini'): string {
    let cleaned = response.trim();
    
    switch (provider) {
      case 'ollama':
        cleaned = cleaned.replace(/<think>[\s\S]*?<\/think>/gi, '');
        cleaned = cleaned.replace(/^.*?(?=\{)/s, '');
        break;
        
      case 'openai':
        cleaned = cleaned.replace(/^.*?Here's the JSON.*?:\s*/i, '');
        cleaned = cleaned.replace(/^.*?Here is the JSON.*?:\s*/i, '');
        break;
        
      case 'gemini':
        cleaned = cleaned.replace(/^.*?JSON response.*?:\s*/i, '');
        break;
    }
    
    cleaned = cleaned.replace(/```(?:json)?\s*([\s\S]*?)\s*```/gi, '$1');
    cleaned = cleaned.replace(/<\/?[\w:-]+[^>]*>/g, '');
    cleaned = cleaned.replace(/^["']|["']$/g, '');
    cleaned = cleaned.replace(/\\n/g, '\n').replace(/\\"/g, '"').replace(/\\'/g, "'");
    
    const lastBrace = cleaned.lastIndexOf('}');
    if (lastBrace !== -1) {
      cleaned = cleaned.substring(0, lastBrace + 1);
    }
    
    return cleaned.trim();
  }
  
  private static extractJSONWithFallback(text: string): { success: boolean; json?: string; error?: string; warnings?: string[] } {
    const warnings: string[] = [];

    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const potentialJson = jsonMatch[0];
      try {
        JSON.parse(potentialJson);
        return { success: true, json: potentialJson, warnings };
      } catch (e) {
        warnings.push('Found JSON-like structure but it\'s malformed');
      }
    }

    const markers = [
      /response["\s]*:["\s]*(\{[\s\S]*\})/i,
      /content["\s]*:["\s]*(\{[\s\S]*\})/i,
      /data["\s]*:["\s]*(\{[\s\S]*\})/i,
      /json["\s]*:["\s]*(\{[\s\S]*\})/i
    ];
    
    for (const marker of markers) {
      const match = text.match(marker);
      if (match && match[1]) {
        try {
          JSON.parse(match[1]);
          warnings.push('Found JSON after marker pattern');
          return { success: true, json: match[1], warnings };
        } catch (e) {
          warnings.push('Found JSON after marker but it\'s malformed');
        }
      }
    }
    
    const fixedJson = this.attemptJSONFix(text);
    if (fixedJson) {
      warnings.push('Applied automatic JSON fixes');
      return { success: true, json: fixedJson, warnings };
    }
    
    const fallbackData = this.extractQuestionsWithRegex(text);
    if (fallbackData) {
      warnings.push('Used regex fallback extraction');
      return { success: true, json: JSON.stringify(fallbackData), warnings };
    }
    
    return { 
      success: false, 
      error: 'No valid JSON structure found in response', 
      warnings 
    };
  }
  
  private static attemptJSONFix(text: string): string | null {
    let fixed = text;
    
    try {
      fixed = fixed.replace(/([{,]\s*)([a-zA-Z_][a-zA-Z0-9_]*)\s*:/g, '$1"$2":');
      fixed = fixed.replace(/'/g, '"');
      fixed = fixed.replace(/,(\s*[}\]])/g, '$1');
      
      JSON.parse(fixed);
      return fixed;
    } catch (e) {
      return null;
    }
  }
  
  private static extractQuestionsWithRegex(text: string): QuestionsData | null {
    const categories = ['iceBreakers', 'projectDeepDives', 'technicalInsights', 'skillsPractice'];
    const result: Partial<QuestionsData> = {};
    
    for (const category of categories) {
      const pattern = new RegExp(`${category}["\s]*:["\s]*\\[([^\\]]+)\\]`, 'i');
      const match = text.match(pattern);
      
      if (match && match[1]) {

        const questionsText = match[1];
        const questions = questionsText
          .split(/["'],\s*["']/)
          .map(q => q.replace(/^["']|["']$/g, '').trim())
          .filter(q => q.length > 0)
          .slice(0, 3);
        
        if (questions.length > 0) {
          result[category as keyof QuestionsData] = questions;
        }
      }
    }
    
    const totalQuestions = Object.values(result).reduce((sum, questions) => sum + (questions?.length || 0), 0);
    
    return totalQuestions > 0 ? result as QuestionsData : null;
  }
  
  private static normalizeQuestionsData(data: any): QuestionsData {
    const normalized: QuestionsData = {
      iceBreakers: [],
      projectDeepDives: [],
      technicalInsights: [],
      skillsPractice: []
    };
    
    if (!data || typeof data !== 'object') {
      return normalized;
    }
    
    const categories = ['iceBreakers', 'projectDeepDives', 'technicalInsights', 'skillsPractice'];
    
    for (const category of categories) {
      let questions = data[category];
      
      if (!questions) {
        const alternatives = {
          iceBreakers: ['icebreakers', 'ice_breakers', 'ice breakers', 'iceBreaker'],
          projectDeepDives: ['projectdeepdives', 'project_deep_dives', 'project deep dives', 'projectDeepDive'],
          technicalInsights: ['technicalinsights', 'technical_insights', 'technical insights', 'technicalInsight'],
          skillsPractice: ['skillspractice', 'skills_practice', 'skills practice', 'skillPractice']
        };
        
        for (const alt of alternatives[category as keyof typeof alternatives] || []) {
          if (data[alt]) {
            questions = data[alt];
            break;
          }
        }
      }
      
      if (Array.isArray(questions)) {
        normalized[category as keyof QuestionsData] = questions
          .map(q => {
            if (typeof q === 'string') {
              return q.trim();
            } else if (typeof q === 'object' && q !== null) {

              return q.question || q.text || q.content || String(q);
            } else {
              return String(q);
            }
          })
          .filter(q => q && q.length > 0 && q.length < 500) 
          .slice(0, 3); 
      } else if (typeof questions === 'string') {

        normalized[category as keyof QuestionsData] = [questions.trim()].filter(q => q.length > 0);
      }
      
      if (!Array.isArray(normalized[category as keyof QuestionsData])) {
        normalized[category as keyof QuestionsData] = [];
      }
    }
    
    return normalized;
  }
  
  static validateQuestionsData(data: QuestionsData): boolean {
    if (!data || typeof data !== 'object') {
      return false;
    }
    
    const categories = ['iceBreakers', 'projectDeepDives', 'technicalInsights', 'skillsPractice'];
    let totalQuestions = 0;
    let validCategories = 0;
    
    for (const category of categories) {
      const questions = data[category as keyof QuestionsData];
      if (Array.isArray(questions) && questions.length > 0) {
        validCategories++;
        totalQuestions += questions.length;
      }
    }
    
    return validCategories >= 2 && totalQuestions >= 4;
  }
  
  static getValidationReport(data: QuestionsData): { isValid: boolean; report: string; suggestions: string[] } {
    const categories = ['iceBreakers', 'projectDeepDives', 'technicalInsights', 'skillsPractice'];
    const report: string[] = [];
    const suggestions: string[] = [];
    
    let totalQuestions = 0;
    let validCategories = 0;
    
    for (const category of categories) {
      const questions = data[category as keyof QuestionsData];
      if (Array.isArray(questions)) {
        if (questions.length > 0) {
          validCategories++;
          totalQuestions += questions.length;
          report.push(`${category}: ${questions.length} questions`);
        } else {
          report.push(`${category}: empty`);
          suggestions.push(`Generate questions for ${category}`);
        }
      } else {
        report.push(`${category}: invalid format`);
        suggestions.push(`Fix format for ${category}`);
      }
    }
    
    const isValid = validCategories >= 2 && totalQuestions >= 4;
    
    if (!isValid) {
      suggestions.push('Try regenerating with a more specific prompt');
      suggestions.push('Check if the LLM model is working correctly');
    }
    
    return {
      isValid,
      report: report.join(', '),
      suggestions
    };
  }
}