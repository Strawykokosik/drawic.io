'use strict';

const fs = require('fs');
const path = require('path');
const http = require('http');
const express = require('express');
const { Server } = require('socket.io');

const PORT = parseInt(process.env.PORT || '3000', 10);
const MAX_PLAYERS = 12;
const CHOOSE_TIME = 15;
const ROUND_END_TIME = 5;
const MAX_DRAW_HISTORY = 1200;

const wordsPath = path.join(__dirname, 'words.json');
const WORDS_DB = JSON.parse(fs.readFileSync(wordsPath, 'utf8'));

const CATEGORY_ALIASES = {
  basic: 'basic',
  'базовые': 'basic',
  animals: 'animals',
  'животные': 'animals',
  food: 'food',
  'еда': 'food',
  films: 'films',
  movies: 'films',
  'фильмы': 'films',
  'фильмы и сериалы': 'films',
  'кино и игры': 'films',
  games: 'games',
  'игры': 'games',
  'видеоигры': 'games',
  dota2: 'dota2',
  dota: 'dota2',
  'dota 2': 'dota2',
  'дота': 'dota2',
  'дота 2': 'dota2',
  anime: 'anime',
  'аниме': 'anime',
  'аниме и мультики': 'anime',
  professions: 'professions',
  'профессии': 'professions',
  tech: 'tech',
  'техника': 'tech',
  sport: 'sport',
  'спорт': 'sport',
  gym: 'gym',
  'качалка': 'gym',
  'фитнес': 'gym',
  'качалка и фитнес': 'gym',
  'смаев': 'gym',
  hard: 'hard',
  'сложные': 'hard'
};

const ALL_CATEGORIES = Object.keys(WORDS_DB);

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

const rooms = new Map();

app.get('/health', (_req, res) => {
  res.status(200).json({ status: 'ok', rooms: rooms.size });
});

app.use(express.static(path.join(__dirname, 'public')));

// --- Utilities ---

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 100; attempt++) {
    let code = '';
    for (let i = 0; i < 4; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return String(Date.now()).slice(-4);
}

function sanitizeNickname(raw) {
  const cleaned = String(raw || '').trim().replace(/\s+/g, ' ').slice(0, 20);
  return cleaned || `Игрок${Math.floor(1000 + Math.random() * 9000)}`;
}

function sanitizeAvatar(raw) {
  const n = parseInt(raw, 10);
  if (Number.isNaN(n)) return Math.floor(Math.random() * 10);
  return ((n % 10) + 10) % 10;
}

function normalizeText(str) {
  return String(str || '')
    .toLowerCase()
    .trim()
    .replace(/ё/g, 'е')
    .replace(/\s+/g, ' ');
}

function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const prev = new Array(b.length + 1);
  const curr = new Array(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost
      );
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }
  return prev[b.length];
}

function normalizeSettings(input = {}) {
  const rounds = Math.max(1, Math.min(20, parseInt(input.rounds, 10) || 3));
  const rawTime = parseInt(input.drawTime, 10) || 75;
  const drawTime = Math.max(15, Math.min(300, rawTime));
  const lang = input.lang === 'en' ? 'en' : 'ru';

  let categories = [];
  if (Array.isArray(input.categories)) {
    for (const c of input.categories) {
      const mapped = CATEGORY_ALIASES[String(c || '').toLowerCase().trim()];
      if (mapped && WORDS_DB[mapped] && !categories.includes(mapped)) {
        categories.push(mapped);
      }
    }
  }
  if (categories.length === 0) {
    categories = [...ALL_CATEGORIES];
  }

  let customWords = [];
  if (Array.isArray(input.customWords)) {
    customWords = input.customWords;
  } else if (typeof input.customWords === 'string') {
    customWords = input.customWords.split(/[\s,;]+/);
  }
  customWords = customWords
    .map((w) => String(w || '').trim().toLowerCase())
    .filter((w) => w.length >= 2 && w.length <= 36)
    .slice(0, 150);

  return { rounds, drawTime, lang, categories, customWords };
}

