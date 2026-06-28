// Connect to Socket.io server
const socket = io();

// Client Cache States
let myId = null;
let currentRoom = null;
let isMyTurn = false;
let isHost = false;
let speechRecognizer = null;
let isListening = false;
let playerProfile = null;

// Categories list for dynamic generation
const AVAILABLE_CATEGORIES = [
  "معلومات عامة", "ثقافة عامة", "تاريخ", "جغرافيا", "علوم", "فضاء", 
  "السعودية", "الخليج", "الدول", "العواصم", "الأعلام", "العملات", 
  "الإسلام", "القرآن", "الأنبياء", "الصحابة", "السيارات", "الحيوانات", 
  "النباتات", "الأكلات", "المطاعم", "الشركات", "التقنية", "البرمجة", 
  "الذكاء الاصطناعي", "كرة القدم", "الرياضة", "الدوري السعودي", 
  "دوري الأبطال", "كأس العالم", "الألعاب", "Minecraft", "Fortnite", 
  "GTA", "Valorant", "Roblox", "Call of Duty", "الأنمي", "Naruto", 
  "One Piece", "Dragon Ball", "Pokémon", "Demon Slayer", "Attack on Titan", 
  "الأفلام", "المسلسلات", "Marvel", "DC", "الممثلين", "المغنين"
];

// Cosmetics Inventory Database
const SHOP_ITEMS = {
  arrows: [
    { id: 'cyan', title: 'سهم نيون سيان', cost: 0, preview: '🎯' },
    { id: 'purple', title: 'سهم نيون بنفسجي', cost: 100, preview: '🎯' },
    { id: 'gold', title: 'سهم ذهبي متوهج', cost: 300, preview: '👑' },
    { id: 'pink', title: 'سهم نيون وردي', cost: 500, preview: '🔥' }
  ],
  frames: [
    { id: 'none', title: 'بدون إطار', cost: 0, preview: '👤' },
    { id: 'neon-cyan', title: 'إطار سيان مضيء', cost: 200, preview: '🩵' },
    { id: 'neon-purple', title: 'إطار بنفسجي ملكي', cost: 400, preview: '💜' },
    { id: 'neon-gold', title: 'إطار ذهبي أسطوري', cost: 800, preview: '💛' }
  ],
  backgrounds: [
    { id: 'none', title: 'مظهر افتراضي', cost: 0, preview: '🌌' },
    { id: 'space', title: 'الخلفية الكونية', cost: 200, preview: '🌌' },
    { id: 'matrix', title: 'الخلفية الرقمية', cost: 400, preview: '💚' },
    { id: 'magma', title: 'الخلفية البركانية', cost: 600, preview: '❤️' }
  ]
};

// ==========================================================================
// AUDIO SYNTHESIZER (Web Audio API)
// ==========================================================================
const AudioSynth = {
  ctx: null,

  init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  },

  playClick() {
    this.init();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(600, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(150, this.ctx.currentTime + 0.1);
    gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.1);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.1);
  },

  playTick() {
    this.init();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1000, this.ctx.currentTime);
    gain.gain.setValueAtTime(0.05, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.05);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.05);
  },

  playBuzz() {
    this.init();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, this.ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(880, this.ctx.currentTime + 0.2);
    gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.25);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.25);
  },

  playSuccess() {
    this.init();
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6 arpeggio
    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.08);
      gain.gain.setValueAtTime(0.1, now + idx * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.2);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.2);
    });
  },

  playFail() {
    this.init();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(130, this.ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(60, this.ctx.currentTime + 0.35);
    gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.001, this.ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.35);
  },

  playSpin() {
    this.init();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(400, this.ctx.currentTime);
    gain.gain.setValueAtTime(0.05, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.06);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.06);
  }
};

