/* eslint-env browser */

/* ================================================================
   AUDIO ENGINE (Web Audio API)
   ================================================================ */

const AudioCtx = window.AudioContext || window.webkitAudioContext;
let audioCtx = null;
let musicGain = null;
let musicPlaying = false;
let musicNodes = [];
let musicEnabled = true;

function initAudio() {
  if (audioCtx) return;
  audioCtx = new AudioCtx();
  musicGain = audioCtx.createGain();
  musicGain.gain.value = 0.18;
  musicGain.connect(audioCtx.destination);
}

/* ----------------------------------------------------------------
   Procedural happy background music
   ---------------------------------------------------------------- */
function playBackgroundMusic() {
  if (!musicEnabled) return;
  initAudio();
  stopMusic();
  musicPlaying = true;

  const tempo = 0.45; // seconds per beat
  const notes = {
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00,
    A4: 440.00, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25,
    G5: 783.99, A5: 880.00
  };

  const melody = [
    ['C5', 0],  ['E5', 1],  ['G5',  2], ['E5',  3],
    ['D5', 4],  ['F4', 5],  ['A4',  6], ['G4',  7],
    ['C5', 8],  ['E5', 9],  ['G5', 10], ['A5', 11],
    ['G5', 12], ['E5', 13], ['D5', 14], ['C5', 15],
    ['E5', 16], ['G5', 17], ['A5', 18], ['G5', 19],
    ['F4', 20], ['A4', 21], ['C5', 22], ['D5', 23],
    ['E5', 24], ['D5', 25], ['C5', 26], ['B4', 27],
    ['C5', 28], ['G4', 29], ['E4', 30], ['C4', 31],
  ];

  const now = audioCtx.currentTime;
  const loopLen = 32 * tempo;

  function scheduleLoop(offset) {
    /* Melody (triangle-wave xylophone) */
    melody.forEach(([note, beat]) => {
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = notes[note];
      const t = now + offset + beat * tempo;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.6, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(g);
      g.connect(musicGain);
      osc.start(t);
      osc.stop(t + 0.3);
      musicNodes.push(osc, g);
    });

    /* Bass (sine-wave, one octave lower) */
    const bassNotes = ['C4', 'C4', 'G4', 'G4', 'F4', 'F4', 'G4', 'G4'];
    bassNotes.forEach((n, i) => {
      const osc = audioCtx.createOscillator();
      const g = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.value = notes[n] / 2;
      const t = now + offset + i * 4 * tempo;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.4, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.8);
      osc.connect(g);
      g.connect(musicGain);
      osc.start(t);
      osc.stop(t + 0.9);
      musicNodes.push(osc, g);
    });
  }

  scheduleLoop(0);
  scheduleLoop(loopLen);

  const loopInterval = setInterval(() => {
    if (!musicPlaying) { clearInterval(loopInterval); return; }
    scheduleLoop(loopLen * 2);
    setTimeout(() => {
      if (musicPlaying) scheduleLoop(loopLen * 3);
    }, loopLen * 1000);
  }, loopLen * 2000);
}

function stopMusic() {
  musicPlaying = false;
  musicNodes.forEach(n => {
    try { if (n.stop) n.stop(); if (n.disconnect) n.disconnect(); } catch (e) { /* Mute error */ }
  });
  musicNodes = [];
}

function toggleMusic() {
  initAudio();
  musicEnabled = !musicEnabled;
  const btn = document.getElementById('musicBtn');
  if (btn) btn.textContent = musicEnabled ? '🎵' : '🔇';
  if (musicEnabled) playBackgroundMusic();
  else stopMusic();
}

/* ----------------------------------------------------------------
   SFX
   ---------------------------------------------------------------- */
