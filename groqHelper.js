const https = require('https');

/**
 * Clean and normalize Arabic text
 */
function cleanArabicWord(word) {
  if (!word) return '';
  let clean = word.trim();
  clean = clean.replace(/ـ/g, ''); // Remove Kashida
  clean = clean.replace(/[أإآ]/g, 'أ'); // Normalize Alef
  clean = clean.replace(/ة/g, 'ه'); // Normalize Teh Marbuta
  if (clean.startsWith('ال') && clean.length > 3) {
    clean = clean.substring(2);
  }
  return clean;
}

/**
 * Fallback verification in case Groq API is missing or fails
 */
// Offline dictionary for validation when API is offline or key fails
const LOCAL_DICTIONARY = {
  "دول": [
    "السعودية", "مصر", "العراق", "اليمن", "سوريا", "الأردن", "فلسطين", "المغرب", "الجزائر", "تونس", "ليبيا", "السودان", "الصومال", 
    "موريتانيا", "عمان", "البحرين", "الكويت", "قطر", "الإمارات", "لبنان", "جيبوتي", "جزر القمر", "فرنسا", "ألمانيا", "بريطانيا", 
    "إيطاليا", "إسبانيا", "روسيا", "الصين", "اليابان", "الهند", "تركيا", "إيران", "أمريكا", "البرازيل", "الأرجنتين", "كندا", "أستراليا"
  ],
  "مدن": [
    "الرياض", "جدة", "مكة", "المدينة", "القاهرة", "الإسكندرية", "بغداد", "البصرة", "دمشق", "حلب", "عمان", "القدس", "غزة", "الرباط", 
    "الدار البيضاء", "الجزائر", "وهران", "تونس", "طرابلس", "بنغازي", "الخرطوم", "مسقط", "المنامة", "الكويت", "الدوحة", "أبوظبي", "دبي", 
    "الشارقة", "بيروت", "صنعاء", "عدن", "تعز", "لندن", "باريس", "برلين", "روما", "مدريد", "موسكو", "بكين", "طوكيو", "واشنطن"
  ],
  "حيوانات": [
    "أسد", "نمر", "فهد", "ذئب", "ثعلب", "كلب", "قط", "فأر", "أرنب", "سنجاب", "غزال", "زرافة", "فيل", "خرتيت", "وحيد القرن", 
    "حمار وحشي", "قرد", "غوريلا", "شمبانزي", "حصان", "حمار", "بغل", "جمل", "ناقة", "خروف", "ماعز", "بقرة", "ثور", "عجل", "خنزير", 
    "دب", "بطريق", "حوت", "دولفين", "سمكة", "قرش", "تمساح", "ثعبان", "أفعى", "عقرب", "سلحفاة", "ضفدع", "نسر", "صقر", "غراب", 
    "حمامة", "عصفور", "ببغاء", "نعامة", "دجاجة", "ديك", "بطة", "أوزة", "بومة"
  ],
  "نباتات": [
    "شجرة", "ورقة", "زهرة", "وردة", "عشب", "نخلة", "تفاح", "برتقال", "موز", "عنب", "فراولة", "مانجو", "خوخ", "مشمش", "كرز", 
    "بطيخ", "شمام", "ليمون", "توت", "رمان", "تين", "زيتون", "بلح", "تمر", "طماطم", "خيار", "بطاطس", "بصل", "ثوم", "جزر", 
    "خس", "ملفوف", "نعناع", "بقدونس", "كزبرة", "جرجير", "فلفل", "باذنجان", "كوسا", "فاصوليا", "بازلاء", "قمح", "شعير", "أرز"
  ],
  "جماد": [
    "طاولة", "كرسي", "مكتب", "خزانة", "سرير", "باب", "نافذة", "جدار", "أرض", "سقف", "قلم", "دفتر", "كتاب", "حقيبة", "مسطرة", 
    "ممحاة", "سبورة", "ساعة", "هاتف", "تلفاز", "حاسوب", "شاحن", "مصباح", "مفتاح", "قفل", "سيارة", "حافلة", "دراجة", "قطار", 
    "طائرة", "سفينة", "قارب", "طوب", "حجر", "حديد", "خشب", "بلاستيك", "زجاج", "ورق", "كوب", "صحن", "ملعقة", "شوكة", 
    "سكين", "وعاء", "لوحة", "سجادة", "ستارة", "صندوق", "مرآة", "فرشاة", "مشط", "صابون"
  ],
  "طعام": [
    "أرز", "خبز", "لحم", "دجاج", "سمك", "حساء", "شوربة", "سلطة", "معكرونة", "بيتزا", "برجر", "شاورما", "كباب", "فلافل", "فول", 
    "حمص", "بيض", "جبن", "حليب", "زبدة", "عسل", "مربى", "عصير", "ماء", "شاي", "قهوة", "حلوى", "كعك", "بسكويت", "شوكولاتة", 
    "تيكا", "كبسة", "سليق", "جريش", "فتة", "منسف", "مندي", "مظبي", "معصوب", "عريكة", "كنافة", "بسبوسة"
  ],
  "مهن": [
    "طبيب", "مهندس", "معلم", "مدرس", "استاذ", "محامي", "محاسب", "مدير", "مبرمج", "طيار", "مضيف", "سائق", "عامل", "فلاح", 
    "مزارع", "صياد", "خباز", "طاهي", "طباخ", "نجار", "حداد", "سباك", "كهربائي", "بناء", "دهان", "حلاق", "خياط", "جندي", 
    "شرطي", "ضابط", "رجل إطفاء", "صحفي", "كاتب", "شاعر", "رسام", "مغني", "ممثل", "مخرج", "تاجر", "بائع"
  ],
  "جغرافيا": [
    "جبل", "نهر", "بحر", "محيط", "بحيرة", "وادي", "صحراء", "واحة", "جزيرة", "شبه جزيرة", "خليج", "مضيق", "شلال", "غابة", 
    "هضبة", "سهل", "قارة", "بلد", "عاصمة", "شاطئ", "تل", "مستنقع", "سد", "بركان", "كهف", "أخدود",
    // مدن مشهورة في التصنيف الجغرافي
    "الرياض", "جدة", "مكة", "القاهرة", "بغداد", "دمشق", "عمان", "بيروت", "صنعاء", "لندن", "باريس", "طوكيو", "سدير", "صفراء", "صلالة"
  ],
  "السيارات": [
    "تويوتا", "هوندا", "نيسان", "ميتسوبيشي", "مازدا", "سوزوكي", "كيا", "هيونداي", "فورد", "شيفروليه", "جيب", "دودج",
    "بنتلي", "بورش", "فيراري", "لمبورغيني", "مازيراتي", "ألفا روميو", "فيات", "فولفو", "بيجو", "رينو", "سيتروين",
    "بي إم دبليو", "مرسيدس", "فولكسفاغن", "أودي", "أوبل", "سكودا", "سيات",
    "تسلا", "لكزس", "إنفينيتي", "أكورا", "سوبارو", "لاند روفر", "جاكوار", "أستون مارتن", "بنز"
  ],
  "كرة القدم": [
    "رونالدو", "ميسي", "نيمار", "مبابي", "صلاح", "هازارد", "بنزيمة", "كاسيميرو", "لوكاكو", "غريزمان",
    "ريال مدريد", "برشلونة", "مانشستر يونايتد", "مانشستر سيتي", "ليفربول", "تشيلسي", "آرسنال", "يوفنتوس",
    "باييرن ميونيخ", "باريس سان جيرمان", "دورتموند", "إنتر ميلان", "ميلان", "أتلتيكو مدريد", "توتنهام",
    "الهلال", "النصر", "الاتحاد", "الأهلي", "الاتفاق", "الأهلي المصري", "الزمالك"
  ],
  "دوري الأبطال": [
    "ريال مدريد", "برشلونة", "مانشستر يونايتد", "مانشستر سيتي", "ليفربول", "تشيلسي", "آرسنال", "يوفنتوس",
    "باييرن ميونيخ", "باريس سان جيرمان", "دورتموند", "إنتر ميلان", "ميلان", "بنفيكا", "بورتو", "أياكس",
    "رونالدو", "ميسي", "نيمار", "مبابي", "صلاح", "بنزيمة", "مودريتش", "فيران توريس", "ليفاندوفسكي"
  ]
};

