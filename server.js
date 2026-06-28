const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const path = require('path');
const groqHelper = require('./groqHelper');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*",
    methods: ["GET", "POST"]
  }
});

app.use(express.static(path.join(__dirname, 'public')));

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Game Rooms Database
const rooms = new Map();

// Global Groq API Key (Configured via Environment Variables on Render/locally)
const GROQ_API_KEY = process.env.GROQ_API_KEY;


// Arabic alphabet for questions
const ARABIC_LETTERS = [
  'أ', 'ب', 'ت', 'ث', 'ج', 'ح', 'خ', 'د', 'ذ', 'ر', 'ز', 'س', 'ش', 'ص', 'ض', 'ط', 'ظ', 'ع', 'غ', 'ف', 'ق', 'ك', 'ل', 'م', 'ن', 'هـ', 'و', 'ي'
];

// Comprehensive categories mapping to singular Arabic format
const CATEGORIES = {
  "معلومات عامة": "شيء/معلومة عامة",
  "ثقافة عامة": "شيء/معلومة ثقافية",
  "تاريخ": "حدث أو شخصية تاريخية",
  "جغرافيا": "معلم أو منطقة جغرافية",
  "علوم": "مصطلح علمي",
  "فضاء": "جرم سماوي أو كوكب",
  "السعودية": "مدينة أو معلم أو شيء سعودي",
  "الخليج": "شيء أو معلم خليجي",
  "الدول": "دولة",
  "العواصم": "عاصمة",
  "الأعلام": "دولة يمثلها علم",
  "العملات": "عملة",
  "الإسلام": "مصطلح أو كلمة إسلامية",
  "القرآن": "كلمة أو سورة من القرآن الكريم",
  "الأنبياء": "اسم نبي",
  "الصحابة": "اسم صحابي",
  "السيارات": "ماركة أو اسم سيارة",
  "الحيوانات": "حيوان",
  "النباتات": "نبات أو شجرة",
  "الأكلات": "أكلة أو طعام",
  "المطاعم": "سلسلة مطاعم",
  "الشركات": "شركة شهيرة",
  "التقنية": "مصطلح تقني أو جهاز",
  "البرمجة": "لغة برمجة أو مصطلح برمجي",
  "الذكاء الاصطناعي": "تقنية أو مصطلح في الذكاء الاصطناعي",
  "كرة القدم": "لاعب أو نادٍ في كرة القدم",
  "الرياضة": "نوع رياضة أو مصطلح رياضي",
  "الدوري السعودي": "لاعب أو نادٍ في الدوري السعودي",
  "دوري الأبطال": "لاعب أو نادٍ في دوري أبطال أوروبا",
  "كأس العالم": "لاعب أو منتخب أو دولة استضافت كأس العالم",
  "الألعاب": "لعبة فيديو",
  "Minecraft": "بلوك أو وحش أو شيء في ماينكرافت",
  "Fortnite": "سلاح أو شخصية أو معلم في فورتنايت",
  "GTA": "شخصية أو سيارة أو مدينة في GTA",
  "Valorant": "عميل أو سلاح أو خريطة في فالورانت",
  "Roblox": "لعبة أو مصطلح في روبلوكس",
  "Call of Duty": "سلاح أو خريطة أو شخصية في كول أوف ديوتي",
  "الأنمي": "اسم شخصية أنمي",
  "Naruto": "شخصية من أنمي ناروتو",
  "One Piece": "شخصية من أنمي ون بيس",
  "Dragon Ball": "شخصية من أنمي دراغون بول",
  "Pokémon": "اسم بوكيمون",
  "Demon Slayer": "شخصية من قاتل الشياطين",
  "Attack on Titan": "شخصية من هجوم العمالقة",
  "الأفلام": "فيلم سينمائي",
  "المسلسلات": "مسلسل تلفزيوني",
  "Marvel": "شخصية من عالم مارفل",
  "DC": "شخصية من عالم دي سي",
  "الممثلين": "اسم ممثل",
  "المغنين": "اسم مغنٍ"
};