function playSFX(type) {
  if (!audioCtx) return;
  const osc = audioCtx.createOscillator();
  const g = audioCtx.createGain();
  const sfxGain = audioCtx.createGain();
  sfxGain.gain.value = 0.3;
  osc.connect(g);
  g.connect(sfxGain);
  sfxGain.connect(audioCtx.destination);
  const now = audioCtx.currentTime;

  if (type === 'correct') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(523, now);
    osc.frequency.linearRampToValueAtTime(784,  now + 0.1);
    osc.frequency.linearRampToValueAtTime(1046, now + 0.2);
    g.gain.setValueAtTime(0.6, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    osc.start(now); osc.stop(now + 0.4);

  } else if (type === 'wrong') {
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(200, now);
    osc.frequency.linearRampToValueAtTime(100, now + 0.3);
    g.gain.setValueAtTime(0.5, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.4);
    osc.start(now); osc.stop(now + 0.4);

  } else if (type === 'victory') {
    [523, 659, 784, 1046].forEach((f, i) => {
      const o2 = audioCtx.createOscillator();
      const g2 = audioCtx.createGain();
      o2.type = 'triangle';
      o2.frequency.value = f;
      const t = now + i * 0.15;
      g2.gain.setValueAtTime(0.5, t);
      g2.gain.exponentialRampToValueAtTime(0.001, t + 0.4);
      o2.connect(g2); g2.connect(sfxGain);
      o2.start(t); o2.stop(t + 0.4);
    });

  } else if (type === 'click') {
    osc.type = 'sine';
    osc.frequency.value = 600;
    g.gain.setValueAtTime(0.3, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.start(now); osc.stop(now + 0.12);
  }
}


/* ================================================================
   SCREEN NAVIGATION
   ================================================================ */

function showScreen(id) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const targetScreen = document.getElementById(id);
  if (targetScreen) targetScreen.classList.add('active');
}


/* ================================================================
   GUIDE MODAL
   ================================================================ */

function openGuide() {
  initAudio();
  playSFX('click');
  const modal = document.getElementById('modal-guide');
  if (modal) modal.classList.add('open');
}
function closeGuide() {
  const modal = document.getElementById('modal-guide');
  if (modal) modal.classList.remove('open');
}


/* ================================================================
   VISUAL NOVEL
   ================================================================ */

const vnDialogues = [
  {
    text: "Hai! Nama aku Sampah Man 🗑️ Aku senang ketemu kamu hari ini!",
    emotion: "😊",
    mouth:   "M90 96 Q100 106 110 96",
    showTrash: null
  },
  {
    text:  "Tapi... aku mau cerita sesuatu yang bikin aku sedih. 😔 Hari ini aku jalan-jalan di dekat sekolah, dan aku lihat banyak sampah berserakan di mana-mana!",
    emotion: "😔",
    mouth:   "M90 98 Q100 92 110 98",
    showTrash: null
  },
  {
    text:  "Ada orang-orang yang seenaknya membuang sampah di jalan! Padahal ada tempat sampah di dekat situ. Itu tidak baik ya! 😤",
    emotion: "😤",
    mouth:   "M90 100 Q100 94 110 100",
    showTrash: null
  },
  {
    text:  "Tahukah kamu? Sampah itu ada 3 jenis lho! Yang pertama adalah sampah ORGANIK 🌿 — ini sampah yang berasal dari makhluk hidup seperti sisa makanan, daun kering, dan kulit buah.",
    emotion: "🧐",
    mouth:   "M90 96 Q100 104 110 96",
    showTrash: ['organic']
  },
  {
    text:  "Yang kedua adalah sampah ANORGANIK ♻️ — ini sampah yang tidak bisa busuk sendiri, seperti plastik, botol kaca, kaleng, dan kertas. Harus didaur ulang!",
    emotion: "📚",
    mouth:   "M90 96 Q100 104 110 96",
    showTrash: ['inorganic']
  },
  {
    text:  "Dan yang ketiga adalah sampah B3 ⚠️ — singkatan dari Bahan Berbahaya dan Beracun! Seperti baterai bekas, obat kedaluwarsa, dan cat. Ini sangat berbahaya kalau salah buang!",
    emotion: "⚠️",
    mouth:   "M91 98 Q100 94 109 98",
    showTrash: ['b3']
  },
  {
    text:  "Nah, sekarang aku minta bantuanmu! 🙏 Di jalan ini ada orang iseng yang buang sampah sembarangan. Tolong ambil sampahnya dan masukkan ke tempat sampah yang BENAR ya!",
    emotion: "🙏",
    mouth:   "M90 96 Q100 106 110 96",
    showTrash: ['organic', 'inorganic', 'b3']
  },
  {
    text:  "Kamu punya 3 nyawa ❤️❤️❤️ dan harus berhasil memasukkan 10 sampah dengan benar untuk menang! Ayo kita jaga kebersihan bumi kita bersama! 🌍✨",
    emotion: "🌟",
    mouth:   "M88 96 Q100 110 112 96",
    showTrash: null
  },
];

