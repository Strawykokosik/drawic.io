(function () {
  'use strict';

  const CANVAS_W = 960;
  const CANVAS_H = 640;

  const STORAGE_KEYS = {
    nick: 'drawicio_nick',
    avatar: 'drawicio_avatar',
    muted: 'drawicio_muted',
  };

  const CATEGORY_LABELS = {
    basic: 'Базовые',
    animals: 'Животные',
    food: 'Еда',
    films: 'Фильмы',
    movies: 'Фильмы',
    games: 'Видеоигры',
    dota2: 'Dota 2',
    anime: 'Аниме',
    professions: 'Профессии',
    tech: 'Техника',
    sport: 'Спорт',
    gym: 'Качалка',
    hard: 'Сложные',
  };

  const SHAPE_TOOLS = new Set(['line', 'rect', 'ellipse', 'triangle']);

  const PHASE_LABELS = {
    lobby: 'В лобби',
    choosing: 'Выбор слова',
    drawing: 'Рисуют',
    round_end: 'Итоги раунда',
    game_over: 'Финал',
  };

  // 18 vivid Gartic-style colors
  const PALETTE = [
    '#000000', '#5a5a5a', '#b8b8b8', '#ffffff', '#e53935', '#ff6f61',
    '#ff9800', '#ffeb3b', '#9be15d', '#2e7d32', '#26c6da', '#1976d2',
    '#0b2256', '#7e57c2', '#ec407a', '#f8bbd0', '#8d6e63', '#f5cba7',
  ];

  // App state
  const state = {
    socket: null,
    playerId: null,
    roomCode: null,
    room: null,
    secretWord: null,
    avatar: loadAvatar(),
    nickname: loadNickname(),
    muted: localStorage.getItem(STORAGE_KEYS.muted) === '1',
    rounds: 3,
    drawTime: 75,
    lang: 'ru',
    totalTime: 75,
    timeLeft: 0,
    lastTickSecond: null,
    prevPhase: null,
    prevScores: {},
    roundGains: [],
    // Drawing tool state
    tool: 'brush', // 'brush' | 'eraser' | 'fill' | 'line' | 'rect' | 'ellipse' | 'triangle'
    color: '#000000',
    size: 9,
    isDrawingPointer: false,
    activePointerId: null,
    currentStroke: [],
    currentStrokeId: null,
    shapeStart: null,
    shapeEnd: null,
    pendingFlushPoints: [],
    lastSentPoint: null,
    flushTimer: null,
  };

  // DOM references
  const dom = {
    // Screens
    homeScreen: document.getElementById('homeScreen'),
    gameScreen: document.getElementById('gameScreen'),
    // Home
    avatarPicker: document.getElementById('avatarPicker'),
    avatarNextBtn: document.getElementById('avatarNextBtn'),
    homeAvatarPreview: document.getElementById('homeAvatarPreview'),
    nicknameInput: document.getElementById('nicknameInput'),
    roomCodeInput: document.getElementById('roomCodeInput'),
    openRoomsBtn: document.getElementById('openRoomsBtn'),
    joinRoomBtn: document.getElementById('joinRoomBtn'),
    roundsGroup: document.getElementById('roundsGroup'),
    roundsInput: document.getElementById('roundsInput'),
    drawTimeGroup: document.getElementById('drawTimeGroup'),
    drawTimeInput: document.getElementById('drawTimeInput'),
    langGroup: document.getElementById('langGroup'),
    categoriesGrid: document.getElementById('categoriesGrid'),
    customWordsInput: document.getElementById('customWordsInput'),
    createRoomBtn: document.getElementById('createRoomBtn'),
    homeStatus: document.getElementById('homeStatus'),
    // Game topbar
    topbarLogo: document.getElementById('topbarLogo'),
    soundToggleBtn: document.getElementById('soundToggleBtn'),
    soundOnIcon: document.getElementById('soundOnIcon'),
    soundOffIcon: document.getElementById('soundOffIcon'),
    topbarRoomCode: document.getElementById('topbarRoomCode'),
    copyLinkTopBtn: document.getElementById('copyLinkTopBtn'),
    infoBtn: document.getElementById('infoBtn'),
    exitBtn: document.getElementById('exitBtn'),
    // Sidebar
    playersCountBadge: document.getElementById('playersCountBadge'),
    playersList: document.getElementById('playersList'),
    // Canvas header
    roundIndicator: document.getElementById('roundIndicator'),
    wordDisplay: document.getElementById('wordDisplay'),
    timerBadge: document.getElementById('timerBadge'),
    timerBarFill: document.getElementById('timerBarFill'),
    // Canvas
    canvas: document.getElementById('drawCanvas'),
    previewCanvas: document.getElementById('previewCanvas'),
    drawToolbar: document.getElementById('drawToolbar'),
    colorPalette: document.getElementById('colorPalette'),
    sizeGroup: document.getElementById('sizeGroup'),
    undoBtn: document.getElementById('undoBtn'),
    redoBtn: document.getElementById('redoBtn'),
    clearCanvasBtn: document.getElementById('clearCanvasBtn'),
    // Overlays
    overlayLobby: document.getElementById('overlayLobby'),
    lobbyCodeValue: document.getElementById('lobbyCodeValue'),
    copyLinkLobbyBtn: document.getElementById('copyLinkLobbyBtn'),
    lobbyPlayersText: document.getElementById('lobbyPlayersText'),
    lobbySettingsSummary: document.getElementById('lobbySettingsSummary'),
    startGameBtn: document.getElementById('startGameBtn'),
    lobbyHostWaiting: document.getElementById('lobbyHostWaiting'),
    overlayCountdown: document.getElementById('overlayCountdown'),
    countdownNumber: document.getElementById('countdownNumber'),
    overlayChoosing: document.getElementById('overlayChoosing'),
    choosingDrawerBox: document.getElementById('choosingDrawerBox'),
    choosingOtherBox: document.getElementById('choosingOtherBox'),
    wordChoicesContainer: document.getElementById('wordChoicesContainer'),
    customWordForm: document.getElementById('customWordForm'),
    drawerCustomWordInput: document.getElementById('drawerCustomWordInput'),
    drawerCustomWordBtn: document.getElementById('drawerCustomWordBtn'),
    choosingDrawerAvatar: document.getElementById('choosingDrawerAvatar'),
    choosingDrawerName: document.getElementById('choosingDrawerName'),
    overlayRoundEnd: document.getElementById('overlayRoundEnd'),
    revealedWordBox: document.getElementById('revealedWordBox'),
    roundGainsContainer: document.getElementById('roundGainsContainer'),
    overlayGameOver: document.getElementById('overlayGameOver'),
    podiumContainer: document.getElementById('podiumContainer'),
    restartGameBtn: document.getElementById('restartGameBtn'),
    gameOverWaitText: document.getElementById('gameOverWaitText'),
    // Feeds
    chatFeed: document.getElementById('chatFeed'),
    guessForm: document.getElementById('guessForm'),
    guessInput: document.getElementById('guessInput'),
    logFeed: document.getElementById('logFeed'),
    // Modals
    roomsModal: document.getElementById('roomsModal'),
    refreshRoomsBtn: document.getElementById('refreshRoomsBtn'),
    closeRoomsModalBtn: document.getElementById('closeRoomsModalBtn'),
    roomsList: document.getElementById('roomsList'),
    infoModal: document.getElementById('infoModal'),
    closeInfoModalBtn: document.getElementById('closeInfoModalBtn'),
    // Toasts
    toastContainer: document.getElementById('toastContainer'),
  };

  const ctx = dom.canvas.getContext('2d', { willReadFrequently: true });

  // ================= PERSISTENCE HELPERS =================
  function loadAvatar() {
    const raw = parseInt(localStorage.getItem(STORAGE_KEYS.avatar), 10);
    if (Number.isInteger(raw) && raw >= 0 && raw < window.AVATAR_COUNT) {
      return raw;
    }
    return Math.floor(Math.random() * window.AVATAR_COUNT);
  }

  function loadNickname() {
    const saved = (localStorage.getItem(STORAGE_KEYS.nick) || '').trim();
    if (saved) return saved.slice(0, 18);
    const digits = Math.floor(1000 + Math.random() * 9000);
    return `Игрок${digits}`;
  }

  function saveProfile(nick, avatar) {
    state.nickname = nick;
    state.avatar = avatar;
    localStorage.setItem(STORAGE_KEYS.nick, nick);
    localStorage.setItem(STORAGE_KEYS.avatar, String(avatar));
  }

  // ================= WEB AUDIO SFX =================
  let audioCtx = null;
  let masterBus = null;

  function ensureAudio() {
    if (state.muted) return null;
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audioCtx = new AC();
      const warmth = audioCtx.createBiquadFilter();
      warmth.type = 'lowpass';
      warmth.frequency.value = 1400;
      warmth.Q.value = 0.5;

      const master = audioCtx.createGain();
      master.gain.value = 0.72;

      warmth.connect(master);
      master.connect(audioCtx.destination);
      masterBus = warmth;
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playSoftNote(freq, startOffset, duration, volume, endFreq) {
    const ac = ensureAudio();
    if (!ac || !masterBus) return;
    const now = ac.currentTime + startOffset;

    const osc = ac.createOscillator();
    const overtone = ac.createOscillator();
    const gain = ac.createGain();
    const overGain = ac.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
    }

    // Subtle soft octave shimmer for kalimba/marimba warmth
    overtone.type = 'sine';
    overtone.frequency.setValueAtTime(freq * 2, now);
    overGain.gain.setValueAtTime(0.14, now);

    const peak = volume || 0.075;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.022);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    overtone.connect(overGain);
    overGain.connect(gain);
    gain.connect(masterBus);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + duration + 0.04);
    overtone.stop(now + duration + 0.04);
  }

  function playGuessedSFX() {
    // Cozy warm C-major kalimba chord bloom
    playSoftNote(261.63, 0, 0.42, 0.055);
    playSoftNote(523.25, 0, 0.28, 0.08);
    playSoftNote(659.25, 0.075, 0.3, 0.075);
    playSoftNote(783.99, 0.15, 0.42, 0.08);
  }

  function playTurnStartSFX() {
    // Gentle warm two-note marimba chime
    playSoftNote(392.0, 0, 0.24, 0.065);
    playSoftNote(493.88, 0.095, 0.32, 0.07);
  }

  function playTickSFX() {
    // Very soft wooden wristwatch tick
    const ac = ensureAudio();
    if (!ac || !masterBus) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(195, now + 0.038);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.042, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.042);
    osc.connect(gain);
    gain.connect(masterBus);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  function playCloseSFX() {
    // Soft friendly bubble nudge
    playSoftNote(370, 0, 0.14, 0.06, 440);
  }

  function playGameOverSFX() {
    // Warm cozy Rhodes-like major-7th arpeggio
    const notes = [261.63, 329.63, 392.0, 493.88, 523.25];
    const times = [0, 0.09, 0.18, 0.27, 0.38];
    const durs = [0.45, 0.45, 0.48, 0.52, 0.72];
    notes.forEach((f, i) => playSoftNote(f, times[i], durs[i], 0.068));
  }

  function updateSoundUI() {
    dom.soundOnIcon.classList.toggle('hidden', state.muted);
    dom.soundOffIcon.classList.toggle('hidden', !state.muted);
    dom.soundToggleBtn.classList.toggle('muted', state.muted);
  }

  // ================= TOASTS & UTILITIES =================
  function showToast(text, kind) {
    const el = document.createElement('div');
    el.className = 'toast' + (kind ? ` ${kind}` : '');
    el.textContent = text;
    dom.toastContainer.appendChild(el);
    setTimeout(() => {
      el.style.transition = 'opacity 0.25s ease, transform 0.25s ease';
      el.style.opacity = '0';
      el.style.transform = 'translateY(8px)';
      setTimeout(() => el.remove(), 260);
    }, 2400);
  }

  function escapeHTML(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function pointsWord(n) {
    const abs = Math.abs(Math.floor(n || 0));
    const mod100 = abs % 100;
    const mod10 = abs % 10;
    if (mod100 >= 11 && mod100 <= 19) return 'очков';
    if (mod10 === 1) return 'очко';
    if (mod10 >= 2 && mod10 <= 4) return 'очка';
    return 'очков';
  }

  function getRoomUrl(code) {
    const url = new URL(window.location.href);
    url.searchParams.set('room', code);
    url.hash = '';
    return url.toString();
  }

  function copyRoomLink() {
    if (!state.roomCode) return;
    const link = getRoomUrl(state.roomCode);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(link).then(
        () => showToast('Ссылка на комнату скопирована!', 'success'),
        () => fallbackCopy(link)
      );
    } else {
      fallbackCopy(link);
    }
  }

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast('Ссылка на комнату скопирована!', 'success');
    } catch (_) {
      showToast(`Код комнаты: ${state.roomCode}`);
    }
    ta.remove();
  }

  function setHomeStatus(msg) {
    dom.homeStatus.textContent = msg || '';
  }

  function getNicknameValue() {
    const raw = dom.nicknameInput.value.trim().slice(0, 18);
    if (raw) return raw;
    const fallback = state.nickname || loadNickname();
    dom.nicknameInput.value = fallback;
    return fallback;
  }

  function getSelectedSettings() {
    const categories = Array.from(
      dom.categoriesGrid.querySelectorAll('input[type="checkbox"]:checked')
    ).map((el) => el.value);
    if (categories.length === 0) {
      categories.push('basic');
      const first = dom.categoriesGrid.querySelector('input[value="basic"]');
      if (first) first.checked = true;
    }

    const customWords = dom.customWordsInput.value
      .split(/[\s,;]+/)
      .map((w) => w.trim())
      .filter((w) => w.length >= 2)
      .slice(0, 150);

    const parsedRounds = parseInt(dom.roundsInput ? dom.roundsInput.value : state.rounds, 10);
    const parsedTime = parseInt(dom.drawTimeInput ? dom.drawTimeInput.value : state.drawTime, 10);
    state.rounds = Math.max(1, Math.min(20, Number.isNaN(parsedRounds) ? 3 : parsedRounds));
    state.drawTime = Math.max(15, Math.min(300, Number.isNaN(parsedTime) ? 75 : parsedTime));

    return {
      rounds: state.rounds,
      drawTime: state.drawTime,
      lang: state.lang,
      categories,
      customWords,
    };
  }

  function isHost() {
    return Boolean(state.room && state.playerId && state.room.hostId === state.playerId);
  }

  function isDrawer() {
    return Boolean(state.room && state.playerId && state.room.drawerId === state.playerId);
  }

  function getMe() {
    if (!state.room || !Array.isArray(state.room.players)) return null;
    return state.room.players.find((p) => p.id === state.playerId) || null;
  }

  function hasPlayerGuessed(p) {
    return Boolean(p && (p.guessed || p.hasGuessed));
  }

  function getPlayerName(p) {
    return (p && (p.nickname || p.name)) || 'Игрок';
  }

  // ================= CANVAS & DRAWING ENGINE =================
  function clearCanvasLocal() {
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
    ctx.restore();
  }

  function drawStrokeSegment(points, color, size, tool) {
    if (!Array.isArray(points) || points.length === 0) return;
    const strokeColor = tool === 'eraser' ? '#ffffff' : (color || '#000000');
    const lineWidth = Math.max(2, Number(size) || 8);

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = strokeColor;
    ctx.fillStyle = strokeColor;
    ctx.lineWidth = lineWidth;

    if (points.length === 1) {
      const px = points[0].x * CANVAS_W;
      const py = points[0].y * CANVAS_H;
      ctx.beginPath();
      ctx.arc(px, py, lineWidth / 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }

    ctx.beginPath();
    const p0x = points[0].x * CANVAS_W;
    const p0y = points[0].y * CANVAS_H;
    ctx.moveTo(p0x, p0y);

    if (points.length === 2) {
      ctx.lineTo(points[1].x * CANVAS_W, points[1].y * CANVAS_H);
    } else {
      for (let i = 1; i < points.length - 1; i++) {
        const cx = points[i].x * CANVAS_W;
        const cy = points[i].y * CANVAS_H;
        const nx = ((points[i].x + points[i + 1].x) * 0.5) * CANVAS_W;
        const ny = ((points[i].y + points[i + 1].y) * 0.5) * CANVAS_H;
        ctx.quadraticCurveTo(cx, cy, nx, ny);
      }
      const last = points[points.length - 1];
      ctx.lineTo(last.x * CANVAS_W, last.y * CANVAS_H);
    }

    ctx.stroke();
    ctx.restore();
  }

  function hexToRgba(hex) {
    let clean = String(hex || '#000000').replace('#', '').trim();
    if (clean.length === 3) {
      clean = clean[0] + clean[0] + clean[1] + clean[1] + clean[2] + clean[2];
    }
    const num = parseInt(clean, 16);
    if (Number.isNaN(num)) return [0, 0, 0, 255];
    return [(num >> 16) & 255, (num >> 8) & 255, num & 255, 255];
  }

  // Fast iterative scanline flood fill on canvas ImageData
  function floodFillNormalized(nx, ny, hexColor) {
    const startX = Math.max(0, Math.min(CANVAS_W - 1, Math.floor(nx * CANVAS_W)));
    const startY = Math.max(0, Math.min(CANVAS_H - 1, Math.floor(ny * CANVAS_H)));

    const img = ctx.getImageData(0, 0, CANVAS_W, CANVAS_H);
    const data = img.data;
    const width = CANVAS_W;
    const height = CANVAS_H;

    const [fr, fg, fb, fa] = hexToRgba(hexColor);
    const startOffset = (startY * width + startX) * 4;
    const tr = data[startOffset];
    const tg = data[startOffset + 1];
    const tb = data[startOffset + 2];
    const ta = data[startOffset + 3];

    if (
      Math.abs(tr - fr) <= 2 &&
      Math.abs(tg - fg) <= 2 &&
      Math.abs(tb - fb) <= 2 &&
      Math.abs(ta - fa) <= 2
    ) {
      return;
    }

    const tol = 30;
    const visited = new Uint8Array(width * height);

    function matches(pos) {
      if (visited[pos]) return false;
      const off = pos * 4;
      return (
        Math.abs(data[off] - tr) <= tol &&
        Math.abs(data[off + 1] - tg) <= tol &&
        Math.abs(data[off + 2] - tb) <= tol &&
        Math.abs(data[off + 3] - ta) <= tol
      );
    }

    function paint(pos) {
      visited[pos] = 1;
      const off = pos * 4;
      data[off] = fr;
      data[off + 1] = fg;
      data[off + 2] = fb;
      data[off + 3] = fa;
    }

    const stack = [startX, startY];

    while (stack.length > 0) {
      const y = stack.pop();
      let x = stack.pop();
      const rowBase = y * width;

      if (!matches(rowBase + x)) continue;

      let left = x;
      while (left > 0 && matches(rowBase + left - 1)) {
        left--;
      }

      let right = x;
      while (right < width - 1 && matches(rowBase + right + 1)) {
        right++;
      }

      let spanUp = false;
      let spanDown = false;

      for (let i = left; i <= right; i++) {
        paint(rowBase + i);

        if (y > 0) {
          const upMatch = matches(rowBase - width + i);
          if (!spanUp && upMatch) {
            stack.push(i, y - 1);
            spanUp = true;
          } else if (spanUp && !upMatch) {
            spanUp = false;
          }
        }

        if (y < height - 1) {
          const downMatch = matches(rowBase + width + i);
          if (!spanDown && downMatch) {
            stack.push(i, y + 1);
            spanDown = true;
          } else if (spanDown && !downMatch) {
            spanDown = false;
          }
        }
      }
    }

    ctx.putImageData(img, 0, 0);
  }

  function clearPreviewCanvas() {
    if (!dom.previewCanvas) return;
    const pctx = dom.previewCanvas.getContext('2d');
    if (pctx) pctx.clearRect(0, 0, CANVAS_W, CANVAS_H);
  }

  function snapShapePoint(start, end, shape, shiftKey) {
    if (!shiftKey) return end;
    const dx = (end.x - start.x) * CANVAS_W;
    const dy = (end.y - start.y) * CANVAS_H;
    if (shape === 'line') {
      const ang = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4);
      const len = Math.hypot(dx, dy);
      return {
        x: Math.max(0, Math.min(1, start.x + (Math.cos(ang) * len) / CANVAS_W)),
        y: Math.max(0, Math.min(1, start.y + (Math.sin(ang) * len) / CANVAS_H)),
      };
    }
    const side = Math.max(Math.abs(dx), Math.abs(dy));
    return {
      x: Math.max(0, Math.min(1, start.x + (Math.sign(dx || 1) * side) / CANVAS_W)),
      y: Math.max(0, Math.min(1, start.y + (Math.sign(dy || 1) * side) / CANVAS_H)),
    };
  }

  function drawShapeOnContext(targetCtx, shape, x0, y0, x1, y1, color, size) {
    const px0 = x0 * CANVAS_W;
    const py0 = y0 * CANVAS_H;
    const px1 = x1 * CANVAS_W;
    const py1 = y1 * CANVAS_H;

    targetCtx.save();
    targetCtx.strokeStyle = color || '#000000';
    targetCtx.lineWidth = Math.max(1, Number(size) || 8);
    targetCtx.lineCap = 'round';
    targetCtx.lineJoin = 'round';
    targetCtx.beginPath();

    if (shape === 'line') {
      targetCtx.moveTo(px0, py0);
      targetCtx.lineTo(px1, py1);
    } else if (shape === 'rect') {
      targetCtx.rect(px0, py0, px1 - px0, py1 - py0);
    } else if (shape === 'ellipse') {
      const cx = (px0 + px1) * 0.5;
      const cy = (py0 + py1) * 0.5;
      const rx = Math.abs(px1 - px0) * 0.5;
      const ry = Math.abs(py1 - py0) * 0.5;
      if (rx > 0.5 || ry > 0.5) {
        targetCtx.ellipse(cx, cy, Math.max(0.5, rx), Math.max(0.5, ry), 0, 0, Math.PI * 2);
      }
    } else if (shape === 'triangle') {
      const topX = (px0 + px1) * 0.5;
      targetCtx.moveTo(topX, py0);
      targetCtx.lineTo(px1, py1);
      targetCtx.lineTo(px0, py1);
      targetCtx.closePath();
    }

    targetCtx.stroke();
    targetCtx.restore();
  }

  function replayHistory(actions) {
    clearCanvasLocal();
    clearPreviewCanvas();
    if (!Array.isArray(actions)) return;
    for (const action of actions) {
      if (!action) continue;
      const kind = action.type || action.kind;
      if (kind === 'clear') {
        clearCanvasLocal();
      } else if (kind === 'shape') {
        drawShapeOnContext(ctx, action.shape, action.x0, action.y0, action.x1, action.y1, action.color, action.size);
      } else if (kind === 'fill' || (!kind && typeof action.x === 'number' && typeof action.y === 'number')) {
        floodFillNormalized(action.x, action.y, action.color);
      } else if (kind === 'stroke' || (!kind && Array.isArray(action.points))) {
        drawStrokeSegment(action.points, action.color, action.size, action.tool);
      }
    }
  }

  function getNormalizedPoint(ev) {
    const rect = dom.canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return { x: 0, y: 0 };
    const x = Math.max(0, Math.min(1, (ev.clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (ev.clientY - rect.top) / rect.height));
    return {
      x: Math.round(x * 10000) / 10000,
      y: Math.round(y * 10000) / 10000,
    };
  }

  function canDrawNow() {
    return Boolean(state.room && state.room.phase === 'drawing' && isDrawer());
  }

  function flushPendingStroke(force) {
    if (state.flushTimer) {
      clearTimeout(state.flushTimer);
      state.flushTimer = null;
    }

    if (state.pendingFlushPoints.length === 0) return;

    let pointsToSend = state.pendingFlushPoints;
    if (state.lastSentPoint) {
      pointsToSend = [state.lastSentPoint, ...pointsToSend];
    }

    if (!force && pointsToSend.length === 1 && state.isDrawingPointer) {
      state.pendingFlushPoints = pointsToSend;
      return;
    }

    const emitTool = state.tool === 'eraser' ? 'eraser' : 'brush';
    state.socket.emit('draw:stroke', {
      strokeId: state.currentStrokeId,
      points: pointsToSend,
      color: emitTool === 'eraser' ? '#ffffff' : state.color,
      size: state.size,
      tool: emitTool,
    });

    state.lastSentPoint = pointsToSend[pointsToSend.length - 1];
    state.pendingFlushPoints = [];
  }

  function scheduleFlush() {
    if (state.flushTimer) return;
    state.flushTimer = setTimeout(() => {
      flushPendingStroke(false);
    }, 28);
  }

  function onPointerDown(ev) {
    if (!canDrawNow() || ev.button === 2) return;
    ev.preventDefault();
    ensureAudio();

    const pt = getNormalizedPoint(ev);

    if (state.tool === 'fill') {
      floodFillNormalized(pt.x, pt.y, state.color);
      state.socket.emit('draw:fill', { x: pt.x, y: pt.y, color: state.color });
      return;
    }

    state.isDrawingPointer = true;
    state.activePointerId = ev.pointerId;
    try {
      dom.canvas.setPointerCapture(ev.pointerId);
    } catch (_) {}

    if (SHAPE_TOOLS.has(state.tool)) {
      state.shapeStart = pt;
      state.shapeEnd = pt;
      clearPreviewCanvas();
      return;
    }

    state.currentStroke = [pt];
    state.currentStrokeId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    state.pendingFlushPoints = [pt];
    state.lastSentPoint = null;

    drawStrokeSegment([pt], state.color, state.size, state.tool);
    scheduleFlush();
  }

  function onPointerMove(ev) {
    if (!state.isDrawingPointer || ev.pointerId !== state.activePointerId) return;
    if (!canDrawNow()) {
      finishPointerStroke();
      return;
    }
    ev.preventDefault();

    const pt = getNormalizedPoint(ev);

    if (SHAPE_TOOLS.has(state.tool) && state.shapeStart) {
      state.shapeEnd = snapShapePoint(state.shapeStart, pt, state.tool, ev.shiftKey);
      clearPreviewCanvas();
      if (dom.previewCanvas) {
        const pctx = dom.previewCanvas.getContext('2d');
        if (pctx) {
          drawShapeOnContext(
            pctx,
            state.tool,
            state.shapeStart.x,
            state.shapeStart.y,
            state.shapeEnd.x,
            state.shapeEnd.y,
            state.color,
            state.size
          );
        }
      }
      return;
    }

    const prev = state.currentStroke[state.currentStroke.length - 1];
    if (prev) {
      const dx = (pt.x - prev.x) * CANVAS_W;
      const dy = (pt.y - prev.y) * CANVAS_H;
      if (dx * dx + dy * dy < 3.5) return; // filter micro-jitter
    }

    state.currentStroke.push(pt);
    state.pendingFlushPoints.push(pt);

    const localSeg = state.currentStroke.slice(-3);
    drawStrokeSegment(localSeg, state.color, state.size, state.tool);

    if (state.pendingFlushPoints.length >= 8) {
      flushPendingStroke(false);
    } else {
      scheduleFlush();
    }
  }

  function finishPointerStroke() {
    if (!state.isDrawingPointer) return;
    state.isDrawingPointer = false;
    if (state.activePointerId !== null) {
      try {
        dom.canvas.releasePointerCapture(state.activePointerId);
      } catch (_) {}
      state.activePointerId = null;
    }

    if (SHAPE_TOOLS.has(state.tool) && state.shapeStart && state.shapeEnd) {
      const s = state.shapeStart;
      const e = state.shapeEnd;
      clearPreviewCanvas();
      const dist = Math.hypot((e.x - s.x) * CANVAS_W, (e.y - s.y) * CANVAS_H);
      if (dist >= 2) {
        drawShapeOnContext(ctx, state.tool, s.x, s.y, e.x, e.y, state.color, state.size);
        state.socket.emit('draw:shape', {
          shape: state.tool,
          x0: s.x,
          y0: s.y,
          x1: e.x,
          y1: e.y,
          color: state.color,
          size: state.size,
        });
      }
      state.shapeStart = null;
      state.shapeEnd = null;
      return;
    }

    flushPendingStroke(true);
    state.currentStroke = [];
    state.lastSentPoint = null;
  }

  // ================= BUILD TOOLBAR & HOME UI =================
  function buildColorPalette() {
    dom.colorPalette.innerHTML = '';
    PALETTE.forEach((hex) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'color-swatch' + (hex === state.color ? ' active' : '');
      btn.style.backgroundColor = hex;
      btn.title = hex;
      btn.setAttribute('aria-label', `Цвет ${hex}`);
      btn.addEventListener('click', () => {
        state.color = hex;
        if (state.tool === 'eraser') {
          setActiveTool('brush');
        }
        dom.colorPalette.querySelectorAll('.color-swatch').forEach((s) => s.classList.remove('active'));
        btn.classList.add('active');
      });
      dom.colorPalette.appendChild(btn);
    });

    // Custom rainbow color picker swatch
    const customLabel = document.createElement('label');
    customLabel.className = 'color-swatch custom-color-swatch';
    customLabel.title = 'Выбрать свой цвет';
    customLabel.setAttribute('aria-label', 'Выбрать свой цвет');

    const colorInput = document.createElement('input');
    colorInput.type = 'color';
    colorInput.id = 'customColorInput';
    colorInput.value = state.color;

    const previewDot = document.createElement('span');
    previewDot.className = 'custom-color-dot';
    previewDot.style.backgroundColor = state.color;

    colorInput.addEventListener('input', () => {
      state.color = colorInput.value;
      previewDot.style.backgroundColor = state.color;
      if (state.tool === 'eraser') {
        setActiveTool('brush');
      }
      dom.colorPalette.querySelectorAll('.color-swatch').forEach((s) => s.classList.remove('active'));
      customLabel.classList.add('active');
    });

    customLabel.appendChild(colorInput);
    customLabel.appendChild(previewDot);
    dom.colorPalette.appendChild(customLabel);
  }

  function setActiveTool(tool) {
    state.tool = tool;
    document.querySelectorAll('.tool-btn[data-tool]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tool === tool);
    });
  }

  function renderHomeAvatar() {
    dom.homeAvatarPreview.innerHTML = window.renderAvatarSVG(state.avatar);
  }

  function cycleAvatar() {
    state.avatar = (state.avatar + 1) % window.AVATAR_COUNT;
    localStorage.setItem(STORAGE_KEYS.avatar, String(state.avatar));
    renderHomeAvatar();
  }

  // ================= RENDERING GAME UI =================
  function showScreen(name) {
    const isGame = name === 'game';
    dom.homeScreen.classList.toggle('hidden', isGame);
    dom.gameScreen.classList.toggle('hidden', !isGame);
  }

  function renderPlayersList(room) {
    const players = Array.isArray(room.players) ? [...room.players] : [];
    players.sort((a, b) => (b.score || 0) - (a.score || 0));

    dom.playersCountBadge.textContent = String(players.length);
    dom.playersList.innerHTML = '';

    players.forEach((p, idx) => {
      const li = document.createElement('li');
      const isDrawing = (room.phase === 'drawing' || room.phase === 'choosing') && p.id === room.drawerId;
      const guessed = hasPlayerGuessed(p) && (room.phase === 'drawing' || room.phase === 'round_end');
      const offline = p.connected === false;

      li.className = 'player-row';
      if (isDrawing) li.classList.add('is-drawing');
      if (guessed) li.classList.add('has-guessed');
      if (offline) li.classList.add('is-offline');

      const score = Number(p.score) || 0;
      const roundScore = Number(p.roundScore) || 0;
      const rank = idx + 1;
      const showMedal = score > 0 && rank <= 3;

      let badgeHtml = '';
      if (isDrawing) {
        badgeHtml = `<span class="drawer-badge" title="Рисует">✎</span>`;
      } else if (guessed) {
        badgeHtml = `<span class="guessed-badge" title="Угадал(а)!">✓</span>`;
      }

      const medalHtml = showMedal ? `<span class="medal-badge medal-${rank}">${rank}</span>` : '';
      const hostIcon = p.id === room.hostId ? `<span class="crown-icon" title="Ведущий">👑</span>` : '';
      const youTag = p.id === state.playerId ? `<span class="you-tag">ВЫ</span>` : '';
      const guessedPill = guessed
        ? `<span class="guessed-pill">✓ Угадал${roundScore > 0 ? ` +${roundScore}` : ''}</span>`
        : '';

      li.innerHTML = `
        <div class="player-avatar-wrap">
          ${window.renderAvatarSVG(p.avatar)}
          ${medalHtml}
          ${badgeHtml}
        </div>
        <div class="player-info">
          <div class="player-name">${hostIcon}<span>${escapeHTML(getPlayerName(p))}</span>${youTag}</div>
          <div class="player-score">${score} ${pointsWord(score)}${guessedPill}</div>
        </div>
      `;
      dom.playersList.appendChild(li);
    });
  }

  function renderHeader(room) {
    const round = room.round || 1;
    const total = room.totalRounds || (room.settings && room.settings.rounds) || 3;
    dom.roundIndicator.textContent = room.phase === 'lobby'
      ? `Лобби • ${total} р.`
      : `Раунд ${round}/${total}`;

    dom.topbarRoomCode.textContent = room.code || state.roomCode || '----';

    if (room.phase === 'drawing') {
      if (isDrawer() && state.secretWord) {
        dom.wordDisplay.innerHTML = `<span class="secret-word-pill">🎨 ${escapeHTML(state.secretWord)}</span>`;
      } else {
        const mask = room.wordMask || '';
        const formattedMask = mask.includes(' ') ? mask : mask.split('').join(' ');
        const len = room.wordLength || mask.replace(/\s+/g, '').length;
        const lenBadge = len > 0 ? `<span class="word-len-badge">${len}</span>` : '';
        dom.wordDisplay.innerHTML = `<span class="word-mask-text">${escapeHTML(formattedMask || '_ _ _ _')}</span>${lenBadge}`;
      }
    } else if (room.phase === 'countdown') {
      dom.wordDisplay.innerHTML = `<span class="word-mask-text" style="letter-spacing:0.06em;">СТАРТ ИГРЫ!</span>`;
    } else if (room.phase === 'choosing') {
      dom.wordDisplay.innerHTML = `<span class="word-mask-text" style="letter-spacing:0.06em;">ВЫБОР СЛОВА</span>`;
    } else if (room.phase === 'round_end') {
      dom.wordDisplay.innerHTML = room.lastWord
        ? `<span class="secret-word-pill">${escapeHTML(room.lastWord)}</span>`
        : `<span class="word-mask-text" style="letter-spacing:0.06em;">РАУНД ЗАВЕРШЁН</span>`;
    } else if (room.phase === 'game_over') {
      dom.wordDisplay.innerHTML = `<span class="word-mask-text" style="letter-spacing:0.06em;">ИТОГИ ИГРЫ</span>`;
    } else {
      dom.wordDisplay.innerHTML = `<span class="word-mask-text" style="letter-spacing:0.06em;">ОЖИДАНИЕ ИГРОКОВ</span>`;
    }
  }

  function renderTimer(timeLeft, totalTime) {
    const safeLeft = Math.max(0, Math.ceil(Number(timeLeft) || 0));
    const safeTotal = Math.max(1, Number(totalTime) || 1);
    const ratio = Math.max(0, Math.min(1, safeLeft / safeTotal));
    const urgent = state.room && state.room.phase === 'drawing' && safeLeft > 0 && safeLeft <= 10;

    if (state.room && state.room.phase === 'lobby') {
      dom.timerBadge.textContent = '--';
      dom.timerBadge.classList.remove('urgent');
      dom.timerBarFill.style.width = '100%';
      dom.timerBarFill.classList.remove('urgent');
      return;
    }

    dom.timerBadge.textContent = `${safeLeft} с`;
    dom.timerBadge.classList.toggle('urgent', urgent);
    dom.timerBarFill.style.width = `${(ratio * 100).toFixed(2)}%`;
    dom.timerBarFill.classList.toggle('urgent', urgent);

    if (urgent && safeLeft !== state.lastTickSecond) {
      state.lastTickSecond = safeLeft;
      playTickSFX();
    } else if (!urgent) {
      state.lastTickSecond = null;
    }
  }

  function renderOverlays(room) {
    const phase = room.phase || 'lobby';
    dom.overlayLobby.classList.toggle('hidden', phase !== 'lobby');
    if (dom.overlayCountdown) {
      dom.overlayCountdown.classList.toggle('hidden', phase !== 'countdown');
    }
    dom.overlayChoosing.classList.toggle('hidden', phase !== 'choosing');
    dom.overlayRoundEnd.classList.toggle('hidden', phase !== 'round_end');
    dom.overlayGameOver.classList.toggle('hidden', phase !== 'game_over');

    if (phase === 'countdown' && dom.countdownNumber) {
      const n = Math.max(1, Math.ceil(Number(room.timeLeft) || 3));
      dom.countdownNumber.textContent = String(n);
    }

    if (phase === 'lobby') {
      dom.lobbyCodeValue.textContent = room.code || state.roomCode || '----';
      const count = Array.isArray(room.players) ? room.players.length : 0;
      dom.lobbyPlayersText.textContent =
        count < 2
          ? `Ждём игроков... (${count}/2 минимум)`
          : `Игроков готово: ${count}`;

      const s = room.settings || {};
      const chips = [];
      chips.push(`Раунды: ${s.rounds || room.totalRounds || 3}`);
      chips.push(`Время: ${s.drawTime || room.drawTime || 75} с`);
      if (Array.isArray(s.categories) && s.categories.length > 0) {
        const names = s.categories.map((c) => CATEGORY_LABELS[c] || c).join(', ');
        chips.push(`Темы: ${names}`);
      }
      if (Array.isArray(s.customWords) && s.customWords.length > 0) {
        chips.push(`Свои слова: ${s.customWords.length}`);
      }
      dom.lobbySettingsSummary.innerHTML = chips
        .map((c) => `<span class="summary-chip">${escapeHTML(c)}</span>`)
        .join('');

      const host = isHost();
      dom.startGameBtn.classList.toggle('hidden', !host);
      dom.startGameBtn.disabled = count < 2;
      dom.lobbyHostWaiting.classList.toggle('hidden', host);
    }

    if (phase === 'choosing') {
      const amDrawer = isDrawer();
      dom.choosingDrawerBox.classList.toggle('hidden', !amDrawer);
      dom.choosingOtherBox.classList.toggle('hidden', amDrawer);
      if (!amDrawer) {
        const drawer = (room.players || []).find((p) => p.id === room.drawerId);
        dom.choosingDrawerAvatar.innerHTML = window.renderAvatarSVG(drawer ? drawer.avatar : 0);
        dom.choosingDrawerName.textContent = `Ход игрока ${getPlayerName(drawer)}`;
      }
    }

    if (phase === 'round_end') {
      dom.revealedWordBox.textContent = room.lastWord ? room.lastWord.toUpperCase() : '—';
      dom.roundGainsContainer.innerHTML = '';
      state.roundGains.forEach((g) => {
        const span = document.createElement('span');
        span.className = 'gain-chip';
        span.textContent = `${g.name}: +${g.delta}`;
        dom.roundGainsContainer.appendChild(span);
      });
    }

    if (phase === 'game_over') {
      const podium = Array.isArray(room.podium) && room.podium.length > 0
        ? room.podium
        : [...(room.players || [])].sort((a, b) => (b.score || 0) - (a.score || 0)).slice(0, 3);

      // Display order: 2nd, 1st, 3rd
      const ordered = [];
      if (podium[1]) ordered.push({ place: 2, player: podium[1] });
      if (podium[0]) ordered.push({ place: 1, player: podium[0] });
      if (podium[2]) ordered.push({ place: 3, player: podium[2] });

      dom.podiumContainer.innerHTML = ordered
        .map(({ place, player }) => `
          <div class="podium-slot place-${place}">
            <div class="podium-avatar">${window.renderAvatarSVG(player.avatar)}</div>
            <div class="podium-name">${escapeHTML(getPlayerName(player))}</div>
            <div class="podium-score">${Number(player.score) || 0} ${pointsWord(player.score)}</div>
            <div class="podium-step">${place}</div>
          </div>
        `)
        .join('');

      const host = isHost();
      dom.restartGameBtn.classList.toggle('hidden', !host);
      dom.gameOverWaitText.classList.toggle('hidden', host);
    }
  }

  function renderToolbarAndInput(room) {
    const canDraw = room.phase === 'drawing' && isDrawer();
    dom.drawToolbar.classList.toggle('hidden', !canDraw);
    dom.canvas.classList.toggle('is-drawer-active', canDraw);

    const me = getMe();
    const guessed = hasPlayerGuessed(me);

    if (room.phase === 'drawing') {
      if (isDrawer()) {
        dom.guessInput.disabled = true;
        dom.guessInput.placeholder = 'Вы рисуете...';
      } else if (guessed) {
        dom.guessInput.disabled = false;
        dom.guessInput.placeholder = 'Чат угадавших...';
      } else {
        dom.guessInput.disabled = false;
        dom.guessInput.placeholder = 'Введите ответ...';
      }
    } else if (room.phase === 'choosing') {
      dom.guessInput.disabled = true;
      dom.guessInput.placeholder = 'Выбирается слово...';
    } else if (room.phase === 'lobby') {
      dom.guessInput.disabled = false;
      dom.guessInput.placeholder = 'Сообщение в лобби...';
    } else {
      dom.guessInput.disabled = true;
      dom.guessInput.placeholder = 'Ожидание рисунка';
    }
  }

  function renderRoomState(room) {
    const prevPhase = state.prevPhase;
    const prevScores = state.prevScores;

    // Capture round gains when entering round_end
    if (room.phase === 'round_end' && prevPhase !== 'round_end') {
      const gains = [];
      (room.players || []).forEach((p) => {
        const before = prevScores[p.id] || 0;
        const delta = (Number(p.score) || 0) - before;
        if (delta > 0) gains.push({ name: getPlayerName(p), delta });
      });
      gains.sort((a, b) => b.delta - a.delta);
      state.roundGains = gains;
    }

    // Track score snapshot when starting a drawing turn
    if (room.phase === 'choosing' && prevPhase !== 'choosing') {
      state.secretWord = null;
      clearCanvasLocal();
      playTurnStartSFX();
    }

    if (room.phase === 'drawing' && prevPhase !== 'drawing') {
      const snap = {};
      (room.players || []).forEach((p) => {
        snap[p.id] = Number(p.score) || 0;
      });
      state.prevScores = snap;
      if (!isDrawer()) {
        state.secretWord = null;
      }
    }

    if (room.phase === 'game_over' && prevPhase !== 'game_over') {
      playGameOverSFX();
    }

    if (room.phase === 'lobby' && prevPhase !== 'lobby') {
      state.secretWord = null;
      state.prevScores = {};
      state.roundGains = [];
      clearCanvasLocal();
    }

    state.room = room;
    state.roomCode = room.code || state.roomCode;
    state.prevPhase = room.phase;

    if (typeof room.timeLeft === 'number') {
      state.timeLeft = room.timeLeft;
      if (room.phase === 'drawing') {
        state.totalTime = room.drawTime || (room.settings && room.settings.drawTime) || state.totalTime || 75;
      } else if (room.phase === 'countdown') {
        state.totalTime = 3;
      } else if (room.phase === 'choosing' && room.timeLeft > 0 && prevPhase !== 'choosing') {
        state.totalTime = Math.max(room.timeLeft, 15);
      } else if (room.phase === 'round_end' && room.timeLeft > 0 && prevPhase !== 'round_end') {
        state.totalTime = Math.max(room.timeLeft, 5);
      }
    }

    renderHeader(room);
    renderPlayersList(room);
    renderOverlays(room);
    renderToolbarAndInput(room);
    renderTimer(state.timeLeft, state.totalTime);
  }

  // ================= CHAT & LOGS =================
  function appendChatMessage(msg) {
    if (!msg) return;
    const type = msg.type || 'chat';
    const item = document.createElement('div');
    item.className = `feed-item type-${type}`;

    if (type === 'system') {
      item.innerHTML = `<span class="feed-icon">i</span><span>${escapeHTML(msg.text || '')}</span>`;
    } else if (type === 'correct') {
      const author = msg.author ? `<strong>${escapeHTML(msg.author)}</strong> ` : '';
      const ptsHtml = msg.points ? `<span class="pts-pill">+${escapeHTML(String(msg.points))}</span>` : '';
      const body = msg.text || 'угадал(а) слово!';
      item.innerHTML = `<span class="feed-icon">✓</span><span>${author}${escapeHTML(body)}${ptsHtml}</span>`;
      playGuessedSFX();
    } else if (type === 'close') {
      const author = msg.author ? `<strong>${escapeHTML(msg.author)}:</strong> ` : '';
      item.innerHTML = `<span class="feed-icon">!</span><span>${author}${escapeHTML(msg.text || 'Почти!')}</span>`;
      playCloseSFX();
    } else if (type === 'guessed_chat') {
      const author = msg.author ? `<span class="feed-author">${escapeHTML(msg.author)}:</span> ` : '';
      item.innerHTML = `<span class="feed-icon" style="background:#ede9fe;color:#7c3aed;">★</span><span>${author}${escapeHTML(msg.text || '')}</span>`;
    } else {
      const author = msg.author ? `<span class="feed-author">${escapeHTML(msg.author)}:</span> ` : '';
      item.innerHTML = `<span>${author}${escapeHTML(msg.text || '')}</span>`;
    }

    dom.chatFeed.appendChild(item);
    dom.chatFeed.scrollTop = dom.chatFeed.scrollHeight;

    // Trim very long chat feeds
    while (dom.chatFeed.children.length > 150) {
      dom.chatFeed.firstChild.remove();
    }
  }

  function appendLogEvent(ev) {
    if (!ev) return;
    const item = document.createElement('div');
    item.className = 'feed-item type-log';
    const icon = ev.icon || 'i';
    item.innerHTML = `<span class="feed-icon">${escapeHTML(icon)}</span><span>${escapeHTML(ev.text || '')}</span>`;
    dom.logFeed.appendChild(item);
    dom.logFeed.scrollTop = dom.logFeed.scrollHeight;

    while (dom.logFeed.children.length > 120) {
      dom.logFeed.firstChild.remove();
    }
  }

  // ================= SOCKET CONNECTION & EVENTS =================
  function bindSocketEvents(socket) {
    socket.on('room:state', (room) => {
      if (!room) return;
      renderRoomState(room);
    });

    socket.on('game:wordChoices', (payload) => {
      const words = (payload && Array.isArray(payload.words)) ? payload.words : [];
      if (payload && typeof payload.timeLeft === 'number') {
        state.timeLeft = payload.timeLeft;
        state.totalTime = Math.max(payload.timeLeft, 10);
        renderTimer(state.timeLeft, state.totalTime);
      }

      dom.wordChoicesContainer.innerHTML = '';
      words.forEach((word) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'pill-btn btn-yellow word-choice-btn';
        btn.textContent = word;
        btn.addEventListener('click', () => {
          ensureAudio();
          state.secretWord = word;
          socket.emit('game:chooseWord', { word });
          dom.wordChoicesContainer.querySelectorAll('button').forEach((b) => {
            b.disabled = true;
          });
        });
        dom.wordChoicesContainer.appendChild(btn);
      });

      if (dom.drawerCustomWordInput) {
        dom.drawerCustomWordInput.value = '';
        dom.drawerCustomWordInput.disabled = false;
      }
      if (dom.drawerCustomWordBtn) {
        dom.drawerCustomWordBtn.disabled = false;
      }

      dom.overlayChoosing.classList.remove('hidden');
      dom.choosingDrawerBox.classList.remove('hidden');
      dom.choosingOtherBox.classList.add('hidden');
    });

    socket.on('game:secretWord', (payload) => {
      if (payload && payload.word) {
        state.secretWord = payload.word;
        if (state.room) renderHeader(state.room);
      }
    });

    socket.on('game:timer', (payload) => {
      if (!payload) return;
      if (typeof payload.totalTime === 'number' && payload.totalTime > 0) {
        state.totalTime = payload.totalTime;
      }
      if (typeof payload.timeLeft === 'number') {
        state.timeLeft = payload.timeLeft;
      }
      if (state.room && state.room.phase === 'countdown' && dom.countdownNumber) {
        const n = Math.max(1, Math.ceil(Number(payload.timeLeft) || 1));
        dom.countdownNumber.textContent = String(n);
        dom.countdownNumber.style.animation = 'none';
        void dom.countdownNumber.offsetWidth;
        dom.countdownNumber.style.animation = '';
        playTickSFX();
      }
      if (typeof payload.wordMask === 'string' && state.room && !isDrawer()) {
        state.room.wordMask = payload.wordMask;
        renderHeader(state.room);
      }
      renderTimer(state.timeLeft, state.totalTime);
    });

    socket.on('draw:stroke', (payload) => {
      if (!payload) return;
      drawStrokeSegment(payload.points, payload.color, payload.size, payload.tool);
    });

    socket.on('draw:fill', (payload) => {
      if (!payload) return;
      floodFillNormalized(payload.x, payload.y, payload.color);
    });

    socket.on('draw:shape', (payload) => {
      if (!payload) return;
      drawShapeOnContext(ctx, payload.shape, payload.x0, payload.y0, payload.x1, payload.y1, payload.color, payload.size);
    });

    socket.on('draw:history', (payload) => {
      replayHistory(payload && payload.actions);
    });

    socket.on('chat:message', (msg) => {
      appendChatMessage(msg);
    });

    socket.on('log:event', (ev) => {
      appendLogEvent(ev);
    });

    socket.on('disconnect', (reason) => {
      if (state.roomCode && reason !== 'io client disconnect') {
        showToast('Соединение потеряно, переподключение...', 'error');
      }
    });
  }

  function initSocket() {
    if (state.socket) {
      state.socket.removeAllListeners();
      state.socket.disconnect();
    }
    const socket = io();
    state.socket = socket;
    bindSocketEvents(socket);
    return socket;
  }

  function enterRoom(code, playerId) {
    state.roomCode = code;
    state.playerId = playerId;
    state.secretWord = null;
    state.prevPhase = null;
    state.prevScores = {};
    state.roundGains = [];
    dom.chatFeed.innerHTML = '';
    dom.logFeed.innerHTML = '';
    clearCanvasLocal();
    closeRoomsModal();
    setHomeStatus('');
    dom.topbarRoomCode.textContent = code;
    showScreen('game');

    const url = new URL(window.location.href);
    url.searchParams.set('room', code);
    window.history.replaceState({}, '', url.toString());
  }

  function leaveRoom() {
    finishPointerStroke();
    state.roomCode = null;
    state.playerId = null;
    state.room = null;
    state.secretWord = null;
    state.prevPhase = null;
    state.prevScores = {};
    state.roundGains = [];
    clearCanvasLocal();

    const url = new URL(window.location.href);
    url.searchParams.delete('room');
    window.history.replaceState({}, '', url.toString());

    initSocket();
    showScreen('home');
  }

  // ================= ACTIONS =================
  function handleCreateRoom() {
    ensureAudio();
    const nickname = getNicknameValue();
    saveProfile(nickname, state.avatar);
    const settings = getSelectedSettings();

    dom.createRoomBtn.disabled = true;
    setHomeStatus('');

    state.socket.emit(
      'room:create',
      { nickname, avatar: state.avatar, settings },
      (res) => {
        dom.createRoomBtn.disabled = false;
        if (!res || !res.ok) {
          const err = (res && res.error) || 'Не удалось создать комнату';
          setHomeStatus(err);
          showToast(err, 'error');
          return;
        }
        enterRoom(res.code, res.playerId);
        showToast(`Комната ${res.code} создана!`, 'success');
      }
    );
  }

  function handleJoinRoom(overrideCode) {
    ensureAudio();
    const nickname = getNicknameValue();
    const code = String(overrideCode || dom.roomCodeInput.value || '')
      .trim()
      .toUpperCase();

    if (!code) {
      setHomeStatus('Введите код комнаты или выберите из списка');
      dom.roomCodeInput.focus();
      return;
    }

    saveProfile(nickname, state.avatar);
    dom.joinRoomBtn.disabled = true;
    setHomeStatus('');

    state.socket.emit(
      'room:join',
      { code, nickname, avatar: state.avatar },
      (res) => {
        dom.joinRoomBtn.disabled = false;
        if (!res || !res.ok) {
          const err = (res && res.error) || 'Комната не найдена';
          setHomeStatus(err);
          showToast(err, 'error');
          return;
        }
        dom.joinRoomBtn.classList.remove('pulse-join');
        enterRoom(res.code || code, res.playerId);
      }
    );
  }

  function openRoomsModal() {
    dom.roomsModal.classList.remove('hidden');
    loadRoomsList();
  }

  function closeRoomsModal() {
    dom.roomsModal.classList.add('hidden');
  }

  function loadRoomsList() {
    dom.roomsList.innerHTML = `<div class="rooms-empty">Загрузка комнат...</div>`;
    state.socket.emit('room:list', {}, (res) => {
      const rooms = (res && Array.isArray(res.rooms)) ? res.rooms : [];
      if (rooms.length === 0) {
        dom.roomsList.innerHTML = `<div class="rooms-empty">Активных комнат пока нет — создайте свою!</div>`;
        return;
      }

      dom.roomsList.innerHTML = '';
      rooms.forEach((r) => {
        const div = document.createElement('div');
        div.className = 'room-item';
        const phaseLabel = PHASE_LABELS[r.phase] || r.phase || 'Игра';
        const playingClass = r.phase && r.phase !== 'lobby' ? ' playing' : '';
        const count = Number(r.playersCount) || 0;
        const max = Number(r.maxPlayers) || 12;
        const isFull = count >= max;

        div.innerHTML = `
          <div class="room-item-meta">
            <div class="room-item-title">
              <span>${escapeHTML(r.code)}</span>
              <span class="room-phase-tag${playingClass}">${escapeHTML(phaseLabel)}</span>
            </div>
            <div class="room-item-sub">Ведущий: ${escapeHTML(r.hostName || '—')} • Игроки: ${count}/${max}</div>
          </div>
          <button type="button" class="pill-btn btn-yellow btn-sm" ${isFull ? 'disabled' : ''}>${isFull ? 'Полно' : 'Войти'}</button>
        `;

        const joinBtn = div.querySelector('button');
        joinBtn.addEventListener('click', () => {
          dom.roomCodeInput.value = r.code;
          handleJoinRoom(r.code);
        });

        dom.roomsList.appendChild(div);
      });
    });
  }

  // ================= EVENT BINDINGS =================
  function bindUIEvents() {
    // Avatar cycle
    dom.avatarPicker.addEventListener('click', cycleAvatar);
    dom.avatarPicker.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        cycleAvatar();
      }
    });
    dom.avatarNextBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      cycleAvatar();
    });

    // Save nickname changes
    dom.nicknameInput.addEventListener('input', () => {
      const val = dom.nicknameInput.value.trim().slice(0, 18);
      if (val) localStorage.setItem(STORAGE_KEYS.nick, val);
    });

    dom.roomCodeInput.addEventListener('input', () => {
      dom.roomCodeInput.value = dom.roomCodeInput.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
      setHomeStatus('');
    });

    dom.roomCodeInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') handleJoinRoom();
    });

    dom.nicknameInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        if (dom.roomCodeInput.value.trim()) handleJoinRoom();
        else handleCreateRoom();
      }
    });

    // Segmented controls + manual keyboard inputs (Rounds & Draw time)
    dom.roundsGroup.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-rounds]');
      if (!btn) return;
      state.rounds = Number(btn.dataset.rounds) || 3;
      if (dom.roundsInput) dom.roundsInput.value = String(state.rounds);
      dom.roundsGroup.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
    });

    if (dom.roundsInput) {
      dom.roundsInput.addEventListener('input', () => {
        const val = parseInt(dom.roundsInput.value, 10);
        if (!Number.isNaN(val)) {
          state.rounds = Math.max(1, Math.min(20, val));
        }
        dom.roundsGroup.querySelectorAll('.seg-btn').forEach((b) => {
          b.classList.toggle('active', Number(b.dataset.rounds) === val);
        });
      });
    }

    dom.drawTimeGroup.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-time]');
      if (!btn) return;
      state.drawTime = Number(btn.dataset.time) || 75;
      if (dom.drawTimeInput) dom.drawTimeInput.value = String(state.drawTime);
      dom.drawTimeGroup.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
    });

    if (dom.drawTimeInput) {
      dom.drawTimeInput.addEventListener('input', () => {
        const val = parseInt(dom.drawTimeInput.value, 10);
        if (!Number.isNaN(val)) {
          state.drawTime = Math.max(15, Math.min(300, val));
        }
        dom.drawTimeGroup.querySelectorAll('.seg-btn').forEach((b) => {
          b.classList.toggle('active', Number(b.dataset.time) === val);
        });
      });
    }

    if (dom.langGroup) {
      dom.langGroup.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-lang]');
        if (!btn) return;
        state.lang = btn.dataset.lang === 'en' ? 'en' : 'ru';
        dom.langGroup.querySelectorAll('.seg-btn').forEach((b) => b.classList.toggle('active', b === btn));
      });
    }

    // Home main buttons
    dom.createRoomBtn.addEventListener('click', handleCreateRoom);
    dom.joinRoomBtn.addEventListener('click', () => handleJoinRoom());
    dom.openRoomsBtn.addEventListener('click', openRoomsModal);

    // Rooms modal
    dom.refreshRoomsBtn.addEventListener('click', loadRoomsList);
    dom.closeRoomsModalBtn.addEventListener('click', closeRoomsModal);
    dom.roomsModal.addEventListener('click', (e) => {
      if (e.target === dom.roomsModal) closeRoomsModal();
    });

    // Info modal
    dom.infoBtn.addEventListener('click', () => dom.infoModal.classList.remove('hidden'));
    dom.closeInfoModalBtn.addEventListener('click', () => dom.infoModal.classList.add('hidden'));
    dom.infoModal.addEventListener('click', (e) => {
      if (e.target === dom.infoModal) dom.infoModal.classList.add('hidden');
    });

    // Topbar controls
    dom.soundToggleBtn.addEventListener('click', () => {
      state.muted = !state.muted;
      localStorage.setItem(STORAGE_KEYS.muted, state.muted ? '1' : '0');
      updateSoundUI();
      if (!state.muted) playTickSFX();
    });

    dom.copyLinkTopBtn.addEventListener('click', copyRoomLink);
    dom.copyLinkLobbyBtn.addEventListener('click', copyRoomLink);

    dom.exitBtn.addEventListener('click', () => {
      if (!state.roomCode) return;
      if (state.room && state.room.phase !== 'lobby' && state.room.phase !== 'game_over') {
        if (!window.confirm('Выйти из текущей игры?')) return;
      }
      leaveRoom();
    });

    // Lobby / Game Over actions
    dom.startGameBtn.addEventListener('click', () => {
      ensureAudio();
      state.socket.emit('room:start', {});
    });

    dom.restartGameBtn.addEventListener('click', () => {
      ensureAudio();
      state.socket.emit('room:restart', {});
    });

    // Guess / Chat form
    dom.guessForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (dom.guessInput.disabled) return;
      const text = dom.guessInput.value.trim();
      if (!text) return;
      ensureAudio();
      state.socket.emit('chat:guess', { text });
      dom.guessInput.value = '';
    });

    // Custom 4th word choice form (drawer only)
    if (dom.customWordForm) {
      dom.customWordForm.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!state.room || state.room.phase !== 'choosing' || !isDrawer()) return;
        const raw = (dom.drawerCustomWordInput ? dom.drawerCustomWordInput.value : '').trim().replace(/\s+/g, ' ');
        const cleaned = raw.replace(/[^a-zA-Zа-яА-ЯёЁ0-9\s-]/g, '').trim();
        if (cleaned.length < 2) {
          showToast('Слово должно быть минимум 2 буквы', 'error');
          return;
        }
        ensureAudio();
        const lower = cleaned.toLowerCase();
        state.secretWord = lower;
        state.socket.emit('game:chooseWord', { word: lower, custom: true });
        dom.wordChoicesContainer.querySelectorAll('button').forEach((b) => {
          b.disabled = true;
        });
        if (dom.drawerCustomWordInput) dom.drawerCustomWordInput.disabled = true;
        if (dom.drawerCustomWordBtn) dom.drawerCustomWordBtn.disabled = true;
      });
    }

    // Drawing pointer events
    dom.canvas.addEventListener('pointerdown', onPointerDown);
    dom.canvas.addEventListener('pointermove', onPointerMove);
    dom.canvas.addEventListener('pointerup', finishPointerStroke);
    dom.canvas.addEventListener('pointercancel', finishPointerStroke);
    dom.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    // Toolbar tools & sizes
    dom.sizeGroup.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-size]');
      if (!btn) return;
      state.size = Number(btn.dataset.size) || 9;
      dom.sizeGroup.querySelectorAll('.size-btn').forEach((b) => b.classList.toggle('active', b === btn));
    });

    document.querySelectorAll('.tool-btn[data-tool]').forEach((btn) => {
      btn.addEventListener('click', () => setActiveTool(btn.dataset.tool));
    });

    dom.undoBtn.addEventListener('click', () => {
      if (!canDrawNow()) return;
      state.socket.emit('draw:undo', {});
    });

    if (dom.redoBtn) {
      dom.redoBtn.addEventListener('click', () => {
        if (!canDrawNow()) return;
        state.socket.emit('draw:redo', {});
      });
    }

    dom.clearCanvasBtn.addEventListener('click', () => {
      if (!canDrawNow()) return;
      clearCanvasLocal();
      state.socket.emit('draw:clear', {});
    });

    // Keyboard shortcuts (Ctrl+Z Undo, Ctrl+Y / Ctrl+Shift+Z Redo)
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeRoomsModal();
        dom.infoModal.classList.add('hidden');
        return;
      }

      const tag = (e.target && e.target.tagName) || '';
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if ((e.ctrlKey || e.metaKey) && canDrawNow()) {
        if (e.code === 'KeyZ') {
          e.preventDefault();
          state.socket.emit(e.shiftKey ? 'draw:redo' : 'draw:undo', {});
        } else if (e.code === 'KeyY') {
          e.preventDefault();
          state.socket.emit('draw:redo', {});
        }
      }
    });
  }

  // ================= INIT =================
  function init() {
    clearCanvasLocal();
    buildColorPalette();
    renderHomeAvatar();
    dom.nicknameInput.value = state.nickname;
    updateSoundUI();
    initSocket();
    bindUIEvents();

    // Auto-fill ?room=ABCD from URL and highlight Join button
    const params = new URLSearchParams(window.location.search);
    const urlRoom = (params.get('room') || '').trim().toUpperCase();
    if (urlRoom) {
      dom.roomCodeInput.value = urlRoom;
      dom.joinRoomBtn.classList.add('pulse-join');
      showToast(`Комната ${urlRoom} выбрана — нажмите «Войти!»`);
    }
  }

  init();
})();
