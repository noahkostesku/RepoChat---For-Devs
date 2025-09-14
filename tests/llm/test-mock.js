import fs from 'fs';

const profile = JSON.parse(fs.readFileSync('mockProfile.json', 'utf8'));
const mockLLMResponse = JSON.parse(fs.readFileSync('mockLLMResponse.json', 'utf8'));

console.log('MOCK GITHUB PROFILE DATA');
console.log(JSON.stringify(profile, null, 2));
console.log('\n');

console.log('MOCK LLM RESPONSE');
console.log(JSON.stringify(mockLLMResponse, null, 2));
console.log('\n');

console.log('VALIDATION TESTS');

const requiredCategories = ['iceBreakers', 'projectDeepDives', 'technicalInsights', 'skillsPractice'];
const missingCategories = requiredCategories.filter(cat => !mockLLMResponse[cat]);
if (missingCategories.length === 0) {
  console.log('All required categories present');
} else {
  console.log('Missing categories:', missingCategories);
}

requiredCategories.forEach(category => {
  const questions = mockLLMResponse[category];
  if (Array.isArray(questions) && questions.length === 3) {
    console.log(`${category}: 3 questions present`);
  } else {
    console.log(`${category}: Expected 3 questions, got ${questions?.length || 0}`);
  }
});

if (mockLLMResponse.repositorySummaries) {
  console.log('Repository summaries present');
  Object.keys(mockLLMResponse.repositorySummaries).forEach(repoName => {
    console.log(`  ${repoName}: Summary provided`);
  });
} else {
  console.log('Repository summaries missing');
}

console.log('\nPROFILE DATA VALIDATION');

const validateQuestion = (question, profile) => {
  const profileText = JSON.stringify(profile).toLowerCase();
  const questionLower = question.toLowerCase();
  
  const repositories = profile.repositories.map(r => r.name);
  const repoMentions = repositories.filter(repo => 
    questionLower.includes(repo.toLowerCase())
  );
  
  const languages = profile.languages;
  const languageMentions = languages.filter(lang => 
    questionLower.includes(lang.toLowerCase())
  );
  
  const companies = [profile.company];
  const companyMentions = companies.filter(company => 
    questionLower.includes(company.toLowerCase())
  );
  
  const bioKeywords = profile.bio.toLowerCase().split(' ');
  const bioMentions = bioKeywords.filter(keyword => 
    questionLower.includes(keyword) && keyword.length > 3
  );
  
  const locationMentions = questionLower.includes(profile.location.toLowerCase()) ? [profile.location] : [];
  
  return {
    hasRepoMention: repoMentions.length > 0,
    hasLanguageMention: languageMentions.length > 0,
    hasCompanyMention: companyMentions.length > 0,
    hasBioMention: bioMentions.length > 0,
    hasLocationMention: locationMentions.length > 0,
    mentions: [...repoMentions, ...languageMentions, ...companyMentions, ...bioMentions, ...locationMentions]
  };
};

requiredCategories.forEach(category => {
  console.log(`\n${category.toUpperCase()}:`);
  mockLLMResponse[category].forEach((question, index) => {
    const validation = validateQuestion(question, profile);
    const hasValidMentions = validation.hasRepoMention || validation.hasLanguageMention || 
                            validation.hasCompanyMention || validation.hasBioMention || validation.hasLocationMention;
    
    console.log(`  ${index + 1}. ${hasValidMentions ? 'YES' : 'NO'} "${question}"`);
    if (validation.mentions.length > 0) {
      console.log(`Mentions: ${validation.mentions.join(', ')}`);
    }
  });
});

console.log('\n TEST COMPLETE ');
console.log('You can now use this mock data to test your extension without calling the actual LLM!'); 