let vnIndex = 0;
let vnTyping = false;
let vnTypeTimeout = null;

function buildCityBG() {
  const el = document.getElementById('citySilhouette');
  if (!el) return;
  el.innerHTML = '';
  const widths  = [30, 50, 40, 60, 35, 55, 45, 38, 62, 44, 36, 52, 48];
  const heights = [60,100, 80,120, 70,110, 90, 65,130, 85, 60,105, 75];
  const colors  = ['#1a2a3a','#1e3040','#162230','#1c2e3c'];
  widths.forEach((w, i) => {
    const b = document.createElement('div');
    b.className = 'building';
    b.style.cssText = `
      width:${w}px;
      height:${heights[i % heights.length]}px;
      background:${colors[i % colors.length]};
      flex-shrink:0;
      margin-right:2px;
    `;
    el.appendChild(b);
  });
}

function typeText(text, el, cb) {
  if (vnTypeTimeout) clearTimeout(vnTypeTimeout);
  vnTyping = true;
  el.innerHTML = '';
  let i = 0;
  function type() {
    if (i <= text.length) {
      el.innerHTML = text.slice(0, i) +
        (i < text.length ? '<span class="vn-cursor">|</span>' : '');
      i++;
      vnTypeTimeout = setTimeout(type, 22);
    } else {
      vnTyping = false;
      el.innerHTML = text;
      if (cb) cb();
    }
  }
  type();
}

function showVNDialogue(idx) {
  const d = vnDialogues[idx];
  const textEl = document.getElementById('vnText');
  const progEl = document.getElementById('vnProgress');
  const emotionEl = document.getElementById('vnEmotion');
  const mouthEl = document.getElementById('charMouth');

  if (progEl) progEl.textContent = `${idx + 1}/${vnDialogues.length}`;
  if (emotionEl) {
    emotionEl.textContent = d.emotion;
    emotionEl.style.animation = 'none';
    setTimeout(() => (emotionEl.style.animation = ''), 10);
  }

  if (mouthEl) mouthEl.setAttribute('d', d.mouth);
  if (textEl) typeText(d.text, textEl);

  // Handle trash display
  if (d.showTrash && d.showTrash.length > 0) {
    showTrashDisplay(d.showTrash);
  } else {
    hideTrashDisplay();
  }

  const hint = document.getElementById('vnHint');
  if (hint) {
    hint.style.opacity = '0.4';
    setTimeout(() => (hint.style.opacity = '1'), 500);
  }
}

function advanceVN() {
  if (vnTyping) {
    clearTimeout(vnTypeTimeout);
    vnTyping = false;
    const textEl = document.getElementById('vnText');
    if (textEl) textEl.innerHTML = vnDialogues[vnIndex].text;
    return;
  }
  playSFX('click');
  vnIndex++;
  if (vnIndex >= vnDialogues.length) {
    hideTrashDisplay();
    const vnScreen = document.getElementById('screen-vn');
    if (vnScreen) vnScreen.removeEventListener('click', advanceVN);
    setTimeout(startGame, 400);
    return;
  }
  showVNDialogue(vnIndex);
}

function startVN() {
  initAudio();
  playSFX('click');
  if (!musicPlaying && musicEnabled) playBackgroundMusic();
  vnIndex = 0;
  showScreen('screen-vn');
  buildCityBG();
  showVNDialogue(0);
  const vnScreen = document.getElementById('screen-vn');
  if (vnScreen) vnScreen.addEventListener('click', advanceVN);
}


/* ================================================================
   GAME DATA
   ================================================================ */