// ==========================================================================
// DOM ELEMENTS
// ==========================================================================
const DOM = {
  screens: {
    entry: document.getElementById('screen-entry'),
    lobby: document.getElementById('screen-lobby'),
    game: document.getElementById('screen-game'),
    gameover: document.getElementById('screen-gameover')
  },
  // Entry Screen
  nickname: document.getElementById('input-nickname'),
  tabCreate: document.getElementById('tab-create'),
  tabJoin: document.getElementById('tab-join'),
  paneCreate: document.getElementById('tab-content-create'),
  paneJoin: document.getElementById('tab-content-join'),
  createName: document.getElementById('input-create-name'),
  createPassword: document.getElementById('input-create-password'),
  joinCode: document.getElementById('input-join-code'),
  joinPassword: document.getElementById('input-join-password'),
  btnCreateRoom: document.getElementById('btn-create-room'),
  btnJoinRoom: document.getElementById('btn-join-room'),

  // Lobby Screen
  lobbyRoomTitle: document.getElementById('lobby-room-title'),
  labelRoomCode: document.getElementById('label-room-code'),
  btnCopyLink: document.getElementById('btn-copy-link'),
  playerCount: document.getElementById('player-count'),
  lobbyPlayersList: document.getElementById('lobby-players-list'),
  btnStartGame: document.getElementById('btn-start-game'),

  // Chat
  lobbyChatBox: document.getElementById('lobby-chat-box'),
  inputChatMsg: document.getElementById('input-chat-msg'),
  btnSendChat: document.getElementById('btn-send-chat'),

  // Lobby tab panels
  navBtnSettings: document.getElementById('nav-btn-settings'),
  navBtnProfile: document.getElementById('nav-btn-profile'),
  navBtnShop: document.getElementById('nav-btn-shop'),
  panelSettings: document.getElementById('panel-settings'),
  panelProfile: document.getElementById('panel-profile'),
  panelShop: document.getElementById('panel-shop'),

  // Settings
  settingAnswerTime: document.getElementById('setting-answer-time'),
  displayAnswerTime: document.getElementById('display-answer-time'),
  settingRounds: document.getElementById('setting-rounds'),
  displayRounds: document.getElementById('display-rounds'),
  settingPointsToWin: document.getElementById('setting-points-to-win'),
  displayPointsToWin: document.getElementById('display-points-to-win'),
  settingDifficulty: document.getElementById('setting-difficulty'),
  categoriesCheckboxList: document.getElementById('categories-checkbox-list'),
  btnSelectAllCats: document.getElementById('btn-select-all-cats'),
  btnClearAllCats: document.getElementById('btn-clear-all-cats'),

  // Profile View
  profileName: document.getElementById('profile-name'),
  profileAvatarFrame: document.getElementById('profile-avatar-frame'),
  profileAvatarChar: document.getElementById('profile-avatar-char'),
  profileLevel: document.getElementById('profile-level'),
  profileXpBar: document.getElementById('profile-xp-bar'),
  profileXpCurrent: document.getElementById('profile-xp-current'),
  profileXpNext: document.getElementById('profile-xp-next'),
  profileWins: document.getElementById('profile-wins'),
  profileGames: document.getElementById('profile-games'),
  profileCoinsDisplay: document.getElementById('profile-coins-display'),
  achievementsList: document.getElementById('achievements-list'),

  // Shop View
  shopUserCoins: document.getElementById('shop-user-coins'),
  shopArrowsList: document.getElementById('shop-arrows-list'),
  shopFramesList: document.getElementById('shop-frames-list'),
  shopBgList: document.getElementById('shop-bg-list'),

  // Gameplay Screen
  gameCurrentRound: document.getElementById('game-current-round'),
  gamePointsTarget: document.getElementById('game-points-target'),
  gameActiveTurnName: document.getElementById('game-active-turn-name'),
  btnQuitGame: document.getElementById('btn-quit-game'),
  gameScoreboard: document.getElementById('game-scoreboard'),
  gameLogs: document.getElementById('game-logs'),

  // Game Stages
  stageSpinning: document.getElementById('stage-spinning'),
  stageBuzzing: document.getElementById('stage-buzzing'),
  stageAnswering: document.getElementById('stage-answering'),

  // Spinning Stage
  wheelPointer: document.getElementById('wheel-pointer'),
  wheelCanvas: document.getElementById('wheel-canvas'),
  btnStopArrow: document.getElementById('btn-stop-arrow'),

  // Buzzing Stage
  questionText: document.getElementById('question-text'),
  questionEffectBadge: document.getElementById('question-effect-badge'),
  buzzerProgress: document.getElementById('buzzer-progress'),
  buzzerTimerText: document.getElementById('buzzer-timer-text'),
  btnBuzz: document.getElementById('btn-buzz'),

  // Answering Stage
  answeringPlayerName: document.getElementById('answering-player-name'),
  answerCountdown: document.getElementById('answer-countdown'),
  inputAnswerText: document.getElementById('input-answer-text'),
  btnMicAnswer: document.getElementById('btn-mic-answer'),
  voiceWave: document.getElementById('voice-wave'),
  voiceStatus: document.getElementById('voice-status'),
  btnSubmitAnswer: document.getElementById('btn-submit-answer'),
  answeringQuestionText: document.getElementById('answering-question-text'),
  answeringEffectBadge: document.getElementById('answering-effect-badge'),
  activeAnsweringForm: document.getElementById('active-answering-form'),
  spectatorAnsweringBlock: document.getElementById('spectator-answering-block'),
  spectatorActivePlayerName: document.getElementById('spectator-active-player-name'),

  // Gameover Screen
  gameoverReason: document.getElementById('gameover-reason'),
  gameoverStandings: document.getElementById('gameover-standings-list'),
  btnRestartGame: document.getElementById('btn-restart-game'),

  // Question Modal Overlay
  questionModal: document.getElementById('question-modal-overlay'),
  modalEffectBadge: document.getElementById('modal-effect-badge'),
  modalLetterBadge: document.getElementById('modal-letter-badge'),
  modalQuestionText: document.getElementById('modal-question-text'),
  modalAnswererName: document.getElementById('modal-answerer-name'),
  modalCountdownText: document.getElementById('modal-countdown-text'),
  modalAnswerForm: document.getElementById('modal-answer-form'),
  modalSpectatorMsg: document.getElementById('modal-spectator-msg'),
  modalAnswerInput: document.getElementById('modal-answer-input'),
  modalBtnMic: document.getElementById('modal-btn-mic'),
  modalBtnSubmit: document.getElementById('modal-btn-submit'),

  answeringLetterBadge: document.getElementById('answering-letter-badge'),

  toastContainer: document.getElementById('toast-container')
};

// ==========================================================================
// LOCAL STORAGE ACCOUNT & SHOP LOGIC
// ==========================================================================
function initPlayerProfile() {
  const localData = localStorage.getItem('ai_speed_profile');
  if (localData) {
    playerProfile = JSON.parse(localData);
  } else {
    playerProfile = {
      level: 1,
      xp: 0,
      wins: 0,
      games: 0,
      coins: 100, // starting balance
      equippedArrow: 'cyan',
      equippedFrame: 'none',
      equippedBackground: 'none',
      purchasedItems: ['arrow-cyan', 'frame-none', 'bg-none']
    };
    saveProfile();
  }
}

function saveProfile() {
  localStorage.setItem('ai_speed_profile', JSON.stringify(playerProfile));
  updateProfileUI();
}