// كلمات محظورة بشكل صريح لتصنيفات معينة (لمنع الغش)
const BANNED_WORDS_PER_CATEGORY = {
  "كرة القدم":    ['كورة', 'كره', 'ملعب', 'شبكة'],
  "دوري الأبطال": ['كورة', 'كره', 'ملعب'],
  "الدوري السعودي":['كورة', 'كره', 'ملعب'],
  "المهن":        ['كورة', 'كره', 'لعبة'],
  "الرياضة":      ['رياضة', 'لعبة'],
  "الدول":        ['دولة', 'بلد'],
  "السيارات":     ['سيارة', 'عربية', 'مركبة']
};

/**
 * Fallback verification in case Groq API is missing or fails
 */
function localVerify(word, letter, category) {
  const cleanWord = cleanArabicWord(word);
  const cleanLetter = cleanArabicWord(letter);
  
  if (!cleanWord || !cleanLetter) {
    return {
      isValid: false,
      reason: 'الكلمة أو الحرف فارغ!',
      normalizedWord: word
    };
  }

  // 1. Check letter starts correctly
  const startsWithCorrectLetter = cleanWord.startsWith(cleanLetter);
  if (!startsWithCorrectLetter) {
    return {
      isValid: false,
      reason: `الكلمة لا تبدأ بالحرف المطلوب (${letter})`,
      normalizedWord: word
    };
  }

  // 2. Strict category verification offline
  // Normalize category name to match our dictionary keys
  let normalizedCategory = "عام";
  if (category.includes("دولة") || category.includes("الدول")) normalizedCategory = "دول";
  else if (category.includes("مدن") || category.includes("مدينة") || category.includes("العواصم")) normalizedCategory = "مدن";
  else if (category.includes("حيوان")) normalizedCategory = "حيوانات";
  else if (category.includes("نبات")) normalizedCategory = "نباتات";
  else if (category.includes("جماد")) normalizedCategory = "جماد";
  else if (category.includes("طعام") || category.includes("أكل") || category.includes("الأكلات")) normalizedCategory = "طعام";
  else if (category.includes("مهنة") || category.includes("المهن")) normalizedCategory = "مهن";
  else if (category.includes("جغرافيا") || category.includes("معلم جغراف") || category.includes("السعودية") || category.includes("الخليج")) normalizedCategory = "جغرافيا";
  else if (category.includes("السيارات") || category.includes("سيارة") || category.includes("ماركة")) normalizedCategory = "السيارات";
  else if (category.includes("دوري الأبطال")) normalizedCategory = "دوري الأبطال";
  else if (category.includes("كرة القدم") || category.includes("الدوري السعودي") || category.includes("كأس العالم")) normalizedCategory = "كرة القدم";

  // 2.5. Check explicitly banned words for this category BEFORE dictionary lookup
  const banned = BANNED_WORDS_PER_CATEGORY[normalizedCategory] || [];
  const isBanned = banned.some(b => cleanArabicWord(b) === cleanWord);
  if (isBanned) {
    return {
      isValid: false,
      reason: `الكلمة "${word}" محظورة لهذا التصنيف — يجب أن تكون إجابة محددة وليست اسماً عاماً.`,
      normalizedWord: word
    };
  }

  if (LOCAL_DICTIONARY[normalizedCategory]) {
    const list = LOCAL_DICTIONARY[normalizedCategory];
    // Find match ignoring 'ال' and using normalized Arabic comparisons
    const cleanedList = list.map(item => cleanArabicWord(item));
    const isMatched = cleanedList.some(item => item === cleanWord);

    if (!isMatched) {
      return {
        isValid: false,
        reason: `الكلمة (${word}) لا تنتمي لتصنيف [${normalizedCategory}] حسب قاعدة بيانات اللعبة المحلية.`,
        normalizedWord: word
      };
    }
  } else {
    // If it's a category we don't have offline (e.g. general info), accept words >= 3 chars
    if (cleanWord.length < 3) {
      return {
        isValid: false,
        reason: 'الكلمة قصيرة جداً لتكون إجابة صحيحة.',
        normalizedWord: word
      };
    }
  }

  return {
    isValid: true,
    reason: `إجابة مقبولة محلياً: الكلمة تبدأ بحرف (${letter}) وتطابق تصنيف [${category}]`,
    normalizedWord: word
  };
}