function buildWordPool(settings) {
  const byKey = new Map();
  const useEn = settings.lang === 'en';

  for (const cat of settings.categories) {
    const list = WORDS_DB[cat];
    if (!Array.isArray(list)) continue;
    for (const raw of list) {
      const variants = Array.isArray(raw) ? raw : [raw];
      const cleaned = variants.map((v) => String(v || '').trim()).filter(Boolean);
      if (cleaned.length === 0) continue;
      const display = useEn ? (cleaned[1] || cleaned[0]) : cleaned[0];
      const key = normalizeText(cleaned[0]);
      if (!byKey.has(key)) {
        const answers = Array.from(new Set(cleaned.map(normalizeText).filter(Boolean)));
        byKey.set(key, { key, display, answers });
      }
    }
  }

  for (const cw of settings.customWords) {
    const key = normalizeText(cw);
    if (key && !byKey.has(key)) {
      byKey.set(key, { key, display: cw, answers: [key] });
    }
  }

  if (byKey.size < 3) {
    for (const raw of WORDS_DB.basic) {
      const variants = Array.isArray(raw) ? raw : [raw];
      const display = useEn ? (variants[1] || variants[0]) : variants[0];
      const key = normalizeText(variants[0]);
      byKey.set(key, { key, display, answers: variants.map(normalizeText) });
    }
  }

  return Array.from(byKey.values());
}

function pickWordChoices(room, count = 3) {
  const pool = buildWordPool(room.settings);
  let candidates = pool.filter((entry) => !room.usedWords.has(entry.key));
  if (candidates.length < count) {
    room.usedWords.clear();
    candidates = pool;
  }
  const copy = [...candidates];
  const result = [];
  const n = Math.min(count, copy.length);
  for (let i = 0; i < n; i++) {
    const idx = i + Math.floor(Math.random() * (copy.length - i));
    const tmp = copy[i];
    copy[i] = copy[idx];
    copy[idx] = tmp;
    result.push(copy[i]);
  }
  return result;
}

function buildWordMask(word, revealedIndices) {
  if (!word) return '';
  const chars = [...word];
  return chars
    .map((ch, idx) => {
      if (ch === ' ') return '  ';
      if (ch === '-') return '-';
      return revealedIndices.has(idx) ? ch : '_';
    })
    .join(' ');
}

function revealRandomLetter(room) {
  if (!room.secretWord) return false;
  const chars = [...room.secretWord];
  const letterIndices = [];
  const hiddenIndices = [];

  chars.forEach((ch, idx) => {
    if (ch !== ' ' && ch !== '-') {
      letterIndices.push(idx);
      if (!room.revealedIndices.has(idx)) {
        hiddenIndices.push(idx);
      }
    }
  });

  if (letterIndices.length <= 3 || hiddenIndices.length <= 2) {
    return false;
  }

  const pick = hiddenIndices[Math.floor(Math.random() * hiddenIndices.length)];
  room.revealedIndices.add(pick);
  return true;
}

function nextMsgId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

// --- Room State Helpers ---

function clearRoomTimers(room) {
  if (room.tickInterval) {
    clearInterval(room.tickInterval);
    room.tickInterval = null;
  }
  if (room.phaseTimeout) {
    clearTimeout(room.phaseTimeout);
    room.phaseTimeout = null;
  }
}

function getPlayersArray(room) {
  return Array.from(room.players.values());
}

function buildPodium(room) {
  return getPlayersArray(room)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((p, idx) => ({
      place: idx + 1,
      id: p.id,
      nickname: p.nickname,
      avatar: p.avatar,
      score: p.score
    }));
}