function updateProfileUI() {
  if (!playerProfile) return;

  // Header display and profile inputs
  DOM.profileName.innerText = DOM.nickname.value || 'لاعب';
  DOM.profileLevel.innerText = playerProfile.level;
  
  const nextLevelXP = playerProfile.level * 100;
  const xpPct = Math.min(100, (playerProfile.xp / nextLevelXP) * 100);
  DOM.profileXpBar.style.width = `${xpPct}%`;
  DOM.profileXpCurrent.innerText = playerProfile.xp;
  DOM.profileXpNext.innerText = nextLevelXP;

  DOM.profileWins.innerText = playerProfile.wins;
  DOM.profileGames.innerText = playerProfile.games;
  DOM.profileCoinsDisplay.innerText = playerProfile.coins;
  DOM.shopUserCoins.innerText = playerProfile.coins;

  DOM.profileAvatarChar.innerText = (DOM.nickname.value || '؟').charAt(0);

  // Apply cosmetics frame styling
  DOM.profileAvatarFrame.className = 'profile-avatar-display';
  if (playerProfile.equippedFrame !== 'none') {
    DOM.profileAvatarFrame.classList.add(`frame-${playerProfile.equippedFrame}`);
  }

  // Apply profile background styling
  const pCard = document.querySelector('.profile-card');
  if (pCard) {
    pCard.className = 'profile-card';
    if (playerProfile.equippedBackground !== 'none') {
      pCard.classList.add(`bg-${playerProfile.equippedBackground}`);
    }
  }

  // Set equipped arrow visual on gameplay canvas pointer
  DOM.wheelPointer.className = 'arrow-indicator';
  DOM.wheelPointer.classList.add(`neon-arrow-${playerProfile.equippedArrow}`);

  renderShopItems();
  renderAchievements();
}

// Achievements list
const ACHIEVEMENTS = [
  { id: 'first_win', name: 'البداية الذهبية 🏆', desc: 'حقق أول انتصار لك في اللعبة', icon: '🏆', check: (p) => p.wins >= 1 },
  { id: 'veteran', name: 'اللاعب المتمرس 🎖️', desc: 'لعبت 10 مباريات كاملة', icon: '🎖️', check: (p) => p.games >= 10 },
  { id: 'rich', name: 'التاجر الغني 🪙', desc: 'جمعت 500 عملة ذهبية', icon: '💰', check: (p) => p.coins >= 500 },
  { id: 'level_5', name: 'العبقري الخبير ⭐', desc: 'وصلت للمستوى 5 في اللعبة', icon: '⭐', check: (p) => p.level >= 5 }
];

function renderAchievements() {
  DOM.achievementsList.innerHTML = '';
  ACHIEVEMENTS.forEach(ach => {
    const isUnlocked = ach.check(playerProfile);
    const badge = document.createElement('div');
    badge.className = `achievement-badge ${isUnlocked ? 'unlocked' : ''}`;
    badge.innerText = ach.icon;
    badge.title = `${ach.name}: ${ach.desc} (${isUnlocked ? 'مفتوح' : 'مغلق'})`;
    DOM.achievementsList.appendChild(badge);
  });
}

function renderShopItems() {
  // Render Arrows
  renderShopCategory(SHOP_ITEMS.arrows, 'arrow', playerProfile.equippedArrow, DOM.shopArrowsList);
  // Render Frames
  renderShopCategory(SHOP_ITEMS.frames, 'frame', playerProfile.equippedFrame, DOM.shopFramesList);
  // Render Backgrounds
  renderShopCategory(SHOP_ITEMS.backgrounds, 'bg', playerProfile.equippedBackground, DOM.shopBgList);
}

function renderShopCategory(itemsList, type, equippedId, parentElement) {
  parentElement.innerHTML = '';
  itemsList.forEach(item => {
    const itemIdString = `${type}-${item.id}`;
    const isPurchased = playerProfile.purchasedItems.includes(itemIdString);
    const isEquipped = equippedId === item.id;

    const card = document.createElement('div');
    card.className = 'shop-item-card';

    let actionBtnHtml = '';
    if (isEquipped) {
      actionBtnHtml = `<button class="shop-item-btn active" disabled>مفعّل ✅</button>`;
    } else if (isPurchased) {
      actionBtnHtml = `<button class="shop-item-btn equip" onclick="equipCosmetic('${type}', '${item.id}')">تفعيل</button>`;
    } else {
      actionBtnHtml = `<button class="shop-item-btn buy" onclick="buyCosmetic('${type}', '${item.id}', ${item.cost})">${item.cost} 🪙</button>`;
    }

    card.innerHTML = `
      <div class="shop-item-preview">${item.preview}</div>
      <div class="shop-item-title">${item.title}</div>
      <div class="shop-item-cost">${item.cost > 0 ? `${item.cost} عملة` : 'مجاني'}</div>
      ${actionBtnHtml}
    `;
    parentElement.appendChild(card);
  });
}

// Global Shop Helpers
window.buyCosmetic = function(type, id, cost) {
  AudioSynth.playClick();
  if (playerProfile.coins < cost) {
    showToast('رصيدك غير كافٍ من العملات الذهبية!', 'error');
    return;
  }
  playerProfile.coins -= cost;
  playerProfile.purchasedItems.push(`${type}-${id}`);
  saveProfile();
  showToast('تم الشراء بنجاح! يمكنك الآن تفعيله.', 'success');
};

window.equipCosmetic = function(type, id) {
  AudioSynth.playClick();
  if (type === 'arrow') playerProfile.equippedArrow = id;
  if (type === 'frame') playerProfile.equippedFrame = id;
  if (type === 'bg') playerProfile.equippedBackground = id;
  saveProfile();
  showToast('تم تفعيل العنصر المختار بنجاح.', 'success');
};

// ==========================================================================
// TOAST NOTIFICATIONS
// ==========================================================================
function showToast(message, type = 'info') {
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.innerText = message;
  DOM.toastContainer.appendChild(toast);
  setTimeout(() => {
    toast.remove();
  }, 4000);
}

// ==========================================================================
// INITIAL SETUP & TABS SWITCHING
// ==========================================================================
window.addEventListener('DOMContentLoaded', () => {
  initPlayerProfile();

  // Route URL queries if any
  const urlParams = new URLSearchParams(window.location.search);
  const roomQuery = urlParams.get('room');
  if (roomQuery) {
    DOM.joinCode.value = roomQuery.substring(0, 5).toUpperCase();
    DOM.tabJoin.click();
    showToast('تم إدخال رمز الغرفة تلقائياً من الرابط!', 'success');
  }

  // Pre-fill nickname
  const storedNickname = localStorage.getItem('ai_speed_nickname');
  if (storedNickname) {
    DOM.nickname.value = storedNickname;
    updateProfileUI();
  }

  // Event sound trigger
  document.querySelectorAll('button').forEach(b => {
    b.addEventListener('click', () => AudioSynth.playClick());
  });

  // Dynamic Categories UI Checklist
  renderCategoriesChecklist();
});