/**
 * Verify player's answer using Groq Llama3
 */
function verifyAnswer(apiKey, word, letter, category, difficulty) {
  return new Promise((resolve) => {
    if (!apiKey) {
      // Use local fallback if no API key is provided
      return resolve(localVerify(word, letter, category));
    }

    const cleanWord = cleanArabicWord(word);
    const cleanLetter = cleanArabicWord(letter);

    const systemPrompt = `أنت حَكَم متخصص في لعبة كلمات عربية. مهمتك التحقق من إجابة اللاعب وفق القواعد التالية:

## معلومات اللعبة:
- الحرف المطلوب: "${cleanLetter}" (يُتجاهل "ال" في البداية، مثل "الرياض" = تبدأ بـ "ر")
- التصنيف: "${category}"
- مستوى الصعوبة: "${difficulty}"

## قواعد التحقق الدقيقة:

### 1. التحقق من الحرف:
يجب أن تبدأ الكلمة بحرف "${cleanLetter}" بعد حذف "ال" إن وُجدت.

### 2. التحقق من التصنيف (الأهم):
انتبه جداً للتمييز بين التصنيفات التالية:
- **"الدول"**: فقط الدول ذات السيادة (مثل: فرنسا، فنلندا، فنزويلا). ❌ لا تقبل جنسية (مثل: فلبيني، فرنسي) أو مدينة أو قارة.
- **"العواصم"** و **"المدن"**: فقط أسماء مدن حقيقية (مثل: الرياض، لندن، صنعاء).
- **"جغرافيا"** و **"السعودية"** و **"الخليج"**: يشمل المدن والدول والمعالم والجبال والأنهار والمناطق الجغرافية. صنعاء وجدة والرياض وجبل طارق وصحراء الربع الخالي كلها مقبولة.
- **"السيارات"**: فقط ماركات أو موديلات سيارات (مثل: تويوتا، تسلا). ❌ لا تقبل كلمات عامة.
- **"الحيوانات"**: فقط أسماء حيوانات حقيقية.
- **"النباتات"**: فقط أسماء نباتات أو فواكه أو خضار.
- **"الأكلات"** و **"الطعام"**: فقط أكلات أو مشروبات أو مكونات طعام.
- **"المهن"**: فقط وظائف ومهن (مثل: طبيب، مهندس). ❌ "كورة" ليست مهنة.
- **"كرة القدم"** و **"دوري الأبطال"** و **"الرياضة"**: أسماء لاعبين حقيقيين أو أندية رياضية. ❌ "كورة" اسم للعبة وليس لاعباً أو نادياً.

### 3. الأخطاء الإملائية:
- يُسمح بالأخطاء الطفيفة التي لا تغير المعنى (مثل: تويوطا = تويوتا، المانيا = ألمانيا، كرستيانو = كريستيانو).
- صحح الكلمة في "normalizedWord" واقبلها إذا كانت المقصود واضح.
- في الصعوبة "hard" أو "expert": كن أكثر صرامة في الإملاء ورفض الإجابات الشائعة جداً.

### 4. رفض الكلمات المزيفة:
ارفض الكلمات الغير موجودة، الهراء، أو الكلمات التي لا تنتمي للتصنيف بأي وجه.

## صيغة الرد (JSON فقط):
\`\`\`json
{
  "isValid": true أو false,
  "reason": "جملة قصيرة باللغة العربية تشرح سبب القبول أو الرفض",
  "normalizedWord": "الكلمة مصححة ومكتوبة بشكل صحيح"
}
\`\`\``;

    const userPrompt = `الكلمة: "${word}"
الحرف المطلوب: "${letter}"
التصنيف: "${category}"`;

    const payload = JSON.stringify({
      model: 'llama-3.1-8b-instant',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      response_format: { type: 'json_object' },
      temperature: 0.1
    });

    const options = {
      hostname: 'api.groq.com',
      port: 443,
      path: '/openai/v1/chat/completions',
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload)
      },
      timeout: 4000 // 4 seconds timeout for speed
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          if (json.choices && json.choices[0] && json.choices[0].message) {
            const result = JSON.parse(json.choices[0].message.content.trim());
            resolve({
              isValid: !!result.isValid,
              reason: result.reason || 'تم التحقق بنجاح.',
              normalizedWord: result.normalizedWord || word
            });
          } else {
            console.error('Groq returned unexpected response format:', json);
            resolve(localVerify(word, letter, category));
          }
        } catch (e) {
          console.error('Error parsing Groq response:', e);
          resolve(localVerify(word, letter, category));
        }
      });
    });

    req.on('error', (err) => {
      console.error('Groq API connection error:', err);
      resolve(localVerify(word, letter, category));
    });

    req.on('timeout', () => {
      req.destroy();
      console.error('Groq API request timed out');
      resolve(localVerify(word, letter, category));
    });

    req.write(payload);
    req.end();
  });
}