function serializeRoom(room) {
  const players = getPlayersArray(room)
    .sort((a, b) => b.score - a.score)
    .map((p) => ({
      id: p.id,
      nickname: p.nickname,
      avatar: p.avatar,
      score: p.score,
      roundScore: p.roundScore,
      guessed: p.guessed,
      isDrawer: p.id === room.drawerId,
      isHost: p.id === room.hostId,
      connected: true
    }));

  const wordLength = room.secretWord
    ? [...room.secretWord].filter((ch) => ch !== ' ' && ch !== '-').length
    : 0;

  return {
    code: room.code,
    hostId: room.hostId,
    phase: room.phase,
    round: room.round,
    totalRounds: room.settings.rounds,
    drawTime: room.settings.drawTime,
    timeLeft: room.timeLeft,
    settings: room.settings,
    players,
    drawerId: room.drawerId,
    wordMask: room.phase === 'drawing' ? buildWordMask(room.secretWord, room.revealedIndices) : '',
    wordLength,
    lastWord: room.lastWord || '',
    podium: room.phase === 'game_over' ? buildPodium(room) : []
  };
}

function broadcastRoomState(room) {
  io.to(room.code).emit('room:state', serializeRoom(room));
}

function emitLog(roomCode, text, icon = 'info') {
  io.to(roomCode).emit('log:event', { text, icon });
}

function emitChat(roomCode, payload) {
  io.to(roomCode).emit('chat:message', { id: nextMsgId(), ...payload });
}

// --- Game Flow ---

function startNewGame(room) {
  clearRoomTimers(room);
  room.round = 1;
  room.usedWords.clear();
  room.lastWord = '';
  room.secretWord = '';
  room.secretAnswers = [];
  room.wordChoices = [];
  room.wordChoiceEntries = [];
  room.revealedIndices = new Set();
  room.drawHistory = [];
  room.redoStack = [];
  room.guessedOrder = 0;
  if (room.savedPlayers) room.savedPlayers.clear();

  for (const p of room.players.values()) {
    p.score = 0;
    p.roundScore = 0;
    p.guessed = false;
  }

  room.turnOrder = Array.from(room.players.keys());
  room.turnIndex = 0;

  // 3-2-1 Countdown before first drawer picks a word
  room.phase = 'countdown';
  room.drawerId = null;
  room.timeLeft = 3;

  emitLog(room.code, 'Отсчёт до старта игры...', 'turn');
  broadcastRoomState(room);
  io.to(room.code).emit('game:timer', { timeLeft: 3, totalTime: 3, wordMask: '' });

  room.tickInterval = setInterval(() => {
    room.timeLeft = Math.max(0, room.timeLeft - 1);
    if (room.timeLeft <= 0) {
      clearRoomTimers(room);
      emitLog(room.code, 'Игра началась!', 'turn');
      beginTurn(room);
      return;
    }
    io.to(room.code).emit('game:timer', {
      timeLeft: room.timeLeft,
      totalTime: 3,
      wordMask: ''
    });
  }, 1000);
}

function beginTurn(room) {
  clearRoomTimers(room);

  // Filter out disconnected players from current round turnOrder
  room.turnOrder = room.turnOrder.filter((id) => room.players.has(id));

  if (room.players.size < 2) {
    returnToLobby(room, 'Недостаточно игроков для продолжения.');
    return;
  }

  if (room.turnIndex >= room.turnOrder.length) {
    room.round += 1;
    if (room.round > room.settings.rounds) {
      finishGame(room);
      return;
    }
    room.turnOrder = Array.from(room.players.keys());
    room.turnIndex = 0;
  }

  const drawerId = room.turnOrder[room.turnIndex];
  const drawer = room.players.get(drawerId);
  if (!drawer) {
    room.turnIndex += 1;
    beginTurn(room);
    return;
  }

  room.phase = 'choosing';
  room.drawerId = drawerId;
  room.secretWord = '';
  room.secretAnswers = [];
  room.lastWord = '';
  room.revealedIndices = new Set();
  room.drawHistory = [];
  room.redoStack = [];
  room.guessedOrder = 0;
  room.timeLeft = CHOOSE_TIME;
  room.wordChoiceEntries = pickWordChoices(room, 3);
  room.wordChoices = room.wordChoiceEntries.map((e) => e.display);

  for (const p of room.players.values()) {
    p.guessed = false;
    p.roundScore = 0;
  }

  io.to(room.code).emit('draw:history', { actions: [] });
  emitLog(room.code, `Ход игрока ${drawer.nickname}`, 'turn');
  emitChat(room.code, {
    type: 'system',
    author: 'Система',
    text: `Ход игрока ${drawer.nickname}`
  });

  broadcastRoomState(room);

  io.to(drawerId).emit('game:wordChoices', {
    words: room.wordChoices,
    timeLeft: CHOOSE_TIME
  });

  room.tickInterval = setInterval(() => {
    room.timeLeft = Math.max(0, room.timeLeft - 1);
    io.to(room.code).emit('game:timer', {
      timeLeft: room.timeLeft,
      totalTime: CHOOSE_TIME,
      wordMask: ''
    });

    if (room.timeLeft <= 0) {
      clearRoomTimers(room);
      const fallback = room.wordChoiceEntries[Math.floor(Math.random() * room.wordChoiceEntries.length)]
        || { key: 'солнце', display: 'солнце', answers: ['солнце', 'sun'] };
      startDrawingPhase(room, fallback);
    }
  }, 1000);
}