const TRASH_DATA = {
  organic: [
    { emoji: '🍌', name: 'Pisang'          },
    { emoji: '🍎', name: 'Apel'            },
    { emoji: '🍂', name: 'Daun kering'     },
    { emoji: '🌽', name: 'Batang jagung'  },
    { emoji: '☕', name: 'Ampas kopi'      },
    { emoji: '🥚', name: 'Cangkang telur'  },
  ],
  inorganic: [
    { emoji: '🧴', name: 'Botol plastik'   },
    { emoji: '🥫', name: 'Kaleng'          },
    { emoji: '📦', name: 'Kardus'          },
    { emoji: '🧃', name: 'Kotak jus'       },
    { emoji: '👜', name: 'Kantong plastik'  },
  ],
  b3: [
    { emoji: '🔋', name: 'Baterai'                  },
    { emoji: '💊', name: 'Obat kadaluwarsa'          },
    { emoji: '🖨️', name: 'Cartridge tinta'          },
    { emoji: '🧪', name: 'Bahan kimia'               },
    { emoji: '💡', name: 'Lampu neon'                },
    { emoji: '🛢️', name: 'Oli bekas'                },
    { emoji: '💻', name: 'Perangkat elektronik'      },
  ]
};


/* ================================================================
   GAME STATE
   ================================================================ */

let gameState = {
  lives: 3,
  score: 0,
  correct: 0,
  total: 10,
  trashItems: [],
  npcX: -80,
  npcDir: 1,
  npcSpeed: 0.8,
  npcThrowCooldown: 0,
  animFrame: null,
  gameActive: false,
};


/* ================================================================
   GAME INIT
   ================================================================ */

function resetGameState() {
  gameState.lives = 3;
  gameState.score = 0;
  gameState.correct = 0;
  gameState.trashItems = [];
  gameState.npcX = -80;
  gameState.npcDir = 1;
  gameState.npcSpeed = 0.8;
  gameState.npcThrowCooldown = 180;
  gameState.gameActive = false;
  document.querySelectorAll('.trash-item').forEach(t => t.remove());
}

function buildGameDecor() {
  /* Buildings */
  const bWrap = document.getElementById('gameBuildings');
  if (bWrap) {
    bWrap.innerHTML = '';
    const bData = [
      {w:55,h: 90,c:'#e8d5b7'}, {w:40,h: 70,c:'#d4c4a8'},
      {w:65,h:110,c:'#c9b99a'}, {w:45,h: 80,c:'#e0cfb5'},
      {w:50,h: 95,c:'#d9c9a9'}, {w:38,h: 65,c:'#cfbf9a'},
      {w:60,h:100,c:'#e8d5b7'}, {w:42,h: 75,c:'#d4c4a8'},
      {w:55,h: 85,c:'#c9b99a'}, {w:48,h: 92,c:'#e0cfb5'},
      {w:36,h: 68,c:'#d9c9a9'}, {w:62,h:108,c:'#cfbf9a'},
    ];
    bData.forEach(({w, h, c}) => {
      const b = document.createElement('div');
      b.className = 'g-building';
      b.style.cssText = `width:${w}px;height:${h}px;background:${c};`;
      bWrap.appendChild(b);
    });
  }

  /* Clouds */
  const cloudWrap = document.getElementById('gameClouds');
  if (cloudWrap) {
    cloudWrap.innerHTML = '';
    for (let i = 0; i < 3; i++) {
      const c = document.createElement('div');
      c.className = 'g-cloud';
      const w = 80 + i * 30;
      c.style.cssText = `
        width:${w}px; height:${w * 0.35}px;
        top:${20 + i * 20}px;
        left:${20 + i * 30}%;
        animation-duration:${20 + i * 8}s;
        animation-delay:${-i * 6}s;
      `;
      const b = document.createElement('div');
      b.style.cssText = `
        position:absolute;
        width:${w * 0.55}px; height:${w * 0.55}px;
        background:white; border-radius:50%;
        top:-${w * 0.28}px; left:${w * 0.15}px;
      `;
      c.appendChild(b);
      cloudWrap.appendChild(c);
    }
  }

  /* Road dashes */
  const roadWrap = document.getElementById('roadLines');
  if (roadWrap) {
    roadWrap.innerHTML = '';
    for (let x = 0; x < 20; x++) {
      const l = document.createElement('div');
      l.className = 'road-line';
      l.style.cssText = `left:${x * 6 + 1}%; top:48%; width:5%; height:4px; border-radius:2px;`;
      roadWrap.appendChild(l);
    }
  }
}

