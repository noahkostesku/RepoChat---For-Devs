import fs from 'fs';

console.log('Testing Repo Chat Extension');

try {
  const profile = JSON.parse(fs.readFileSync('mockProfile.json', 'utf8'));
  const mockResponse = JSON.parse(fs.readFileSync('mockLLMResponse.json', 'utf8'));
  
  console.log('GitHub Profile Data:');
  console.log(`Username: ${profile.username}`);
  console.log(`Name: ${profile.name}`);
  console.log(`Bio: ${profile.bio}`);
  console.log(`Location: ${profile.location}`);
  console.log(`Company: ${profile.company}`);
  console.log(`Repositories: ${profile.repositories.length}`);
  console.log(`Languages: ${profile.languages.join(', ')}`);
  console.log(`Pinned Repos: ${profile.pinnedRepos.length}`);
  console.log(`Contributions: ${profile.contributions}`);
  console.log(`Followers: ${profile.followers}, Following: ${profile.following}\n`);
  
  console.log('Generated Questions:');
  
  const categories = ['iceBreakers', 'projectDeepDives', 'technicalInsights', 'skillsPractice'];
  
  categories.forEach(category => {
    console.log(`${category.charAt(0).toUpperCase() + category.slice(1)}:`);
    mockResponse[category].forEach((question, index) => {
      console.log(`  ${index + 1}. ${question}`);
    });
    console.log('');
  });
  
  console.log('Repository Summaries:');
  if (mockResponse.repositorySummaries) {
    Object.entries(mockResponse.repositorySummaries).forEach(([repoName, summary]) => {
      console.log(`${repoName}: ${summary}`);
    });
    console.log('');
  }
  
  console.log('Validation Results:');
  
  let allValid = true;
  categories.forEach(category => {
    const questions = mockResponse[category];
    if (!Array.isArray(questions) || questions.length !== 3) {
      console.log(`${category}: Expected 3 questions, got ${questions?.length || 0}`);
      allValid = false;
    } else {
      console.log(`${category}: 3 questions present`);
    }
  });
  
  if (mockResponse.repositorySummaries) {
    console.log('Repository summaries: Present');
  } else {
    console.log('Repository summaries: Missing');
    allValid = false;
  }
  
  if (allValid) {
    console.log('\nAll tests passed! Mock data is ready for testing.');
  } else {
    console.log('\nSome validation issues found. Check the mock data.');
  }
  
} catch (error) {
  console.error('Error:', error.message);
  console.log('\nMake sure both mockProfile.json and mockLLMResponse.json exist in the current directory.');
} 