// Setup socket id
socket.on('connect', () => {
  myId = socket.id;
});

// Category checklist generation
function renderCategoriesChecklist() {
  DOM.categoriesCheckboxList.innerHTML = '';
  AVAILABLE_CATEGORIES.forEach(cat => {
    const label = document.createElement('label');
    label.className = 'category-checkbox-item';
    
    // We check some default ones
    const isDefault = ["معلومات عامة", "جغرافيا", "الدول", "الحيوانات", "الأكلات"].includes(cat);
    
    label.innerHTML = `
      <input type="checkbox" value="${cat}" ${isDefault ? 'checked' : ''}>
      <span>${cat}</span>
    `;

    // Only host triggers settings update
    label.querySelector('input').addEventListener('change', () => {
      if (!isHost) return;
      emitHostSettings();
    });

    DOM.categoriesCheckboxList.appendChild(label);
  });
}

// Tab Switching Entry
DOM.tabCreate.addEventListener('click', () => {
  DOM.tabCreate.classList.add('active');
  DOM.tabJoin.classList.remove('active');
  DOM.paneCreate.classList.add('active');
  DOM.paneJoin.classList.remove('active');
});

DOM.tabJoin.addEventListener('click', () => {
  DOM.tabJoin.classList.add('active');
  DOM.tabCreate.classList.remove('active');
  DOM.paneJoin.classList.add('active');
  DOM.paneCreate.classList.remove('active');
});

// Tab Switching Lobby Navigation
const lobbyTabButtons = [DOM.navBtnSettings, DOM.navBtnProfile, DOM.navBtnShop];
const lobbyTabPanels = [DOM.panelSettings, DOM.panelProfile, DOM.panelShop];

lobbyTabButtons.forEach((btn, idx) => {
  btn.addEventListener('click', () => {
    AudioSynth.playClick();
    lobbyTabButtons.forEach(b => b.classList.remove('active'));
    lobbyTabPanels.forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    lobbyTabPanels[idx].classList.add('active');
    updateProfileUI();
  });
});

// Host settings toggle selection helpers
DOM.btnSelectAllCats.addEventListener('click', () => {
  if (!isHost) return;
  DOM.categoriesCheckboxList.querySelectorAll('input').forEach(i => i.checked = true);
  emitHostSettings();
});

DOM.btnClearAllCats.addEventListener('click', () => {
  if (!isHost) return;
  DOM.categoriesCheckboxList.querySelectorAll('input').forEach(i => i.checked = false);
  emitHostSettings();
});

// ==========================================================================
// SOCKET CONNECTION & LOBBY LOGIC
// ==========================================================================
DOM.btnCreateRoom.addEventListener('click', () => {
  const nick = DOM.nickname.value.trim();
  const roomName = DOM.createName.value.trim();
  const pass = DOM.createPassword.value.trim();

  if (!nick) {
    showToast('يرجى إدخال اسم اللقب أولاً.', 'error');
    return;
  }

  localStorage.setItem('ai_speed_nickname', nick);
  socket.emit('join-room', {
    nickname: nick,
    roomName: roomName || `${nick} Room`,
    password: pass
  });
});

DOM.btnJoinRoom.addEventListener('click', () => {
  const nick = DOM.nickname.value.trim();
  const code = DOM.joinCode.value.trim().toUpperCase();
  const pass = DOM.joinPassword.value.trim();

  if (!nick) {
    showToast('يرجى إدخال اسم اللقب أولاً.', 'error');
    return;
  }
  if (!code || code.length !== 5) {
    showToast('يرجى كتابة رمز الغرفة المكون من 5 أحرف.', 'error');
    return;
  }

  localStorage.setItem('ai_speed_nickname', nick);
  socket.emit('join-room', {
    nickname: nick,
    roomCode: code,
    password: pass
  });
});

DOM.btnSendChat.addEventListener('click', sendChatMessage);
DOM.inputChatMsg.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') sendChatMessage();
});

function sendChatMessage() {
  const val = DOM.inputChatMsg.value.trim();
  if (val) {
    socket.emit('send-chat-msg', val);
    DOM.inputChatMsg.value = '';
  }
}

// Host emits settings updates
function emitHostSettings() {
  if (!isHost) return;

  // Compile selected categories
  const categoriesSelected = [];
  DOM.categoriesCheckboxList.querySelectorAll('input:checked').forEach(i => {
    categoriesSelected.push(i.value);
  });

  socket.emit('update-settings', {
    answerTime: parseInt(DOM.settingAnswerTime.value),
    rounds: parseInt(DOM.settingRounds.value),
    pointsToWin: parseInt(DOM.settingPointsToWin.value),
    difficulty: DOM.settingDifficulty.value,
    categories: categoriesSelected
  });
}

DOM.settingAnswerTime.addEventListener('input', () => {
  DOM.displayAnswerTime.innerText = `${DOM.settingAnswerTime.value} ثوانٍ`;
  emitHostSettings();
});
DOM.settingRounds.addEventListener('input', () => {
  DOM.displayRounds.innerText = `${DOM.settingRounds.value} جولات`;
  emitHostSettings();
});
DOM.settingPointsToWin.addEventListener('input', () => {
  DOM.displayPointsToWin.innerText = `${DOM.settingPointsToWin.value} نقطة`;
  emitHostSettings();
});
DOM.settingDifficulty.addEventListener('change', emitHostSettings);

DOM.btnStartGame.addEventListener('click', () => {
  socket.emit('start-game');
});

DOM.btnQuitGame.addEventListener('click', () => {
  if (confirm('هل أنت متأكد من رغبتك في مغادرة اللعبة؟')) {
    window.location.reload();
  }
});