function updateHUD() {
  const scoreEl = document.getElementById('hudScore');
  const progTextEl = document.getElementById('hudProgressText');
  const progFillEl = document.getElementById('hudProgressFill');
  
  if (scoreEl) scoreEl.textContent = `Skor: ${gameState.score}`;
  if (progTextEl) progTextEl.textContent = `${gameState.correct}/10`;
  if (progFillEl) progFillEl.style.width = `${gameState.correct * 10}%`;
  
  for (let i = 0; i < 3; i++) {
    const h = document.getElementById(`heart-${i}`);
    if (h) h.classList.toggle('lost', i >= gameState.lives);
  }
}

function buildHUD() {
  const livesEl = document.getElementById('hudLives');
  if (livesEl) {
    livesEl.innerHTML = '';
    for (let i = 0; i < 3; i++) {
      const h = document.createElement('div');
      h.className = 'hud-heart';
      h.id = `heart-${i}`;
      h.textContent = '❤️';
      livesEl.appendChild(h);
    }
  }
  updateHUD();
}

function loopGame() {
  if (!gameState.gameActive) return;
  updateNPC();
  gameState.animFrame = requestAnimationFrame(loopGame);
}

function startGameLoop() {
  if (gameState.animFrame) cancelAnimationFrame(gameState.animFrame);
  gameState.gameActive = true;
  gameState.animFrame = requestAnimationFrame(loopGame);
}

function startGame() {
  showScreen('screen-game');
  buildGameDecor();
  resetGameState();
  buildHUD();
  startGameLoop();
  gameState.gameActive = true;
}


/* ================================================================
   NPC WALKER
   ================================================================ */

function showNPCSpeech() {
  const speech = document.getElementById('npcSpeech');
  if (speech) {
    speech.textContent = ['🤭','😤','🚮'][Math.floor(Math.random() * 3)];
    speech.style.display = 'block';
    setTimeout(() => { speech.style.display = 'none'; }, 1500);
  }
}

function throwTrash(x) {
  const types = ['organic','inorganic','b3'];
  const type = types[Math.floor(Math.random() * types.length)];
  const items = TRASH_DATA[type];
  const item = items[Math.floor(Math.random() * items.length)];

  const el = document.createElement('div');
  el.className = 'trash-item';
  el.dataset.type = type;
  el.dataset.id = String(Date.now());

  const roadTop = window.innerHeight * 0.38;
  const roadBottom = window.innerHeight * 0.56;
  const dropY = roadTop + Math.random() * (roadBottom - roadTop - 60);
  const dropX = Math.min(Math.max(x + (Math.random() - 0.5) * 80, 30), window.innerWidth - 80);

  el.style.left = dropX + 'px';
  el.style.top = dropY + 'px';
  el.innerHTML = `${item.emoji}<div class="trash-tag">${item.name}</div>`;

  el.addEventListener('mousedown', onTrashMouseDown);
  el.addEventListener('touchstart', onTrashTouchStart, { passive: false });

  const gameScreen = document.getElementById('screen-game');
  if (gameScreen) {
    gameScreen.appendChild(el);
    gameState.trashItems.push({ id: el.dataset.id, type, el });
  }
}

function updateNPC() {
  const walker = document.getElementById('npcWalker');
  if (!walker) return;
  
  const maxX = window.innerWidth + 80;
  gameState.npcX += gameState.npcSpeed * gameState.npcDir;

  if (gameState.npcX > maxX) {
    gameState.npcX = -80;
    gameState.npcDir = 1;
    gameState.npcThrowCooldown = 60 + Math.random() * 120;
  }

  walker.style.left = gameState.npcX + 'px';
  const npcSvg = document.getElementById('npcSvg');
  if (npcSvg) {
    npcSvg.style.transform = gameState.npcDir < 0 ? 'scaleX(-1)' : '';
  }

  if (gameState.npcThrowCooldown > 0) {
    gameState.npcThrowCooldown--;
  } else if (gameState.trashItems.length < 4 && gameState.gameActive) {
    throwTrash(gameState.npcX);
    gameState.npcThrowCooldown = 90 + Math.random() * 90;
    showNPCSpeech();
  }
}


/* ================================================================
   DRAG HANDLERS
   ================================================================ */

let dragEl = null;
let dragOffX = 0;
let dragOffY = 0;