// Blacklist of impossible or extremely rare letters per category to ensure fairness (Prevent Impossible Questions)
const IMPOSSIBLE_LETTERS = {
  "الدول": ['ث', 'ذ', 'ظ', 'ض', 'خ', 'ش', 'ز', 'ط', 'غ', 'هـ', 'و', 'ي'],
  "الأعلام": ['ث', 'ذ', 'ظ', 'ض', 'خ', 'ش', 'ز', 'ط', 'غ', 'هـ', 'و', 'ي'],
  "العواصم": ['ث', 'ذ', 'ظ', 'ض', 'غ'],
  "السيارات": ['ث', 'ذ', 'ظ', 'ض', 'غ', 'خ', 'ح', 'ش'],
  "الحيوانات": ['ذ', 'ظ', 'ض', 'غ'],
  "النباتات": ['ث', 'ذ', 'ظ', 'ض', 'غ'],
  "الأنبياء": ['ب', 'ت', 'ث', 'ج', 'خ', 'ذ', 'ر', 'ز', 'ش', 'ص', 'ض', 'ط', 'ظ', 'غ', 'ف', 'ق', 'ك', 'ل', 'ن', 'و', 'ي'],
  "كرة القدم": ['ث', 'ذ', 'ظ', 'غ', 'ض'],
  "دوري الأبطال": ['ث', 'ذ', 'ظ', 'غ', 'ض'],
  "الدوري السعودي": ['ث', 'ذ', 'ظ', 'غ', 'ض'],
  "جغرافيا": ['ث', 'ذ', 'ظ', 'ض']
};

// Smart letter selector ensuring fair play
function getValidLetterForCategory(category) {
  const blacklist = IMPOSSIBLE_LETTERS[category] || [];
  const allowed = ARABIC_LETTERS.filter(l => !blacklist.includes(l));
  const list = allowed.length > 0 ? allowed : ARABIC_LETTERS;
  return list[Math.floor(Math.random() * list.length)];
}

// Random feedback helpers for user engagement
function getRandomSuccessMessage() {
  const messages = [
    "⚡ إجابة خاطفة!",
    "🔥 ممتاز!",
    "👑 إجابة احترافية!",
    "🚀 سرعة رائعة!",
    "🌟 رائع جداً!",
    "🎯 أصبت الهدف ببراعة!"
  ];
  return messages[Math.floor(Math.random() * messages.length)];
}

function getRandomFailMessage(type) {
  if (type === 'duplicate') {
    return "❌ تم استخدام هذه الإجابة مسبقاً.";
  }
  const generalFailures = [
    "❌ هذه الكلمة لا تنتمي إلى هذا التصنيف.",
    "❌ الكلمة غير مطابقة لشروط التحدي.",
    "❌ إجابة غير دقيقة.",
    "❌ لم يتم العثور على الكلمة في المعجم."
  ];
  return generalFailures[Math.floor(Math.random() * generalFailures.length)];
}


// Helper: Generate a unique room code
function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 5; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

// Helper: Get difficulty multiplier/points
function getBasePoints(difficulty) {
  switch (difficulty) {
    case 'easy': return 1;
    case 'medium': return 2;
    case 'hard': return 5;
    case 'expert': return 10;
    default: return 2;
  }
}

// Helper: Add log
function addLog(room, message) {
  const time = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  room.logs.unshift({ time, message });
  if (room.logs.length > 30) room.logs.pop();
}