function startDrawingPhase(room, chosenEntry) {
  const entry = typeof chosenEntry === 'string'
    ? { key: normalizeText(chosenEntry), display: chosenEntry, answers: [normalizeText(chosenEntry)] }
    : chosenEntry;

  clearRoomTimers(room);
  room.phase = 'drawing';
  room.secretWord = entry.display;
  room.secretAnswers = entry.answers && entry.answers.length > 0 ? entry.answers : [normalizeText(entry.display)];
  room.usedWords.add(entry.key || normalizeText(entry.display));
  room.revealedIndices = new Set();
  room.drawHistory = [];
  room.redoStack = [];
  room.guessedOrder = 0;
  room.timeLeft = room.settings.drawTime;
  room.hint50Done = false;
  room.hint75Done = false;

  io.to(room.code).emit('draw:history', { actions: [] });
  broadcastRoomState(room);
  io.to(room.drawerId).emit('game:secretWord', { word: entry.display });

  const totalTime = room.settings.drawTime;
  const hint50At = Math.floor(totalTime * 0.5);
  const hint75At = Math.floor(totalTime * 0.25);

  room.tickInterval = setInterval(() => {
    room.timeLeft = Math.max(0, room.timeLeft - 1);

    if (!room.hint50Done && room.timeLeft <= hint50At) {
      room.hint50Done = true;
      revealRandomLetter(room);
    }
    if (!room.hint75Done && room.timeLeft <= hint75At) {
      room.hint75Done = true;
      revealRandomLetter(room);
    }

    io.to(room.code).emit('game:timer', {
      timeLeft: room.timeLeft,
      totalTime,
      wordMask: buildWordMask(room.secretWord, room.revealedIndices)
    });

    if (room.timeLeft <= 0) {
      endTurn(room, 'Время вышло!');
    }
  }, 1000);
}

function endTurn(room, reason = '') {
  if (room.phase !== 'drawing' && room.phase !== 'choosing') return;
  clearRoomTimers(room);

  room.phase = 'round_end';
  room.lastWord = room.secretWord || '';
  room.timeLeft = ROUND_END_TIME;

  if (room.lastWord) {
    emitChat(room.code, {
      type: 'system',
      author: 'Система',
      text: `Ответ: ${room.lastWord}`
    });
  }
  emitChat(room.code, {
    type: 'system',
    author: 'Система',
    text: reason ? `${reason} Перерыв...` : 'Перерыв...'
  });

  broadcastRoomState(room);

  room.tickInterval = setInterval(() => {
    room.timeLeft = Math.max(0, room.timeLeft - 1);
    io.to(room.code).emit('game:timer', {
      timeLeft: room.timeLeft,
      totalTime: ROUND_END_TIME,
      wordMask: ''
    });

    if (room.timeLeft <= 0) {
      clearRoomTimers(room);
      room.turnIndex += 1;
      beginTurn(room);
    }
  }, 1000);
}