DOM.btnCopyLink.addEventListener('click', () => {
  if (!currentRoom) return;
  const inviteUrl = `${window.location.origin}${window.location.pathname}?room=${currentRoom.code}`;
  navigator.clipboard.writeText(inviteUrl).then(() => {
    showToast('تم نسخ رابط الدعوة بنجاح! أرسله لأصدقائك.', 'success');
  }).catch(() => {
    showToast('فشل نسخ الرابط تلقائياً. انسخ الرمز يدوياً.', 'error');
  });
});

DOM.btnRestartGame.addEventListener('click', () => {
  socket.emit('restart-lobby');
});

// ==========================================================================
// DYNAMIC SPINNING WHEEL ENGINE (Canvas rendering)
// ==========================================================================
let wheelAngle = 0;
let isSpinningAnimation = false;
let spinSpeed = 0.15;
let animationFrameId = null;
let targetAngle = null;

function renderLobbyPlayers(room) {
  DOM.lobbyPlayersList.innerHTML = '';
  room.players.forEach(p => {
    const card = document.createElement('div');
    card.className = `player-lobby-card ${p.id === myId ? 'is-me' : ''}`;
    const initial = p.name ? p.name.charAt(0) : '؟';
    
    // Team styling indicator
    const teamClass = p.team === 'A' ? 'team-a-ring' : 'team-b-ring';

    card.innerHTML = `
      <div class="player-info-block">
        <div class="player-avatar-ring ${teamClass}">${initial}</div>
        <span>${p.name} ${p.id === myId ? '(أنت)' : ''}</span>
      </div>
      <div>
        ${p.isHost ? '<span class="badge-host">المضيف 👑</span>' : ''}
      </div>
    `;
    DOM.lobbyPlayersList.appendChild(card);
  });
}

function syncSettingsInputs(room) {
  // Lock inputs for non-hosts
  const inputs = [
    DOM.settingAnswerTime, DOM.settingRounds, DOM.settingPointsToWin,
    DOM.settingDifficulty, DOM.btnSelectAllCats, DOM.btnClearAllCats
  ];

  inputs.forEach(el => {
    if (isHost) {
      el.removeAttribute('disabled');
    } else {
      el.setAttribute('disabled', 'true');
    }
  });

  // Enable start button for host
  if (isHost && room.players.length >= 1) {
    DOM.btnStartGame.removeAttribute('disabled');
  } else {
    DOM.btnStartGame.setAttribute('disabled', 'true');
  }

  DOM.categoriesCheckboxList.querySelectorAll('input').forEach(i => {
    if (isHost) i.removeAttribute('disabled');
    else i.setAttribute('disabled', 'true');
  });

  // Set values from current state
  DOM.settingAnswerTime.value = room.settings.answerTime;
  DOM.displayAnswerTime.innerText = `${room.settings.answerTime} ثوانٍ`;

  DOM.settingRounds.value = room.settings.rounds;
  DOM.displayRounds.innerText = `${room.settings.rounds} جولات`;

  DOM.settingPointsToWin.value = room.settings.pointsToWin;
  DOM.displayPointsToWin.innerText = `${room.settings.pointsToWin} نقطة`;

  DOM.settingDifficulty.value = room.settings.difficulty;

  // Checkboxes sync
  DOM.categoriesCheckboxList.querySelectorAll('input').forEach(cb => {
    cb.checked = room.settings.categories.includes(cb.value);
  });
}

// Draw the canvas wheel
function drawWheel(angleOffset) {
  const canvas = DOM.wheelCanvas;
  const ctx = canvas.getContext('2d');
  const size = canvas.width;
  const center = size / 2;
  const radius = center - 15;

  ctx.clearRect(0, 0, size, size);

  const categories = currentRoom ? currentRoom.settings.categories : ["معلومات عامة"];
  const sliceAngle = (2 * Math.PI) / categories.length;

  categories.forEach((cat, idx) => {
    const startAngle = idx * sliceAngle + angleOffset;
    const endAngle = startAngle + sliceAngle;

    // Draw slice
    ctx.beginPath();
    ctx.moveTo(center, center);
    ctx.arc(center, center, radius, startAngle, endAngle);
    ctx.closePath();

    // Arabian leather & sand theme alternations
    ctx.fillStyle = idx % 2 === 0 
      ? '#2b1d0c' 
      : '#4a3319';
    ctx.fill();

    // Gold Border line
    ctx.strokeStyle = 'rgba(201, 168, 76, 0.4)';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Draw Category Text
    ctx.save();
    ctx.translate(center, center);
    ctx.rotate(startAngle + sliceAngle / 2);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f5e6c8'; // Warm parchment text
    ctx.font = 'bold 13px Amiri, Cairo';
    
    // Crop if text is too long
    let text = cat;
    if (text.length > 12) text = text.substring(0, 10) + '...';
    ctx.fillText(text, radius - 20, 0);
    ctx.restore();
  });

  // Draw Center Hub pin (wooden hub with golden trim)
  ctx.beginPath();
  ctx.arc(center, center, 25, 0, 2 * Math.PI);
  ctx.fillStyle = '#170f06';
  ctx.fill();
  ctx.strokeStyle = '#c9a84c'; // Gold border
  ctx.lineWidth = 3;
  ctx.stroke();

  // Gold dot in center
  ctx.beginPath();
  ctx.arc(center, center, 5, 0, 2 * Math.PI);
  ctx.fillStyle = '#c9a84c';
  ctx.fill();
}

// Animate Wheel Spinning Loop
function startWheelSpinningAnimation() {
  if (isSpinningAnimation) return;
  isSpinningAnimation = true;
  spinSpeed = 0.15;
  targetAngle = null;

  function animLoop() {
    if (!isSpinningAnimation) return;
    wheelAngle += spinSpeed;
    
    // Play clicking sound during spin
    if (Math.floor(wheelAngle * 5) % 3 === 0) {
      AudioSynth.playSpin();
    }

    drawWheel(wheelAngle);
    animationFrameId = requestAnimationFrame(animLoop);
  }
  animLoop();
}