function checkBinHover(cx, cy) {
  document.querySelectorAll('.trash-bin').forEach(bin => {
    const r = bin.getBoundingClientRect();
    bin.classList.toggle(
      'drag-over',
      cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom
    );
  });
}

function onMouseMove(e) {
  if (!dragEl) return;
  dragEl.style.left = (e.clientX - dragOffX) + 'px';
  dragEl.style.top = (e.clientY - dragOffY) + 'px';
  checkBinHover(e.clientX, e.clientY);
}

function clearBinHover() {
  document.querySelectorAll('.trash-bin').forEach(b => b.classList.remove('drag-over'));
}

function tryDropOnBin(cx, cy, el) {
  let dropped = false;
  document.querySelectorAll('.trash-bin').forEach(bin => {
    const r = bin.getBoundingClientRect();
    if (cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom) {
      dropped = true;
      if (bin.dataset.type === el.dataset.type) handleCorrect(el, cx, cy);
      else handleWrong(el, cx, cy);
    }
  });
  if (!dropped && el) el.classList.remove('dragging');
}

function onMouseUp(e) {
  if (!dragEl) return;
  document.removeEventListener('mousemove', onMouseMove);
  document.removeEventListener('mouseup', onMouseUp);
  tryDropOnBin(e.clientX, e.clientY, dragEl);
  clearBinHover();
  dragEl.classList.remove('dragging');
  dragEl = null;
}

function onTrashMouseDown(e) {
  if (!gameState.gameActive) return;
  e.preventDefault();
  dragEl = e.currentTarget;
  const rect = dragEl.getBoundingClientRect();
  dragOffX = e.clientX - rect.left;
  dragOffY = e.clientY - rect.top;
  dragEl.classList.add('dragging');
  initAudio();
  document.addEventListener('mousemove', onMouseMove);
  document.addEventListener('mouseup', onMouseUp);
}

function onTouchMove(e) {
  e.preventDefault();
  if (!dragEl) return;
  const touch = e.touches[0];
  dragEl.style.left = (touch.clientX - dragOffX) + 'px';
  dragEl.style.top = (touch.clientY - dragOffY) + 'px';
  checkBinHover(touch.clientX, touch.clientY);
}

function onTouchEnd(e) {
  document.removeEventListener('touchmove', onTouchMove);
  document.removeEventListener('touchend', onTouchEnd);
  if (!dragEl) return;
  const touch = e.changedTouches[0];
  tryDropOnBin(touch.clientX, touch.clientY, dragEl);
  clearBinHover();
  dragEl.classList.remove('dragging');
  dragEl = null;
}

function onTrashTouchStart(e) {
  if (!gameState.gameActive) return;
  e.preventDefault();
  const touch = e.touches[0];
  dragEl = e.currentTarget;
  const rect = dragEl.getBoundingClientRect();
  dragOffX = touch.clientX - rect.left;
  dragOffY = touch.clientY - rect.top;
  dragEl.classList.add('dragging');
  initAudio();
  document.addEventListener('touchmove', onTouchMove, { passive: false });
  document.addEventListener('touchend', onTouchEnd);
}


/* ================================================================
   CORRECT / WRONG HANDLERS
   ================================================================ */

function removeTrashItem(el) {
  el.style.transition = 'all 0.3s';
  el.style.transform = 'scale(0) rotate(180deg)';
  el.style.opacity = '0';
  setTimeout(() => el.remove(), 300);
  gameState.trashItems = gameState.trashItems.filter(t => t.el !== el);
}

function spawnParticles(cx, cy, emojis) {
  for (let i = 0; i < 6; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    p.textContent = emojis[Math.floor(Math.random() * emojis.length)];
    p.style.left = (cx + (Math.random() - 0.5) * 60) + 'px';
    p.style.top = cy + 'px';
    p.style.animationDuration = (0.6 + Math.random() * 0.4) + 's';
    p.style.animationDelay = (Math.random() * 0.2) + 's';
    document.body.appendChild(p);
    setTimeout(() => p.remove(), 1200);
  }
}

function showFeedback(msg, isCorrect) {
  const el = document.getElementById('feedbackPopup');
  if (el) {
    el.textContent = msg;
    el.className = `feedback-popup ${isCorrect ? 'feedback-correct' : 'feedback-wrong'}`;
    el.classList.add('show');
    setTimeout(() => el.classList.remove('show'), 700);
  }
}

