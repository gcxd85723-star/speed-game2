const groqHelper = require('./groqHelper');

const tests = [
  // Countries - should REJECT nationalities
  { word: 'فلبيني', letter: 'ف', category: 'الدول', expect: false, note: 'جنسية وليس دولة' },
  { word: 'فنلندا', letter: 'ف', category: 'الدول', expect: true,  note: 'دولة صحيحة' },
  { word: 'فرنسا',  letter: 'ف', category: 'الدول', expect: true,  note: 'دولة صحيحة' },
  // Geography - should ACCEPT cities/places, REJECT household items
  { word: 'صابون',  letter: 'ص', category: 'جغرافيا', expect: false, note: 'مادة تنظيف وليست جغرافيا' },
  { word: 'صنعاء',  letter: 'ص', category: 'جغرافيا', expect: true,  note: 'مدينة يمنية' },
  { word: 'صحراء',  letter: 'ص', category: 'جغرافيا', expect: true,  note: 'معلم جغرافي' },
  // Jobs - should REJECT "كورة"
  { word: 'كورة',   letter: 'ك', category: 'المهن', expect: false, note: 'لعبة وليست مهنة' },
  { word: 'كهربائي',letter: 'ك', category: 'المهن', expect: true,  note: 'مهنة صحيحة' },
  // Cars - accept with minor typo
  { word: 'تويوطا', letter: 'ت', category: 'السيارات', expect: true,  note: 'تويوتا بخطأ بسيط' },
  // Football - should REJECT "كورة"
  { word: 'كورة',   letter: 'ك', category: 'كرة القدم', expect: false, note: 'اسم اللعبة وليس لاعب/نادي' },
  { word: 'كريستيانو', letter: 'ك', category: 'كرة القدم', expect: true, note: 'لاعب كرة قدم' },
];

async function runTests() {
  console.log('=== اختبار شامل للذكاء الاصطناعي ===\n');
  let passed = 0, failed = 0;
  for (const t of tests) {
    const result = await groqHelper.verifyAnswer(apiKey, t.word, t.letter, t.category, 'medium');
    const ok = result.isValid === t.expect;
    if (ok) passed++; else failed++;
    const icon = ok ? '✅' : '❌ FAIL';
    console.log(`${icon} "${t.word}" في [${t.category}] → isValid=${result.isValid} (متوقع: ${t.expect})`);
    console.log(`   سبب: ${result.reason}`);
    if (!ok) console.log(`   *** ملاحظة: ${t.note} ***`);
    console.log('');
  }
  console.log(`\nالنتيجة: ${passed} ناجح / ${failed} فشل من أصل ${tests.length} اختبار`);
}

runTests();