function finishGame(room) {
  clearRoomTimers(room);
  room.phase = 'game_over';
  room.drawerId = null;
  room.secretWord = '';
  room.timeLeft = 0;

  emitLog(room.code, 'Игра завершена! Подиум готов.', 'info');
  broadcastRoomState(room);
}

function returnToLobby(room, logMessage) {
  clearRoomTimers(room);
  room.phase = 'lobby';
  room.drawerId = null;
  room.secretWord = '';
  room.lastWord = '';
  room.wordChoices = [];
  room.revealedIndices = new Set();
  room.drawHistory = [];
  room.redoStack = [];
  room.round = 1;
  room.timeLeft = 0;
  if (room.savedPlayers) room.savedPlayers.clear();

  for (const p of room.players.values()) {
    p.score = 0;
    p.roundScore = 0;
    p.guessed = false;
  }

  io.to(room.code).emit('draw:history', { actions: [] });
  if (logMessage) {
    emitLog(room.code, logMessage, 'info');
  }
  broadcastRoomState(room);
}

function allGuessersFinished(room) {
  let guesserCount = 0;
  for (const p of room.players.values()) {
    if (p.id === room.drawerId) continue;
    guesserCount++;
    if (!p.guessed) return false;
  }
  return guesserCount > 0;
}

function removePlayerFromRoom(socket) {
  const code = socket.data.roomCode;
  if (!code) return;
  const room = rooms.get(code);
  socket.data.roomCode = null;
  socket.leave(code);
  if (!room) return;

  const player = room.players.get(socket.id);
  if (!player) return;

  // Save player's progress so they can rejoin with the same nickname and keep points
  if (room.phase !== 'lobby' && room.savedPlayers) {
    const nickKey = normalizeText(player.nickname);
    if (nickKey) {
      room.savedPlayers.set(nickKey, {
        score: player.score,
        roundScore: player.roundScore,
        guessed: player.guessed,
        secretWord: room.secretWord || ''
      });
    }
  }

  room.players.delete(socket.id);
  emitLog(code, `${player.nickname} вышел(ла)`, 'leave');

  if (room.players.size === 0) {
    clearRoomTimers(room);
    rooms.delete(code);
    return;
  }

  if (room.hostId === socket.id) {
    const nextHost = room.players.values().next().value;
    room.hostId = nextHost.id;
    emitLog(code, `${nextHost.nickname} теперь хост комнаты`, 'info');
  }

  if (room.phase !== 'lobby' && room.phase !== 'game_over') {
    if (room.players.size < 2) {
      returnToLobby(room, 'Остался 1 игрок — возврат в лобби.');
      return;
    }

    if (room.drawerId === socket.id) {
      emitChat(code, {
        type: 'system',
        author: 'Система',
        text: `Художник ${player.nickname} покинул игру.`
      });
      endTurn(room, 'Художник вышел.');
      return;
    }

    if (room.phase === 'drawing' && allGuessersFinished(room)) {
      endTurn(room, 'Все угадали слово!');
      return;
    }
  }

  broadcastRoomState(room);
}

// --- Socket.IO Handlers ---

