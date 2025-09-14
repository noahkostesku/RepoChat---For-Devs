const fetch = require('node-fetch');
const fs = require('fs');

const profile = JSON.parse(fs.readFileSync('mockProfile.json', 'utf8'));
const prompt = `Given the following GitHub profile data, generate exactly 3 coffee chat questions for each of these categories: iceBreakers, projectDeepDives, technicalInsights, skillsPractice. 

Additionally, generate a brief summary (2-3 sentences) for each repository that explains what the project is about in simple terms that a recruiter would understand.

CRITICAL RULES:
1. ONLY reference repositories, languages, technologies, or projects that actually exist in the provided GitHub profile data
2. Do NOT invent or assume repositories, languages, technologies, or projects not explicitly mentioned
3. If there are enough different repos/languages/technologies available, each question should target a different one
4. If there are limited repos/languages/technologies (fewer than 3 per category), it's acceptable to ask multiple questions about the same item from different angles
5. Always verify that any specific repository, language, technology, or project mentioned in a question actually appears in the profile data
6. Prioritize accuracy over variety - better to ask 2 questions about the same real repo/technology than 1 question about a fake one
7. If the profile does not contain any repositories or technical information, do not invent them. Instead, focus on other available data (bio, location, etc.). If there is very little or no data, generate general professional coffee chat questions that do not reference any specific repository or technology.

QUESTION DISTRIBUTION STRATEGY:
- First, identify all available repositories, languages, technologies, and projects in the GitHub profile data
- Only use information that explicitly exists in the provided data
- If sufficient variety exists (3+ different items), spread questions across them
- If limited content available, ask multiple questions about the same item from different perspectives
- Never make up or assume repositories, languages, technologies, or projects not in the profile
- iceBreakers: Use actual repositories, bio information, location, or general GitHub activity if available
- projectDeepDives: Focus on actual specific repositories, their descriptions, stars, forks, or recent activity
- technicalInsights: Target real technologies, languages, frameworks, or tools mentioned in repositories or profile
- skillsPractice: Address skills/technologies actually mentioned in their repositories, bio, or GitHub activity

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

Use double quotes for all keys and string values. Do not use single quotes.

Return ONLY the JSON object, with no explanation, commentary, or extra text. Do not include any reasoning, thoughts, or markdown. Only output the JSON object.

Profile: ${JSON.stringify(profile)}`;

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
      console.log(JSON.parse(match[0]));
    } else {
      console.log('No JSON object found in response:', data.response);
    }
  })
  .catch(console.error); 