// Animate Deceleration when stopping
function animateWheelStop(selectedCatName) {
  isSpinningAnimation = false;
  cancelAnimationFrame(animationFrameId);

  const categories = currentRoom.settings.categories;
  const sliceIdx = categories.indexOf(selectedCatName);
  if (sliceIdx === -1) return;

  const sliceAngle = (2 * Math.PI) / categories.length;
  
  // Calculate target angle to align selected slice at the top (angle: -Math.PI / 2)
  // Segment center relative angle: idx * sliceAngle + sliceAngle / 2
  // We want: (wheelAngle + idx * sliceAngle + sliceAngle / 2) % 2PI = -Math.PI/2
  const centerOfSlice = sliceIdx * sliceAngle + sliceAngle / 2;
  const targetOffset = (1.5 * Math.PI - centerOfSlice) % (2 * Math.PI);
  
  // Create a clean spin count (additional 3 spins) and smoothly ease to target
  let currentSpeed = 0.18;
  const targetAngleVal = Math.ceil(wheelAngle / (2 * Math.PI)) * 2 * Math.PI + targetOffset + 4 * Math.PI;

  function decelerationLoop() {
    const diff = targetAngleVal - wheelAngle;
    if (diff <= 0.01) {
      wheelAngle = targetAngleVal;
      drawWheel(wheelAngle);
      AudioSynth.playClick();
      return;
    }

    // Smooth easing
    wheelAngle += diff * 0.07;
    drawWheel(wheelAngle);
    requestAnimationFrame(decelerationLoop);
  }
  decelerationLoop();
}

// ==========================================================================
// VOICE WEB SPEECH INTEGRATION
// ==========================================================================
function startListening() {
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Speech) {
    showToast('متصفحك لا يدعم التعرف على الصوت. استخدم الكتابة النصية.', 'error');
    return;
  }

  if (isListening) return;

  speechRecognizer = new Speech();
  speechRecognizer.continuous = false;
  speechRecognizer.interimResults = false;
  speechRecognizer.lang = 'ar-SA'; // Saudi Arabic

  speechRecognizer.onstart = () => {
    isListening = true;
    DOM.voiceWave.classList.add('active');
    DOM.voiceStatus.innerText = 'جاري الاستماع... تحدّث الآن!';
  };

  speechRecognizer.onresult = (event) => {
    const text = event.results[0][0].transcript;
    DOM.inputAnswerText.value = text;
    DOM.voiceStatus.innerText = `تم التقاط: "${text}"`;
  };

  speechRecognizer.onerror = (event) => {
    console.error('Speech error:', event.error);
    DOM.voiceWave.classList.remove('active');
    isListening = false;
    DOM.voiceStatus.innerText = 'فشل التقاط الصوت. حاول مجدداً.';
  };

  speechRecognizer.onend = () => {
    DOM.voiceWave.classList.remove('active');
    isListening = false;
  };

  try {
    speechRecognizer.start();
  } catch (e) {
    console.error(e);
  }
}

DOM.btnMicAnswer.addEventListener('click', startListening);

DOM.btnSubmitAnswer.addEventListener('click', () => {
  const val = DOM.inputAnswerText.value.trim();
  if (val) {
    socket.emit('submit-answer', val);
    DOM.inputAnswerText.value = '';
  } else {
    showToast('اكتب أو انطق إجابة أولاً!', 'error');
  }
});

