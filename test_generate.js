const groqHelper = require('./groqHelper');

async function testGenerate() {
  console.log('=== اختبار توليد الأسئلة بالذكاء الاصطناعي ===\n');
  
  const tests = [
    { letter: 'ف', category: 'الدول', difficulty: 'medium' },
    { letter: 'ص', category: 'كرة القدم', difficulty: 'easy' },
    { letter: 'ب', category: 'الأكلات', difficulty: 'easy' },
    { letter: 'ت', category: 'السيارات', difficulty: 'hard' },
  ];

  for (const t of tests) {
    const result = await groqHelper.generateQuestion(apiKey, t.letter, t.category, t.difficulty);
    console.log(`📌 [${t.category}] حرف (${t.letter}):`);
    console.log(`   السؤال: ${result.questionText}`);
    console.log(`   الإجابة المتوقعة: ${result.expectedAnswerRaw || '(غير متوفر)'}`);
    console.log(`   مولّد بالذكاء الاصطناعي: ${result.isAiGenerated ? '✅ نعم' : '❌ لا (fallback)'}`);
    console.log('');
  }
}

testGenerate();