// Sync room state to clients
function getRoomSyncData(room) {
  return {
    code: room.code,
    name: room.name,
    state: room.state,
    settings: {
      maxPlayers: room.settings.maxPlayers,
      rounds: room.settings.rounds,
      pointsToWin: room.settings.pointsToWin,
      answerTime: room.settings.answerTime,
      difficulty: room.settings.difficulty,
      categories: room.settings.categories,
      hasPassword: !!room.password
    },
    players: room.players.map(p => ({
      id: p.id,
      name: p.name,
      score: p.score,
      coins: p.coins,
      isHost: p.isHost,
      team: p.team,
      frozenUntil: p.frozenUntil || 0
    })),
    currentRound: room.currentRound,
    activePlayerIndex: room.activePlayerIndex,
    currentQuestion: room.currentQuestion,
    buzzedPlayerId: room.buzzedPlayerId,
    buzzSecondsLeft: room.buzzSecondsLeft,
    answerSecondsLeft: room.answerSecondsLeft,
    logs: room.logs,
    chat: room.chat.slice(-20) // send last 20 chat msgs
  };
}

io.on('connection', (socket) => {
  console.log(`User connected: ${socket.id}`);

  // Create or join room
  socket.on('join-room', ({ nickname, roomCode, roomName, password, mode }) => {
    let code = roomCode ? roomCode.toUpperCase().trim() : '';
    let isCreating = !code;

    if (isCreating) {
      code = generateRoomCode();
      while (rooms.has(code)) {
        code = generateRoomCode();
      }
    }

    if (!isCreating && !rooms.has(code)) {
      socket.emit('error-msg', 'الغرفة غير موجودة! تأكد من الرمز.');
      return;
    }

    let room;
    if (isCreating) {
      room = {
        code,
        name: roomName ? roomName.trim() : `غرفة ${nickname}`,
        password: password ? password.trim() : '',
        players: [],
        state: 'lobby',
        settings: {
          maxPlayers: 8,
          rounds: 5,
          pointsToWin: 15,
          answerTime: 10,
          difficulty: 'medium',
          categories: ["معلومات عامة", "جغرافيا", "الدول", "الحيوانات", "الأكلات"]
        },
        currentRound: 1,
        activePlayerIndex: 0,
        currentQuestion: null,
        buzzedPlayerId: null,
        buzzTimerInterval: null,
        buzzSecondsLeft: 0,
        answerTimerInterval: null,
        answerSecondsLeft: 0,
        logs: [],
        chat: [],
        alreadyAnswered: [],
        buzzedFailedPlayers: new Set() // Tracks players who buzzed incorrectly for the current question
      };
      rooms.set(code, room);
    } else {
      room = rooms.get(code);
      // Check password if set
      if (room.password && room.password !== password) {
        socket.emit('error-msg', 'كلمة مرور الغرفة خاطئة!');
        return;
      }
      // Check player limit
      if (room.players.length >= room.settings.maxPlayers) {
        socket.emit('error-msg', 'الغرفة ممتلئة!');
        return;
      }
    }

    const isHost = room.players.length === 0;
    // Assign team dynamically if team mode
    const team = room.players.length % 2 === 0 ? 'A' : 'B';

    const newPlayer = {
      id: socket.id,
      name: nickname.trim(),
      score: 0,
      coins: 0,
      isHost,
      team,
      frozenUntil: 0
    };

    room.players.push(newPlayer);
    socket.join(code);
    socket.roomCode = code;
    socket.nickname = nickname;

    addLog(room, `انضم اللاعب ${nickname} إلى الغرفة.`);
    io.to(code).emit('room-update', getRoomSyncData(room));
  });

  // Host updates settings
  socket.on('update-settings', (settings) => {
    const room = rooms.get(socket.roomCode);
    if (!room) return;
    const player = room.players.find(p => p.id === socket.id);
    if (!player || !player.isHost) return;

    room.settings = { ...room.settings, ...settings };
    io.to(room.code).emit('room-update', getRoomSyncData(room));
  });

  // Chat message
  socket.on('send-chat-msg', (msg) => {
    const room = rooms.get(socket.roomCode);
    if (!room) return;
    const player = room.players.find(p => p.id === socket.id);
    if (!player) return;

    room.chat.push({
      sender: player.name,
      message: msg.trim()
    });
    io.to(room.code).emit('room-update', getRoomSyncData(room));
  });

  // Start game
  socket.on('start-game', () => {
    const room = rooms.get(socket.roomCode);
    if (!room) return;
    const player = room.players.find(p => p.id === socket.id);
    if (!player || !player.isHost) return;

    room.state = 'spinning';
    room.currentRound = 1;
    room.activePlayerIndex = 0;
    room.players.forEach(p => {
      p.score = 0;
    });
    room.logs = [];
    room.chat = [];
    room.currentQuestion = null;
    room.buzzedPlayerId = null;

    addLog(room, `🚀 بدأت المباراة! الدور الآن على اللاعب ${room.players[room.activePlayerIndex].name} لتدوير السهم.`);
    io.to(room.code).emit('room-update', getRoomSyncData(room));
  });

  // Stop spinning arrow — async to allow AI question generation
  socket.on('stop-arrow', async () => {
    const room = rooms.get(socket.roomCode);
    if (!room || room.state !== 'spinning') return;

    const activePlayer = room.players[room.activePlayerIndex];
    if (activePlayer.id !== socket.id) return; // Only active player can stop the spin

    // Pick a random category from host selections
    const availableCategories = room.settings.categories.length > 0 
      ? room.settings.categories 
      : ["معلومات عامة"];
    const category = availableCategories[Math.floor(Math.random() * availableCategories.length)];
    
    // Pick smart random letter (Preventing impossible questions like football club starting with ث)
    const letter = getValidLetterForCategory(category);

    // Determine special items effect
    const effects = ['normal', 'normal', 'normal', 'golden', 'rare', 'bomb', 'timeBoost', 'freeze', 'gift'];
    const effect = effects[Math.floor(Math.random() * effects.length)];

    let basePoints = getBasePoints(room.settings.difficulty);
    let points = basePoints;
    let effectText = 'سؤال عادي';

    if (effect === 'golden') {
      points *= 2;
      effectText = '⭐ سؤال ذهبي (نقاط مضاعفة!)';
    } else if (effect === 'rare') {
      points *= 3;
      effectText = '🔥 سؤال نادر (نقاط ثلاثية!)';
    } else if (effect === 'bomb') {
      effectText = '💣 قنبلة (خسارة نقطة عند الفشل أو عدم الإجابة!)';
    } else if (effect === 'timeBoost') {
      effectText = '⏱ زيادة الوقت (+5 ثوانٍ إضافية للحل!)';
    } else if (effect === 'freeze') {
      effectText = '❄ تجميد (اللاعبون الآخرون متفرجون بالكامل!)';
    } else if (effect === 'gift') {
      effectText = '🎁 جائزة عشوائية (عملات مضاعفة عند الحل!)';
    }

    // Notify all players that AI is generating a question (show loading state)
    io.to(room.code).emit('generating-question', { category, letter });

    // Generate AI question (or fallback to classic format if API fails)
    const generated = await groqHelper.generateQuestion(GROQ_API_KEY, letter, category, room.settings.difficulty);
    const questionText = generated.questionText;
    const expectedAnswer = generated.expectedAnswer; // null if fallback

    room.currentQuestion = {
      category,
      letter,
      effect,
      effectText,
      text: questionText,
      points,
      expectedAnswer,   // AI's expected answer (used in verification)
      isAiGenerated: generated.isAiGenerated
    };

    room.state = 'answering';
    room.buzzedFailedPlayers.clear();
    room.buzzedPlayerId = activePlayer.id; // Active player is the one answering

    // Sequential Logs
    addLog(room, `🎯 بدأت الجولة رقم ${room.currentRound}.`);
    addLog(room, `🌀 الفارس ${activePlayer.name} قام بتدوير السهم.`);
    addLog(room, `➡️ توقف السهم على تصنيف [${category}].`);
    addLog(room, `❓ ظهر السؤال: "${questionText}"`);
    if (generated.isAiGenerated) {
      addLog(room, `🤖 السؤال تم توليده بالذكاء الاصطناعي.`);
    }

    // Reward / Penalty Explanations Before Answer (Point 4)
    if (effect === 'golden') {
      addLog(room, `🎁 مكافأة السؤال الذهبي نشطة: إجابتك الصحيحة تمنحك ضعف النقاط! (+${points} نقطة).`);
    } else if (effect === 'rare') {
      addLog(room, `🎁 مكافأة السؤال النادر نشطة: إجابتك الصحيحة تمنحك ثلاثة أضعاف النقاط! (+${points} نقطة).`);
    } else if (effect === 'bomb') {
      addLog(room, `💣 عقوبة القنبلة نشطة: إذا فشلت في الإجابة أو انتهى وقتك ستخسر نقطة واحدة!`);
    } else if (effect === 'timeBoost') {
      addLog(room, `🎁 مكافأة زيادة الوقت نشطة: تم منحك +5 ثوانٍ إضافية لحل التحدي.`);
    } else if (effect === 'gift') {
      addLog(room, `🎁 مكافأة الجائزة نشطة: إجابتك الصحيحة تمنحك ثلاثة أضعاف العملات! (30 عملة).`);
    } else {
      addLog(room, `ℹ️ التحدي عادي بقيمة ${points} نقطة.`);
    }
    
    // Broadcast stop arrow event (with animation latency)
    io.to(room.code).emit('arrow-stopped', {
      category,
      letter,
      question: room.currentQuestion
    });

    // *** CRITICAL: Notify all clients of the state change so they switch to the question screen ***
    io.to(room.code).emit('room-update', getRoomSyncData(room));

    // Smart Difficulty System Timer (Point 7)
    let time = 15;
    if (room.settings.difficulty === 'easy') time = 25;
    else if (room.settings.difficulty === 'medium') time = 15;
    else if (room.settings.difficulty === 'hard') time = 10;
    else if (room.settings.difficulty === 'expert') time = 7;

    // Apply time boost if active
    if (room.currentQuestion.effect === 'timeBoost') {
      time += 5;
    }
    room.answerSecondsLeft = time;

    addLog(room, `⏳ بدأ عداد الوقت للإجابة (${time} ثانية).`);

    // Start Answer Timer directly (with short delay to allow wheel deceleration animation)
    setTimeout(() => startAnswerTimer(room), 1500);
  });

  // Buzzer pressed
  socket.on('buzz', () => {
    const room = rooms.get(socket.roomCode);
    if (!room || room.state !== 'buzzing') return;

    const player = room.players.find(p => p.id === socket.id);
    if (!player) return;

    // Check if player already failed this question
    if (room.buzzedFailedPlayers.has(player.id)) {
      socket.emit('error-msg', 'لقد أخطأت بالفعل في هذا السؤال! لا يمكنك البزر مجدداً.');
      return;
    }

    // Check if player is frozen
    const now = Date.now();
    if (player.frozenUntil && player.frozenUntil > now) {
      socket.emit('error-msg', 'أنت متجمد حالياً! انتظر انتهاء التجميد.');
      return;
    }

    // Check if frozen by special item (freeze other players first 2 seconds)
    if (room.currentQuestion.effect === 'freeze') {
      const activePlayer = room.players[room.activePlayerIndex];
      // If NOT active player's team and within first 2.5 seconds of buzzing
      if (activePlayer.id !== player.id && room.buzzSecondsLeft > 7.5) {
        socket.emit('error-msg', '❄ اللاعب الآخر قام بتجميدك لثوانٍ! لا يمكنك البزر الآن.');
        return;
      }
    }

    // Clear buzz timer
    clearInterval(room.buzzTimerInterval);

    room.buzzedPlayerId = player.id;
    room.state = 'answering';
    
    // Base answer timer
    let time = room.settings.answerTime;
    if (room.currentQuestion.effect === 'timeBoost') {
      time += 5; // extra 5 seconds
    }
    room.answerSecondsLeft = time;

    addLog(room, `🚨 ضغط ${player.name} البزر! جاري التفكير للإجابة...`);
    io.to(room.code).emit('room-update', getRoomSyncData(room));
    io.to(room.code).emit('trigger-effect', { type: 'buzz', playerId: player.id });

    // Start Answer Timer
    startAnswerTimer(room);
  });

  // Submit Answer
  socket.on('submit-answer', async (answer) => {
    const room = rooms.get(socket.roomCode);
    if (!room || room.state !== 'answering') return;
    if (room.buzzedPlayerId !== socket.id) return;

    const player = room.players.find(p => p.id === socket.id);
    if (!player) return;

    // Stop timer immediately
    clearInterval(room.answerTimerInterval);

    const cleanAnswer = groqHelper.cleanArabicWord(answer);
    
    addLog(room, `✍️ الفارس ${player.name} قدم إجابته: "${answer}"`);

    // 1. Prevent duplicate answers in the same round
    if (room.alreadyAnswered.includes(cleanAnswer)) {
      const failMsg = getRandomFailMessage('duplicate');
      addLog(room, `${failMsg} (الكلمة "${answer}" تم استخدامها بالفعل في هذه الجولة).`);
      io.to(room.code).emit('trigger-effect', { type: 'fail', playerId: player.id });
      handleIncorrectAnswer(room, player);
      return;
    }

    // 2. Smart Validation:
    // If AI generated a question with a known expectedAnswer, check it first.
    // Otherwise fallback to the category+letter verifyAnswer method.
    let result;
    const expectedAnswer = room.currentQuestion.expectedAnswer;

    if (expectedAnswer) {
      // Check if the player's answer matches the expected answer (fuzzy: normalized comparison)
      const isExactMatch = cleanAnswer === expectedAnswer;
      // Also allow partial match (answer contains the expected or vice versa, length > 3)
      const isPartialMatch = cleanAnswer.length > 2 && (
        expectedAnswer.includes(cleanAnswer) || cleanAnswer.includes(expectedAnswer)
      );

      if (isExactMatch || isPartialMatch) {
        result = {
          isValid: true,
          reason: `الإجابة تطابق الإجابة المتوقعة للسؤال.`,
          normalizedWord: room.currentQuestion.expectedAnswerRaw || answer
        };
      } else {
        // Still run AI check in case there's an alternative valid answer
        result = await groqHelper.verifyAnswer(
          GROQ_API_KEY,
          answer,
          room.currentQuestion.letter,
          room.currentQuestion.category,
          room.settings.difficulty
        );
        // If AI says valid but doesn't match expected, accept but note it
        if (result.isValid) {
          result.reason = `إجابة صحيحة وتنتمي للتصنيف. (${result.reason})`;
        }
      }
    } else {
      // No expectedAnswer (classic format fallback): use AI letter+category verification
      result = await groqHelper.verifyAnswer(
        GROQ_API_KEY,
        answer,
        room.currentQuestion.letter,
        room.currentQuestion.category,
        room.settings.difficulty
      );
    }

    if (result.isValid) {
      // Award Points
      let pointsWon = room.currentQuestion.points;
      player.score += pointsWon;
      
      // Coins award
      let coinsWon = 10;
      if (room.currentQuestion.effect === 'gift') {
        coinsWon = 30; // triple coins
      }
      player.coins += coinsWon;

      room.alreadyAnswered.push(cleanAnswer);
      
      // Random success message variation (Point 5)
      const successMsg = getRandomSuccessMessage();
      addLog(room, `${successMsg} (${player.name}: "${result.normalizedWord}" - ${result.reason})`);
      
      // Detailed reward explanation after answer (Point 4)
      if (room.currentQuestion.effect === 'gift') {
        addLog(room, `🎁 تم تفعيل مكافأة الجائزة! حصل ${player.name} على عملات مضاعفة (+${coinsWon} عملة).`);
      } else if (room.currentQuestion.effect === 'golden') {
        addLog(room, `🎁 تم تفعيل مكافأة السؤال الذهبي! حصل ${player.name} على نقاط مضاعفة (+${pointsWon} نقطة).`);
      } else if (room.currentQuestion.effect === 'rare') {
        addLog(room, `🎁 تم تفعيل مكافأة السؤال النادر! حصل ${player.name} على نقاط ثلاثية (+${pointsWon} نقطة).`);
      } else {
        addLog(room, `📊 تم إضافة +${pointsWon} نقطة و+${coinsWon} عملة لـ ${player.name}.`);
      }

      addLog(room, `📈 مجموع النقاط الحالي للفارس ${player.name}: ${player.score} نقطة.`);
      io.to(room.code).emit('trigger-effect', { type: 'success', playerId: player.id });

      endQuestionRound(room);
    } else {
      // Random failure message variation (Point 5)
      const failMsg = getRandomFailMessage('incorrect');
      addLog(room, `${failMsg} (إجابة ${player.name}: "${answer}" - ${result.reason})`);
      io.to(room.code).emit('trigger-effect', { type: 'fail', playerId: player.id });
      handleIncorrectAnswer(room, player);
    }
  });

  // Restart Lobby
  socket.on('restart-lobby', () => {
    const room = rooms.get(socket.roomCode);
    if (!room) return;
    const player = room.players.find(p => p.id === socket.id);
    if (!player || !player.isHost) return;

    clearInterval(room.buzzTimerInterval);
    clearInterval(room.answerTimerInterval);

    room.state = 'lobby';
    room.currentQuestion = null;
    room.buzzedPlayerId = null;
    room.alreadyAnswered = [];
    room.logs = [];
    room.chat = [];

    addLog(room, `أعاد المضيف الجميع لصالة الانتظار.`);
    io.to(room.code).emit('room-update', getRoomSyncData(room));
  });

  // Disconnect
  socket.on('disconnect', () => {
    console.log(`User disconnected: ${socket.id}`);
    const room = rooms.get(socket.roomCode);
    if (!room) return;

    const playerIndex = room.players.findIndex(p => p.id === socket.id);
    if (playerIndex !== -1) {
      const player = room.players[playerIndex];
      room.players.splice(playerIndex, 1);
      addLog(room, `غادر اللاعب ${player.name} الغرفة.`);

      if (room.players.length === 0) {
        clearInterval(room.buzzTimerInterval);
        clearInterval(room.answerTimerInterval);
        rooms.delete(room.code);
        return;
      }

      // Reassign host if host left
      if (player.isHost) {
        room.players[0].isHost = true;
        addLog(room, `انتقلت صلاحيات المضيف إلى اللاعب ${room.players[0].name}.`);
      }

      // Handle disconnect during active turn/answering
      if (room.state === 'answering' && room.buzzedPlayerId === player.id) {
        clearInterval(room.answerTimerInterval);
        endQuestionRound(room);
      }

      if (room.state === 'spinning' && room.activePlayerIndex >= room.players.length) {
        room.activePlayerIndex = 0;
      }

      io.to(room.code).emit('room-update', getRoomSyncData(room));
    }
  });
});