function stopGameLoop() {
  gameState.gameActive = false;
  if (gameState.animFrame) cancelAnimationFrame(gameState.animFrame);
}

function spawnConfetti() {
  const colors = ['#4CAF50','#FFC107','#F44336','#2196F3','#9C27B0','#FF9800','#FFEB3B'];
  for (let i = 0; i < 60; i++) {
    const c = document.createElement('div');
    c.className = 'confetti';
    c.style.left = Math.random() * 100 + 'vw';
    c.style.background = colors[Math.floor(Math.random() * colors.length)];
    c.style.width = (6 + Math.random() * 8) + 'px';
    c.style.height = (6 + Math.random() * 8) + 'px';
    c.style.borderRadius = Math.random() > 0.5 ? '50%' : '2px';
    c.style.animationDuration = (1.5 + Math.random() * 1.5) + 's';
    c.style.animationDelay = (Math.random() * 0.8) + 's';
    document.body.appendChild(c);
    setTimeout(() => c.remove(), 3500);
  }
}

function showResult(isVictory) {
  showScreen('screen-result');
  const emoji = document.getElementById('resultEmoji');
  const title = document.getElementById('resultTitle');
  const msg = document.getElementById('resultMsg');
  const stars = document.getElementById('starsRow');
  const scoreInfo = document.getElementById('resultScore');
  const box = document.getElementById('resultBox');

  if (isVictory) {
    if (emoji) emoji.textContent = '🎉';
    if (title) { title.textContent = 'Luar Biasa!'; title.style.color = '#2E7D32'; }
    if (msg) msg.textContent = `Kamu berhasil memilah ${gameState.correct} sampah dengan benar! Bumi berterima kasih padamu! 🌍`;
    if (stars) stars.innerHTML = ['⭐','⭐','⭐'].map(s => `<span class="star-item">${s}</span>`).join('');
    if (box) box.style.borderColor = '#4CAF50';
  } else {
    if (emoji) emoji.textContent = '😢';
    if (title) { title.textContent = 'Game Over!'; title.style.color = '#C62828'; }
    if (msg) msg.textContent = `Nyawamu habis! Tapi jangan menyerah — kamu sudah berhasil ${gameState.correct} sampah!`;
    const numStars = gameState.correct >= 8 ? 2 : gameState.correct >= 5 ? 1 : 0;
    if (stars) {
      stars.innerHTML = Array(3).fill(0)
        .map((_, i) => `<span class="star-item">${i < numStars ? '⭐' : '☆'}</span>`)
        .join('');
    }
    if (box) box.style.borderColor = '#F44336';
  }
  if (scoreInfo) scoreInfo.textContent = `Sampah benar: ${gameState.correct}/10 · Skor: ${gameState.score}`;
}

function triggerVictory() {
  stopGameLoop();
  playSFX('victory');
  spawnConfetti();
  showResult(true);
}

function handleCorrect(el, cx, cy) {
  playSFX('correct');
  gameState.score += 100;
  gameState.correct++;
  showFeedback('✅ Benar!', true);
  spawnParticles(cx, cy, ['✨','⭐','🌟','💚']);
  removeTrashItem(el);
  updateHUD();
  if (gameState.correct >= 10) setTimeout(triggerVictory, 400);
}

function shakeScreen() {
  const g = document.getElementById('screen-game');
  if (!g) return;
  g.style.transform = 'translateX(-8px)';
  setTimeout(() => { g.style.transform = 'translateX(8px)';  }, 80);
  setTimeout(() => { g.style.transform = 'translateX(-5px)'; }, 160);
  setTimeout(() => { g.style.transform = 'translateX(0)';    }, 240);
}

function triggerGameOver() {
  stopGameLoop();
  showResult(false);
}

function handleWrong(el, cx, cy) {
  playSFX('wrong');
  gameState.lives--;
  showFeedback('❌ Salah!', false);
  shakeScreen();
  el.style.animation = 'none';
  el.style.transform = 'rotate(20deg)';
  setTimeout(() => { el.style.transform = ''; el.style.animation = ''; }, 300);
  updateHUD();
  if (gameState.lives <= 0) setTimeout(triggerGameOver, 600);
}


