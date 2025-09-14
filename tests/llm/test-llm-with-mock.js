import fetch from 'node-fetch';
import fs from 'fs';

const USE_REAL_LLM = true;

const profile = JSON.parse(fs.readFileSync('mockProfile.json', 'utf8'));

if (USE_REAL_LLM) {
  const prompt = `Given the following GitHub profile data, generate exactly 3 coffee chat questions for each of these categories: iceBreakers, projectDeepDives, technicalInsights, skillsPractice. 

Additionally, generate a brief summary (2-3 sentences) for each repository that explains what the project is about in simple terms that a recruiter would understand.

TONE AND STYLE REQUIREMENTS:
1. Use "you" and "your" - NEVER use the person's name or third-person pronouns
2. Write questions as natural, conversational coffee chat starters
3. Sound like a curious colleague, not a formal interviewer
4. Use casual, friendly language that feels organic in conversation
5. Frame questions to invite storytelling rather than just facts
6. Keep questions SHORT and conversational (10-15 words maximum)
7. Ask about THEIR experience, not about what advice they'd give you
8. Avoid repetitive themes - each question should explore a different aspect

EXAMPLES OF GOOD TONE:
- "What's been the most exciting part of your current role?"
- "How did you get into your field originally?"
- "What drew you to work at your current company?"

EXAMPLES OF BAD TONE (AVOID):
- "What industries does [Name] have experience working in?" (third person)
- "What challenges do you think I might face when starting my role?" (asking for advice to you)
- "Could you share more about your transition from [Role A] to [Role B]? What made you decide to make this career move?" (too long, multiple questions)

CRITICAL RULES:
1. ONLY reference repositories, languages, technologies, or projects that actually exist in the provided GitHub profile data
2. Do NOT invent or assume repositories, languages, technologies, or projects not explicitly mentioned
3. Each question should focus on a different aspect - avoid asking multiple questions about the same repository or topic
4. If there are enough different repos/languages/technologies available, each question should target a different one
5. Always verify that any specific repository, language, technology, or project mentioned in a question actually appears in the profile data
6. Prioritize accuracy over variety - better to ask 2 questions about the same real repo/technology than 1 question about a fake one
7. If the profile does not contain any repositories or technical information, do not invent them. Instead, focus on other available data (bio, location, etc.)

QUESTION DISTRIBUTION STRATEGY:
- Spread questions across different topics to avoid repetition
- iceBreakers: Mix repositories, bio information, location, or general GitHub activity
- projectDeepDives: Focus on different specific repositories, their descriptions, stars, forks, or recent activity
- technicalInsights: Target different technologies, languages, frameworks, or tools mentioned in repositories or profile
- skillsPractice: Address different skills/technologies or different projects that showcase skills
- Avoid asking multiple questions about the same repository or technology

REPOSITORY SUMMARIES:
- For each repository, provide a 2-3 sentence summary that explains the project's purpose and key features
- Write in simple, non-technical language that a recruiter would understand
- Focus on what the project does, not how it does it
- Include the main technologies used if relevant to understanding the project

FORMAT: Return a valid JSON object with these keys:
- iceBreakers: array of 3 questions
- projectDeepDives: array of 3 questions  
- technicalInsights: array of 3 questions
- skillsPractice: array of 3 questions
- repositorySummaries: object where keys are repository names and values are summary strings

Use double quotes for all keys and string values. Questions should sound like natural conversation starters you'd actually use in a coffee chat.

Return ONLY the JSON object, with no explanation, commentary, or extra text.

Profile: ${JSON.stringify(profile)}`;

  console.log('Calling LLM...');
  
  fetch('http://localhost:11434/api/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: 'deepseek-r1:7b',
      prompt,
      stream: false
    })
  })
    .then(res => res.json())
    .then(data => {
      const match = data.response.match(/\{[\s\S]*\}/);
      if (match) {
        const result = JSON.parse(match[0]);
        console.log('Real LLM Response:');
        console.log(JSON.stringify(result, null, 2));
      } else {
        console.log('No JSON object found in response:', data.response);
      }
    })
    .catch(error => {
      console.error('Error calling LLM:', error.message);
      console.log('Try using mock data instead by setting USE_REAL_LLM = false');
    });
} else {
  console.log('🎭 Using mock data...');
  try {
    const mockResponse = JSON.parse(fs.readFileSync('mockLLMResponse.json', 'utf8'));
    console.log('Mock LLM Response:');
    console.log(JSON.stringify(mockResponse, null, 2));
  } catch (error) {
    console.error('Error reading mock data:', error.message);
  }
} 