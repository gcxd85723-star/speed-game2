const groqHelper = require('c:\\\\Users\\\\test4\\\\Desktop\\\\GAME\\\\groqHelper.js');

// Pass null as apiKey to force local fallback verification
const apiKey = null;

async function runTests() {
  console.log('--- TESTING OFFLINE LOCAL DICTIONARY ---');
  
  console.log('\n1. Testing "صابون" for جغرافيا starting with ص (Should be INVALID):');
  const result1 = await groqHelper.verifyAnswer(apiKey, 'صابون', 'ص', 'جغرافيا', 'medium');
  console.log('Result 1:', result1);

  console.log('\n2. Testing "صابون" for جماد starting with ص (Should be VALID):');
  const result2 = await groqHelper.verifyAnswer(apiKey, 'صابون', 'ص', 'جماد', 'medium');
  console.log('Result 2:', result2);

  console.log('\n3. Testing "كورة" for مهن starting with ك (Should be INVALID):');
  const result3 = await groqHelper.verifyAnswer(apiKey, 'كورة', 'ك', 'مهن', 'medium');
  console.log('Result 3:', result3);
}

runTests();