// ==========================================================================
// Generate a real question via AI (answer must start with given letter & category)
// ==========================================================================
function generateQuestion(apiKey, letter, category, difficulty) {
  return new Promise((resolve) => {
    // Fallback: classic format if no API key
    if (!apiKey) {
      return resolve({
        questionText: `${category} يبدأ بحرف (${letter})`,
        expectedAnswer: null,
        isAiGenerated: false
      });
    }

    const difficultyDesc = {
      easy: 'سهل جداً — سؤال شائع ومعروف لدى الجميع',
      medium: 'متوسط — معروف نسبياً',
      hard: 'صعب — يحتاج معرفة جيدة',
      expert: 'خبير — سؤال متخصص جداً'
    }[difficulty] || 'متوسط';

    const systemPrompt = `أنت مولّد أسئلة مسابقات ذكي باللغة العربية. مهمتك إنشاء سؤال مسابقة حقيقي تكون إجابته:
- تبدأ بحرف "${letter}" (تجاهل "ال" في البداية)
- تنتمي بشكل واضح لتصنيف: "${category}"
- تناسب مستوى الصعوبة: ${difficultyDesc}

قواعد صارمة:
1. السؤال يجب أن يكون واضحاً ودقيقاً ويمكن الإجابة عنه بكلمة أو عبارة قصيرة.
2. لا تذكر الحرف المطلوب في السؤال.
3. لا تذكر الإجابة في نص السؤال.
4. الإجابة يجب أن تبدأ بحرف "${letter}".
5. الإجابة يجب أن تنتمي بشكل واضح لتصنيف "${category}".
6. أعد الإجابة بشكل نظيف ومختصر (اسم أو عبارة قصيرة).

أعد JSON بهذا الشكل فقط (بدون أي نص إضافي):
{
  "question": "نص السؤال بالعربية",
  "answer": "الإجابة الصحيحة الوحيدة",
  "hint": "تلميح بسيط إذا كان السؤال صعباً (اختياري)"
}`;

    const userPrompt = `أنشئ سؤالاً تصنيفه [${category}] وتبدأ إجابته بحرف [${letter}].`;

    const payload = JSON.stringify({
      model: 'llama-3.1-8b-instant',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      response_format: { type: 'json_object' },
      temperature: 0.8,
      max_tokens: 300
    });

    const options = {
      hostname: 'api.groq.com',
      port: 443,
      path: '/openai/v1/chat/completions',
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(payload)
      },
      timeout: 6000
    };

    const req = https.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          if (json.choices && json.choices[0] && json.choices[0].message) {
            const result = JSON.parse(json.choices[0].message.content.trim());
            if (result.question && result.answer) {
              return resolve({
                questionText: result.question,
                expectedAnswer: cleanArabicWord(result.answer),
                expectedAnswerRaw: result.answer,
                hint: result.hint || null,
                isAiGenerated: true
              });
            }
          }
          // Fallback if bad response
          console.error('generateQuestion: bad Groq format', json);
          resolve({
            questionText: `${category} يبدأ بحرف (${letter})`,
            expectedAnswer: null,
            isAiGenerated: false
          });
        } catch (e) {
          console.error('generateQuestion: parse error', e);
          resolve({
            questionText: `${category} يبدأ بحرف (${letter})`,
            expectedAnswer: null,
            isAiGenerated: false
          });
        }
      });
    });

    req.on('error', (err) => {
      console.error('generateQuestion: connection error', err.message);
      resolve({
        questionText: `${category} يبدأ بحرف (${letter})`,
        expectedAnswer: null,
        isAiGenerated: false
      });
    });

    req.on('timeout', () => {
      req.destroy();
      console.error('generateQuestion: timeout');
      resolve({
        questionText: `${category} يبدأ بحرف (${letter})`,
        expectedAnswer: null,
        isAiGenerated: false
      });
    });

    req.write(payload);
    req.end();
  });
}

module.exports = {
  verifyAnswer,
  generateQuestion,
  cleanArabicWord
};