// Helper: Handle incorrect answers
function handleIncorrectAnswer(room, player) {
  // Bomb penalty
  if (room.currentQuestion.effect === 'bomb') {
    player.score = Math.max(0, player.score - 1);
    addLog(room, `💣 انفجرت القنبلة! خسر الفارس ${player.name} نقطة واحدة من رصيده (-1 نقطة).`);
  }

  addLog(room, `📈 مجموع النقاط الحالي للفارس ${player.name}: ${player.score} نقطة.`);
  // Immediately rotate turns as we do not have buzzing/stealing anymore
  endQuestionRound(room);
}

// Helper: Start buzz phase timer
function startBuzzTimer(room) {
  clearInterval(room.buzzTimerInterval);
  // Reset seconds to 10 if new question, or resume previous time
  if (room.buzzSecondsLeft <= 0) {
    room.buzzSecondsLeft = 10;
  }

  room.buzzTimerInterval = setInterval(() => {
    room.buzzSecondsLeft -= 0.5; // Decrement every half second for smooth animations

    if (room.buzzSecondsLeft <= 0) {
      clearInterval(room.buzzTimerInterval);
      addLog(room, `⏳ انتهى وقت البزر ولم يجب أحد على السؤال.`);
      
      // Bomb penalty for active player if normal or bomb and active player fails to answer/buzz
      if (room.currentQuestion.effect === 'bomb') {
        const activePlayer = room.players[room.activePlayerIndex];
        activePlayer.score = Math.max(0, activePlayer.score - 1);
        addLog(room, `💣 انفجرت القنبلة وخسر ${activePlayer.name} نقطة لعدم تمكن الغرفة من الحل.`);
      }

      endQuestionRound(room);
    } else {
      // Sync tick
      io.to(room.code).emit('buzz-tick', room.buzzSecondsLeft);
    }
  }, 500);
}