// ==========================================================================
// STATE SYNC RECEIVER (The central game loop interface updates)
// ==========================================================================
socket.on('room-update', (room) => {
  const previousState = currentRoom ? currentRoom.state : 'lobby';
  currentRoom = room;
  isHost = room.players.find(p => p.id === myId)?.isHost || false;

  // Manage lobby values
  DOM.lobbyRoomTitle.innerText = room.name;
  DOM.labelRoomCode.innerText = room.code;
  DOM.playerCount.innerText = room.players.length;

  // Chat update logs
  renderChatLogs(room);

  if (room.state === 'lobby') {
    hideQuestionModal();
    switchScreen('lobby');
    renderLobbyPlayers(room);
    syncSettingsInputs(room);
    updateProfileUI();
  } 
  else if (room.state === 'gameover') {
    hideQuestionModal();
    switchScreen('gameover');
    renderGameOver(room);
    
    // Add game finish count
    if (previousState !== 'gameover' && playerProfile) {
      playerProfile.games++;
      // Check if won
      const winnerName = room.players.sort((a,b) => b.score - a.score)[0]?.name;
      if (winnerName === DOM.nickname.value.trim()) {
        playerProfile.wins++;
        playerProfile.xp += 100;
        playerProfile.coins += 50;
      } else {
        playerProfile.xp += 20;
        playerProfile.coins += 10;
      }
      
      // Handle levels
      let nextLevelXP = playerProfile.level * 100;
      while (playerProfile.xp >= nextLevelXP) {
        playerProfile.xp -= nextLevelXP;
        playerProfile.level++;
        nextLevelXP = playerProfile.level * 100;
        showToast(`🎉 مبروك! ترقيت للمستوى ${playerProfile.level}!`, 'success');
      }

      saveProfile();
    }
  } 
  else {
    // Gameplay states
    switchScreen('game');
    DOM.gameCurrentRound.innerText = `${room.currentRound}/${room.settings.rounds}`;
    DOM.gamePointsTarget.innerText = room.settings.pointsToWin;
    
    const activePlayer = room.players[room.activePlayerIndex];
    isMyTurn = activePlayer.id === myId;
    DOM.gameActiveTurnName.innerText = isMyTurn ? 'دورك أنت! ⚡' : activePlayer.name;

    renderScoreboard(room);
    renderLogs(room);

    // Switch stages inside gameplay view
    switchGameStage(room.state);

    // Show question modal when in answering state, hide otherwise
    if (room.state === 'answering') {
      showQuestionModal(room);
    } else {
      hideQuestionModal();
    }

    if (room.state === 'spinning') {
      DOM.inputAnswerText.value = '';
      DOM.voiceStatus.innerText = 'اضغط على المايك للنطق باللغة العربية...';
      
      if (isMyTurn) {
        DOM.btnStopArrow.removeAttribute('disabled');
        startWheelSpinningAnimation();
      } else {
        DOM.btnStopArrow.setAttribute('disabled', 'true');
        startWheelSpinningAnimation(); // keep spinning for visual sync
      }
    } 
    else if (room.state === 'buzzing') {
      isSpinningAnimation = false;
      DOM.questionText.innerText = room.currentQuestion.text;
      
      // Update badge skin
      DOM.questionEffectBadge.className = `badge badge-effect-${room.currentQuestion.effect}`;
      DOM.questionEffectBadge.innerText = room.currentQuestion.effectText;
      
      // If client didn't draw stopped wheel, draw it statically
      drawWheel(wheelAngle);
    } 
    else if (room.state === 'answering') {
      isSpinningAnimation = false;
      const buzzedPlayer = room.players.find(p => p.id === room.buzzedPlayerId);
      DOM.answeringPlayerName.innerText = buzzedPlayer ? buzzedPlayer.name : '؟';
      
      // Update Fahman Question Card details
      DOM.answeringQuestionText.innerText = room.currentQuestion.text;
      DOM.answeringEffectBadge.className = `badge badge-effect-${room.currentQuestion.effect}`;
      DOM.answeringEffectBadge.innerText = room.currentQuestion.effectText;
      if (DOM.answeringLetterBadge) {
        DOM.answeringLetterBadge.innerText = `الحرف المطلوب: (${room.currentQuestion.letter})`;
      }

      const isMeAnswering = room.buzzedPlayerId === myId;

      if (isMeAnswering) {
        // Show active answer form, hide spectator card
        DOM.activeAnsweringForm.style.display = 'block';
        DOM.spectatorAnsweringBlock.style.display = 'none';

        DOM.inputAnswerText.removeAttribute('disabled');
        DOM.btnMicAnswer.removeAttribute('disabled');
        DOM.btnSubmitAnswer.removeAttribute('disabled');
        
        // Auto-focus input
        setTimeout(() => DOM.inputAnswerText.focus(), 150);
      } else {
        // Hide active answer form, show spectator message card
        DOM.activeAnsweringForm.style.display = 'none';
        DOM.spectatorAnsweringBlock.style.display = 'block';

        DOM.inputAnswerText.setAttribute('disabled', 'true');
        DOM.btnMicAnswer.setAttribute('disabled', 'true');
        DOM.btnSubmitAnswer.setAttribute('disabled', 'true');

        DOM.spectatorActivePlayerName.innerText = buzzedPlayer ? buzzedPlayer.name : '؟';
      }

      // Draw stopped wheel statically
      drawWheel(wheelAngle);
    }
  }
});

// Sync stopped arrow category
// Show AI generating loading state while server generates the question
socket.on('generating-question', ({ category, letter }) => {
  // Show the modal with a loading message before the real question arrives
  if (DOM.questionModal) {
    DOM.modalQuestionText.innerText = '🤖 يولّد الذكاء الاصطناعي السؤال...';
    DOM.modalEffectBadge.innerText = category;
    DOM.modalEffectBadge.className = 'badge';
    if (DOM.modalLetterBadge) {
      DOM.modalLetterBadge.innerText = `الحرف المطلوب: (${letter})`;
    }
    DOM.modalAnswererName.innerText = '---';
    DOM.modalCountdownText.innerText = '...';
    DOM.modalAnswerForm.style.display = 'none';
    DOM.modalSpectatorMsg.style.display = 'none';
    DOM.questionModal.style.display = 'flex';
  }
});

socket.on('arrow-stopped', ({ category, letter, question }) => {
  animateWheelStop(category);
});

// Update Buzzer Circle countdown
socket.on('buzz-tick', (timeLeft) => {
  DOM.buzzerTimerText.innerText = Math.ceil(timeLeft);
  // Max progress stroke dashoffset: 283
  const offset = 283 - (timeLeft / 10) * 283;
  DOM.buzzerProgress.style.strokeDashoffset = offset;
  AudioSynth.playTick();
});

// Update Answer countdown number — update both old UI and modal
socket.on('answer-tick', (timeLeft) =>{
  DOM.answerCountdown.innerText = timeLeft;
  DOM.modalCountdownText.innerText = timeLeft;
  AudioSynth.playTick();
  // Flash red when under 5 seconds
  if (timeLeft <= 5) {
    DOM.modalCountdownText.style.color = '#ff4444';
  }
});

// ==========================================================================
// QUESTION MODAL FUNCTIONS
// ==========================================================================
function showQuestionModal(room) {
  if (!room.currentQuestion) return;

  const buzzedPlayer = room.players.find(p => p.id === room.buzzedPlayerId);
  const answererName = buzzedPlayer ? buzzedPlayer.name : '؟';
  const isMeAnswering = room.buzzedPlayerId === myId;

  // Fill modal content
  DOM.modalQuestionText.innerText = room.currentQuestion.text;
  DOM.modalEffectBadge.className = `badge badge-effect-${room.currentQuestion.effect}`;
  DOM.modalEffectBadge.innerText = room.currentQuestion.effectText;
  if (DOM.modalLetterBadge) {
    DOM.modalLetterBadge.innerText = `الحرف المطلوب: (${room.currentQuestion.letter})`;
  }
  DOM.modalAnswererName.innerText = answererName;
  DOM.modalCountdownText.innerText = room.answerSecondsLeft || '—';
  DOM.modalCountdownText.style.color = ''; // reset color

  if (isMeAnswering) {
    // Active player: show answer form
    DOM.modalAnswerForm.style.display = 'block';
    DOM.modalSpectatorMsg.style.display = 'none';
    setTimeout(() => DOM.modalAnswerInput.focus(), 200);
  } else {
    // Spectator: show watching message
    DOM.modalAnswerForm.style.display = 'none';
    DOM.modalSpectatorMsg.style.display = 'block';
  }

  DOM.questionModal.style.display = 'flex';
}