io.on('connection', (socket) => {
  socket.on('room:list', (_payload, ack) => {
    if (typeof ack !== 'function') return;
    const list = [];
    for (const room of rooms.values()) {
      const host = room.players.get(room.hostId);
      list.push({
        code: room.code,
        hostName: host ? host.nickname : 'Хост',
        playersCount: room.players.size,
        maxPlayers: MAX_PLAYERS,
        phase: room.phase
      });
    }
    ack({ rooms: list });
  });

  socket.on('room:create', (payload = {}, ack) => {
    removePlayerFromRoom(socket);

    const code = generateRoomCode();
    const nickname = sanitizeNickname(payload.nickname);
    const avatar = sanitizeAvatar(payload.avatar);
    const settings = normalizeSettings(payload.settings);

    const room = {
      code,
      hostId: socket.id,
      phase: 'lobby',
      round: 1,
      settings,
      players: new Map(),
      drawerId: null,
      turnOrder: [],
      turnIndex: 0,
      secretWord: '',
      secretAnswers: [],
      lastWord: '',
      wordChoices: [],
      wordChoiceEntries: [],
      revealedIndices: new Set(),
      usedWords: new Set(),
      drawHistory: [],
      redoStack: [],
      guessedOrder: 0,
      savedPlayers: new Map(),
      timeLeft: 0,
      tickInterval: null,
      phaseTimeout: null,
      hint50Done: false,
      hint75Done: false
    };

    room.players.set(socket.id, {
      id: socket.id,
      nickname,
      avatar,
      score: 0,
      roundScore: 0,
      guessed: false
    });

    rooms.set(code, room);
    socket.join(code);
    socket.data.roomCode = code;

    if (typeof ack === 'function') {
      ack({ ok: true, code, playerId: socket.id });
    }

    emitLog(code, `${nickname} создал(а) комнату`, 'join');
    broadcastRoomState(room);
  });

  socket.on('room:join', (payload = {}, ack) => {
    const code = String(payload.code || '').trim().toUpperCase();
    const room = rooms.get(code);

    if (!room) {
      if (typeof ack === 'function') {
        ack({ ok: false, error: 'Комната не найдена. Проверьте код.' });
      }
      return;
    }

    if (room.players.size >= MAX_PLAYERS) {
      if (typeof ack === 'function') {
        ack({ ok: false, error: 'Комната переполнена (максимум 12 игроков).' });
      }
      return;
    }

    removePlayerFromRoom(socket);

    const nickname = sanitizeNickname(payload.nickname);
    const avatar = sanitizeAvatar(payload.avatar);
    const nickKey = normalizeText(nickname);

    // Restore saved score if this nickname left earlier in the current game
    let restoredScore = 0;
    let restoredRoundScore = 0;
    let restoredGuessed = false;
    let didRestore = false;

    const nickAlreadyActive = Array.from(room.players.values()).some(
      (p) => normalizeText(p.nickname) === nickKey
    );

    if (room.phase !== 'lobby' && !nickAlreadyActive && room.savedPlayers && room.savedPlayers.has(nickKey)) {
      const saved = room.savedPlayers.get(nickKey);
      room.savedPlayers.delete(nickKey);
      restoredScore = Number(saved.score) || 0;
      if (room.phase === 'drawing' && saved.secretWord && saved.secretWord === room.secretWord) {
        restoredRoundScore = Number(saved.roundScore) || 0;
        restoredGuessed = Boolean(saved.guessed);
      }
      didRestore = restoredScore > 0 || restoredGuessed;
    }

    room.players.set(socket.id, {
      id: socket.id,
      nickname,
      avatar,
      score: restoredScore,
      roundScore: restoredRoundScore,
      guessed: restoredGuessed
    });

    // Add late joiner to remaining turns of current round
    if (room.phase !== 'lobby' && room.phase !== 'game_over') {
      room.turnOrder.push(socket.id);
    }

    socket.join(code);
    socket.data.roomCode = code;

    if (typeof ack === 'function') {
      ack({ ok: true, code, playerId: socket.id });
    }

    if (didRestore) {
      emitLog(code, `${nickname} вернулся(лась) — очки сохранены (${restoredScore})`, 'join');
    } else {
      emitLog(code, `${nickname} присоединился(лась)`, 'join');
    }
    broadcastRoomState(room);

    if (room.drawHistory.length > 0) {
      socket.emit('draw:history', { actions: room.drawHistory });
    }
  });

  socket.on('room:updateSettings', (payload = {}) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.hostId !== socket.id || room.phase !== 'lobby') return;
    room.settings = normalizeSettings(payload);
    broadcastRoomState(room);
  });

  socket.on('room:start', () => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.hostId !== socket.id || room.phase !== 'lobby') return;
    if (room.players.size < 2) {
      socket.emit('log:event', { text: 'Нужно минимум 2 игрока для старта.', icon: 'info' });
      return;
    }
    startNewGame(room);
  });

  socket.on('room:restart', () => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.hostId !== socket.id) return;
    returnToLobby(room, 'Хост вернул комнату в лобби.');
  });

  socket.on('game:chooseWord', (payload = {}) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.phase !== 'choosing' || room.drawerId !== socket.id) return;
    const raw = String(payload.word || '').trim().replace(/\s+/g, ' ');
    if (payload.custom) {
      const cleaned = raw.replace(/[^a-zA-Zа-яА-ЯёЁ0-9\s-]/g, '').trim().slice(0, 36);
      if (cleaned.length < 2) return;
      const lower = cleaned.toLowerCase();
      const norm = normalizeText(lower);
      startDrawingPhase(room, { key: norm, display: lower, answers: [norm] });
      return;
    }
    const entry = (room.wordChoiceEntries || []).find((e) => e.display === raw);
    if (!entry) return;
    startDrawingPhase(room, entry);
  });

  socket.on('draw:stroke', (payload = {}) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.phase !== 'drawing' || room.drawerId !== socket.id) return;
    if (!Array.isArray(payload.points) || payload.points.length === 0) return;

    const action = {
      type: 'stroke',
      strokeId: payload.strokeId ? String(payload.strokeId).slice(0, 32) : null,
      points: payload.points.slice(0, 64).map((p) => ({
        x: Math.max(0, Math.min(1, Number(p.x) || 0)),
        y: Math.max(0, Math.min(1, Number(p.y) || 0))
      })),
      color: String(payload.color || '#000000').slice(0, 20),
      size: Math.max(1, Math.min(60, Number(payload.size) || 8)),
      tool: payload.tool === 'eraser' ? 'eraser' : 'brush'
    };

    if (room.drawHistory.length < MAX_DRAW_HISTORY) {
      room.drawHistory.push(action);
    }
    room.redoStack = [];
    socket.to(room.code).emit('draw:stroke', action);
  });

  socket.on('draw:fill', (payload = {}) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.phase !== 'drawing' || room.drawerId !== socket.id) return;

    const action = {
      type: 'fill',
      x: Math.max(0, Math.min(1, Number(payload.x) || 0)),
      y: Math.max(0, Math.min(1, Number(payload.y) || 0)),
      color: String(payload.color || '#000000').slice(0, 20)
    };

    if (room.drawHistory.length < MAX_DRAW_HISTORY) {
      room.drawHistory.push(action);
    }
    room.redoStack = [];
    socket.to(room.code).emit('draw:fill', action);
  });

  socket.on('draw:shape', (payload = {}) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.phase !== 'drawing' || room.drawerId !== socket.id) return;

    const allowedShapes = ['line', 'rect', 'ellipse', 'triangle'];
    const shape = allowedShapes.includes(payload.shape) ? payload.shape : 'line';

    const action = {
      type: 'shape',
      shape,
      x0: Math.max(0, Math.min(1, Number(payload.x0) || 0)),
      y0: Math.max(0, Math.min(1, Number(payload.y0) || 0)),
      x1: Math.max(0, Math.min(1, Number(payload.x1) || 0)),
      y1: Math.max(0, Math.min(1, Number(payload.y1) || 0)),
      color: String(payload.color || '#000000').slice(0, 20),
      size: Math.max(1, Math.min(60, Number(payload.size) || 8))
    };

    if (room.drawHistory.length < MAX_DRAW_HISTORY) {
      room.drawHistory.push(action);
    }
    room.redoStack = [];
    socket.to(room.code).emit('draw:shape', action);
  });

  socket.on('draw:undo', () => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.phase !== 'drawing' || room.drawerId !== socket.id) return;
    if (room.drawHistory.length === 0) return;

    const group = [];
    const last = room.drawHistory.pop();
    group.unshift(last);
    if (last && last.strokeId) {
      while (
        room.drawHistory.length > 0 &&
        room.drawHistory[room.drawHistory.length - 1].strokeId === last.strokeId
      ) {
        group.unshift(room.drawHistory.pop());
      }
    }
    room.redoStack.push(group);
    if (room.redoStack.length > 80) room.redoStack.shift();

    io.to(room.code).emit('draw:history', { actions: room.drawHistory });
  });

  socket.on('draw:redo', () => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.phase !== 'drawing' || room.drawerId !== socket.id) return;
    if (!room.redoStack || room.redoStack.length === 0) return;

    const group = room.redoStack.pop();
    for (const act of group) {
      if (room.drawHistory.length < MAX_DRAW_HISTORY) {
        room.drawHistory.push(act);
      }
    }
    io.to(room.code).emit('draw:history', { actions: room.drawHistory });
  });

  socket.on('draw:clear', () => {
    const room = rooms.get(socket.data.roomCode);
    if (!room || room.phase !== 'drawing' || room.drawerId !== socket.id) return;
    const prev = room.drawHistory[room.drawHistory.length - 1];
    if (room.drawHistory.length > 0 && (!prev || prev.type !== 'clear')) {
      room.drawHistory.push({ type: 'clear' });
      room.redoStack = [];
    }
    io.to(room.code).emit('draw:history', { actions: room.drawHistory });
  });

  socket.on('chat:guess', (payload = {}) => {
    const room = rooms.get(socket.data.roomCode);
    if (!room) return;
    const player = room.players.get(socket.id);
    if (!player) return;

    const text = String(payload.text || '').trim().slice(0, 80);
    if (!text) return;

    if (room.phase !== 'drawing') {
      emitChat(room.code, {
        type: 'guess',
        author: player.nickname,
        text
      });
      return;
    }

    // Drawer or already guessed -> private chat among guessed + drawer (no spoilers!)
    if (socket.id === room.drawerId || player.guessed) {
      const msg = {
        id: nextMsgId(),
        type: 'guessed_chat',
        author: player.nickname,
        text
      };
      for (const p of room.players.values()) {
        if (p.id === room.drawerId || p.guessed) {
          io.to(p.id).emit('chat:message', msg);
        }
      }
      return;
    }

    const normGuess = normalizeText(text);
    const accepted = Array.isArray(room.secretAnswers) && room.secretAnswers.length > 0
      ? room.secretAnswers
      : [normalizeText(room.secretWord)];

    if (accepted.includes(normGuess)) {
      player.guessed = true;
      room.guessedOrder = (room.guessedOrder || 0) + 1;
      // Gartic-style compact scoring: 10, 9, 8, 7, 6, 5...
      const points = Math.max(5, 11 - room.guessedOrder);
      player.roundScore += points;
      player.score += points;

      const drawer = room.players.get(room.drawerId);
      if (drawer) {
        // Drawer earns strictly +1 point per player who guesses the word
        drawer.roundScore += 1;
        drawer.score += 1;
      }

      emitChat(room.code, {
        type: 'correct',
        author: player.nickname,
        text: 'угадал(а) слово!',
        points
      });
      emitLog(room.code, `${player.nickname} угадал(а) слово! (+${points})`, 'turn');

      broadcastRoomState(room);

      if (allGuessersFinished(room)) {
        endTurn(room, 'Все угадали слово!');
      }
      return;
    }

    // Regular guess visible to all
    emitChat(room.code, {
      type: 'guess',
      author: player.nickname,
      text
    });

    // Close-guess private hint across all RU & EN variants
    let isClose = false;
    for (const ans of accepted) {
      if (ans.length < 4) continue;
      const dist = levenshtein(normGuess, ans);
      const threshold = ans.length >= 7 ? 2 : 1;
      if (dist > 0 && dist <= threshold) {
        isClose = true;
        break;
      }
    }
    if (isClose) {
      socket.emit('chat:message', {
        id: nextMsgId(),
        type: 'close',
        author: 'Система',
        text: 'Почти угадал! Попробуй ещё.'
      });
    }
  });

  socket.on('disconnect', () => {
    removePlayerFromRoom(socket);
  });
});

server.listen(PORT, () => {
  console.log(`Drawic.io server running on http://localhost:${PORT}`);
});