// Helper: Start answering timer
function startAnswerTimer(room) {
  clearInterval(room.answerTimerInterval);

  room.answerTimerInterval = setInterval(() => {
    room.answerSecondsLeft--;

    if (room.answerSecondsLeft <= 0) {
      clearInterval(room.answerTimerInterval);
      
      const failedPlayer = room.players.find(p => p.id === room.buzzedPlayerId);
      addLog(room, `⏳ انتهى الوقت! لم يتمكن الفارس ${failedPlayer ? failedPlayer.name : '؟'} من تقديم الإجابة في الوقت المحدد.`);
      
      if (failedPlayer) {
        io.to(room.code).emit('trigger-effect', { type: 'fail', playerId: failedPlayer.id });
        handleIncorrectAnswer(room, failedPlayer);
      }
    } else {
      io.to(room.code).emit('answer-tick', room.answerSecondsLeft);
    }
  }, 1000);
}

// Helper: Ends the question round and rotates turns
function endQuestionRound(room) {
  room.buzzedPlayerId = null;
  room.buzzSecondsLeft = 0;

  // Check victory condition
  const reachedScorePlayer = room.players.find(p => p.score >= room.settings.pointsToWin);
  
  if (reachedScorePlayer) {
    room.state = 'gameover';
    addLog(room, `🏆 فاز اللاعب ${reachedScorePlayer.name} بالمباراة لوصوله للنقاط المطلوبة (${reachedScorePlayer.score} نقطة)!`);
    io.to(room.code).emit('room-update', getRoomSyncData(room));
    return;
  }

  // Rotate turn index
  room.activePlayerIndex = (room.activePlayerIndex + 1) % room.players.length;

  // Increment round counter if we finished a full cycle of players
  if (room.activePlayerIndex === 0) {
    room.currentRound++;
  }

  // Check round limit
  if (room.currentRound > room.settings.rounds) {
    room.state = 'gameover';
    addLog(room, `🏁 انتهت جميع الجولات! الفائز بأعلى نقاط هو اللاعب الأفضل.`);
    io.to(room.code).emit('room-update', getRoomSyncData(room));
    return;
  }

  // Switch back to spinning state
  room.state = 'spinning';
  addLog(room, `➡️ انتقل الدور للفارس التالي: ${room.players[room.activePlayerIndex].name}.`);
  addLog(room, `🎯 بدأت الجولة رقم ${room.currentRound}.`);
  addLog(room, `🌀 الفارس ${room.players[room.activePlayerIndex].name} يستعد لتدوير السهم...`);
  io.to(room.code).emit('room-update', getRoomSyncData(room));
}

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