/* ================================================================
   ACTION NAVIGATIONS
   ================================================================ */

function restartGame() {
  playSFX('click');
  document.querySelectorAll('.trash-item').forEach(t => t.remove());
  startGame();
}

function goHome() {
  playSFX('click');
  stopGameLoop();
  document.querySelectorAll('.trash-item').forEach(t => t.remove());
  showScreen('screen-menu');
  if (musicEnabled && !musicPlaying) playBackgroundMusic();
}


/* ================================================================
   TRASH DISPLAY FOR VISUAL NOVEL
   ================================================================ */

const TRASH_VISUAL_DATA = {
  organic: {
    bin: 'linear-gradient(180deg,#4CAF50,#2E7D32)',
    icon: '🌿',
    title: 'ORGANIK',
    samples: [
      { emoji: '🍌', name: 'Pisang' },
      { emoji: '🍎', name: 'Apel' },
      { emoji: '🍂', name: 'Daun' },
      { emoji: '☕', name: 'Kopi' },
    ]
  },
  inorganic: {
    bin: 'linear-gradient(180deg,#FFC107,#F57F17)',
    icon: '♻️',
    title: 'ANORGANIK',
    samples: [
      { emoji: '🧴', name: 'Plastik' },
      { emoji: '🥫', name: 'Kaleng' },
      { emoji: '📦', name: 'Kardus' },
      { emoji: '🧃', name: 'Botol' },
    ]
  },
  b3: {
    bin: 'linear-gradient(180deg,#F44336,#B71C1C)',
    icon: '⚠️',
    title: 'B3',
    samples: [
      { emoji: '🔋', name: 'Baterai' },
      { emoji: '💊', name: 'Obat' },
      { emoji: '💡', name: 'Lampu' },
      { emoji: '🧪', name: 'Kimia' },
    ]
  }
};

function showTrashDisplay(trashTypes = ['organic', 'inorganic', 'b3']) {
  const container = document.getElementById('vnTrashDisplay');
  const grid = document.getElementById('trashDisplayGrid');
  if (!container || !grid) return;

  grid.innerHTML = '';

  trashTypes.forEach(type => {
    const data = TRASH_VISUAL_DATA[type];
    if (!data) return;

    const bubble = document.createElement('div');
    const bubbleType = type === 'b3' ? 'b3' : type;
    bubble.className = `comic-bubble bubble-${bubbleType} pulse`;

    const binHTML = `
      <div class="bubble-bin">
        <div class="bubble-bin-lid"></div>
        <div class="bubble-bin-body" style="background: ${data.bin};">${data.icon}</div>
      </div>
    `;

    const samplesHTML = `
      <div class="bubble-samples">
        ${data.samples.map(sample => `
          <div class="sample-item">
            <div class="sample-emoji">${sample.emoji}</div>
            <div class="sample-name">${sample.name}</div>
          </div>
        `).join('')}
      </div>
    `;

    const titleHTML = `<div class="bubble-title">${data.title}</div>`;

    bubble.innerHTML = binHTML + samplesHTML + titleHTML;
    grid.appendChild(bubble);
  });

  container.classList.add('show');
  container.classList.remove('hide');
  const charWrap = document.getElementById('vnChar');
  if (charWrap) charWrap.classList.add('with-display');
}

function hideTrashDisplay() {
  const container = document.getElementById('vnTrashDisplay');
  if (!container) return;
  
  container.classList.remove('show');
  container.classList.add('hide');
  const charWrap = document.getElementById('vnChar');
  if (charWrap) charWrap.classList.remove('with-display');

  setTimeout(() => {
    container.classList.remove('hide');
    const grid = document.getElementById('trashDisplayGrid');
    if (grid) grid.innerHTML = '';
  }, 300);
}


/* ================================================================
   AUTO-INIT AUDIO ON FIRST INTERACTION
   ================================================================ */

document.addEventListener('click', function initOnce() {
  initAudio();
  if (musicEnabled && !musicPlaying) playBackgroundMusic();
  document.removeEventListener('click', initOnce);
}, { once: true });

/* Prevent context menu on game elements */
document.addEventListener('contextmenu', e => e.preventDefault());