function hideQuestionModal() {
  DOM.questionModal.style.display = 'none';
  DOM.modalAnswerInput.value = '';
  DOM.modalCountdownText.style.color = '';
}

// Submit answer via modal
DOM.modalBtnSubmit.addEventListener('click', () => {
  const val = DOM.modalAnswerInput.value.trim();
  if (val) {
    socket.emit('submit-answer', val);
    DOM.modalAnswerInput.value = '';
  } else {
    showToast('اكتب إجابتك أولاً!', 'error');
  }
});

// Mic button in modal
DOM.modalBtnMic.addEventListener('click', () => {
  // Use the same speech recognition but put result into modal input
  const Speech = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Speech) { showToast('متصفحك لا يدعم التعرف على الصوت.', 'error'); return; }
  const rec = new Speech();
  rec.lang = 'ar-SA';
  rec.onresult = (e) => {
    DOM.modalAnswerInput.value = e.results[0][0].transcript;
  };
  rec.start();
});

// Error handling messages
socket.on('error-msg', (msg) => {
  showToast(msg, 'error');
});

// Visual and Sound effects triggers
socket.on('trigger-effect', ({ type, playerId }) => {
  const isMe = playerId === myId;
  if (type === 'buzz') {
    AudioSynth.playBuzz();
  } else if (type === 'success') {
    AudioSynth.playSuccess();
    if (isMe) showToast('إجابة صحيحة بالكامل! عمل رائع 🧠🔥', 'success');
  } else if (type === 'fail') {
    AudioSynth.playFail();
    if (isMe) showToast('إجابة خاطئة أو انتهى الوقت!', 'error');
    // Shake effect on failure
    document.getElementById('game-app').classList.add('shake-effect');
    setTimeout(() => {
      document.getElementById('game-app').classList.remove('shake-effect');
    }, 450);
  }
});

// ==========================================================================
// GENERAL FRONTEND DRAW HELPERS
// ==========================================================================
function switchScreen(screenName) {
  Object.values(DOM.screens).forEach(s => s.classList.remove('active'));
  DOM.screens[screenName].classList.add('active');
}

function switchGameStage(stageName) {
  DOM.stageSpinning.classList.remove('active');
  DOM.stageBuzzing.classList.remove('active');
  DOM.stageAnswering.classList.remove('active');

  if (stageName === 'spinning') DOM.stageSpinning.classList.add('active');
  if (stageName === 'buzzing') DOM.stageBuzzing.classList.add('active');
  if (stageName === 'answering') DOM.stageAnswering.classList.add('active');
}

function renderScoreboard(room) {
  DOM.gameScoreboard.innerHTML = '';
  room.players.forEach(p => {
    const isSpinTurn = room.players[room.activePlayerIndex].id === p.id && room.state === 'spinning';
    const isAnswerTurn = room.buzzedPlayerId === p.id && room.state === 'answering';

    const row = document.createElement('div');
    row.className = `scoreboard-row ${isSpinTurn ? 'active-turn' : ''} ${isAnswerTurn ? 'answering' : ''}`;

    // Avatar initial letter
    const initial = p.name ? p.name.charAt(0) : '؟';
    const teamClass = p.team === 'A' ? 'team-a-ring' : 'team-b-ring';

    row.innerHTML = `
      <div class="score-player-name-wrapper">
        <div class="player-avatar-ring ${teamClass}" style="width:28px; height:28px; font-size:0.85rem; border-width:1px;">${initial}</div>
        <span>${p.name} ${p.id === myId ? '(أنت)' : ''}</span>
      </div>
      <div class="score-player-numbers">
        <span class="score-val">${p.score} نقطة</span>
        <span class="coins-val">${p.coins} 🪙</span>
      </div>
    `;
    DOM.gameScoreboard.appendChild(row);
  });
}

function renderLogs(room) {
  DOM.gameLogs.innerHTML = '';
  room.logs.forEach(log => {
    const item = document.createElement('div');
    item.className = 'log-item';
    item.innerHTML = `
      <span class="log-time">[${log.time}]</span>
      <span>${log.message}</span>
    `;
    DOM.gameLogs.appendChild(item);
  });
}

function renderChatLogs(room) {
  DOM.lobbyChatBox.innerHTML = '';
  room.chat.forEach(chat => {
    const row = document.createElement('div');
    row.className = 'chat-msg-row';
    row.innerHTML = `
      <span class="chat-msg-sender">${chat.sender}:</span>
      <span class="chat-msg-text">${chat.message}</span>
    `;
    DOM.lobbyChatBox.appendChild(row);
  });
  // Auto-scroll chat box
  DOM.lobbyChatBox.scrollTop = DOM.lobbyChatBox.scrollHeight;
}

function renderGameOver(room) {
  DOM.gameoverStandings.innerHTML = '';
  // Sort players descending
  const sorted = [...room.players].sort((a,b) => b.score - a.score);
  
  if (sorted.length > 0 && sorted[0].score > 0) {
    DOM.gameoverReason.innerText = `الفائز هو اللاعب الأسطورة ${sorted[0].name} لحصوله على ${sorted[0].score} نقطة!`;
  } else {
    DOM.gameoverReason.innerText = 'انتهى التحدي بالتعادل أو خروج اللاعبين.';
  }

  sorted.forEach((p, idx) => {
    const row = document.createElement('div');
    row.className = 'scoreboard-row';
    row.innerHTML = `
      <span>#${idx + 1} - ${p.name}</span>
      <span class="score-val">${p.score} نقطة</span>
    `;
    DOM.gameoverStandings.appendChild(row);
  });
}

// Spin Arrow stop click event listener
DOM.btnStopArrow.addEventListener('click', () => {
  socket.emit('stop-arrow');
});

// Buzz buzzer click listener
DOM.btnBuzz.addEventListener('click', () => {
  socket.emit('buzz');
});
