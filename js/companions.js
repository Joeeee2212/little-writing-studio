// ============================================================================
// Story Companions & 2D Side-Scrolling Forest Adventure World!
// Animal walks along a 2D parallax forest trail, meets obstacles at each stage,
// clears them upon completing the stage, and reaches the Storybook Treehouse!
// ============================================================================
import { speak, playSfx } from './audio.js';

export const COMPANIONS = [
  {
    id: 'dino',
    name: 'Dino Pip',
    zhName: '小恐龙皮普',
    emoji: '🦕',
    color: '#38C695',
    bg: '#E8FBF3',
    border: '#92E5C3',
    tagline: 'Loves big adventures & loud ROAR words!',
    zhTagline: '最爱大冒险和响亮的魔法词！',
    svg: `<svg viewBox="0 0 110 110" class="companion-svg" aria-hidden="true">
      <circle cx="55" cy="55" r="50" fill="#E8FBF3" stroke="#92E5C3" stroke-width="4"/>
      <polygon points="33,24 41,14 45,27" fill="#FFC947"/>
      <polygon points="48,18 57,10 61,22" fill="#FF9A62"/>
      <polygon points="63,23 73,17 72,30" fill="#FFC947"/>
      <ellipse cx="55" cy="76" rx="26" ry="20" fill="#38C695"/>
      <ellipse cx="55" cy="80" rx="15" ry="12" fill="#A9F0D3"/>
      <circle cx="55" cy="46" r="24" fill="#38C695"/>
      <circle cx="38" cy="51" r="5" fill="#FF8FA3" opacity="0.7"/>
      <circle cx="72" cy="51" r="5" fill="#FF8FA3" opacity="0.7"/>
      <circle cx="45" cy="43" r="4.5" fill="#2D3250"/>
      <circle cx="46.5" cy="41.5" r="1.5" fill="#fff"/>
      <circle cx="65" cy="43" r="4.5" fill="#2D3250"/>
      <circle cx="66.5" cy="41.5" r="1.5" fill="#fff"/>
      <path d="M46 54 Q55 63 64 54" fill="none" stroke="#2D3250" stroke-width="3.2" stroke-linecap="round"/>
      <rect x="75" y="64" width="7" height="22" rx="3" fill="#FFC947" transform="rotate(20 78 75)"/>
    </svg>`,
    spriteSvg: `<svg viewBox="0 0 90 90" class="walker-svg" aria-hidden="true">
      <!-- Tail -->
      <path d="M22 62 Q8 58 14 48 Q22 50 28 54" fill="#2BB686"/>
      <!-- Spikes -->
      <polygon points="34,19 42,10 46,22" fill="#FFC947"/>
      <polygon points="46,15 54,8 57,19" fill="#FF9A62"/>
      <!-- Body -->
      <ellipse cx="44" cy="58" rx="20" ry="16" fill="#38C695"/>
      <ellipse cx="50" cy="60" rx="11" ry="10" fill="#A9F0D3"/>
      <!-- Head (facing right!) -->
      <circle cx="55" cy="34" r="18" fill="#38C695"/>
      <circle cx="64" cy="38" r="4" fill="#FF8FA3" opacity="0.75"/>
      <circle cx="62" cy="31" r="3.6" fill="#2D3250"/>
      <circle cx="63.3" cy="29.8" r="1.2" fill="#fff"/>
      <path d="M58 40 Q65 44 70 39" fill="none" stroke="#2D3250" stroke-width="2.5" stroke-linecap="round"/>
      <!-- Little backpack -->
      <rect x="26" y="45" width="12" height="16" rx="5" fill="#FFC947" stroke="#D99B16" stroke-width="2"/>
      <!-- Walking Legs -->
      <rect class="leg-a" x="34" y="70" width="9" height="13" rx="4.5" fill="#239B71"/>
      <rect class="leg-b" x="49" y="70" width="9" height="13" rx="4.5" fill="#239B71"/>
    </svg>`
  },
  {
    id: 'bunny',
    name: 'Bunny Momo',
    zhName: '小兔子沫沫',
    emoji: '🐰',
    color: '#FF6B7A',
    bg: '#FFF0F3',
    border: '#FFB3C1',
    tagline: 'Super gentle & loves sweet details!',
    zhTagline: '温柔可爱，最喜欢帮故事加细节！',
    svg: `<svg viewBox="0 0 110 110" class="companion-svg" aria-hidden="true">
      <circle cx="55" cy="55" r="50" fill="#FFF0F3" stroke="#FFB3C1" stroke-width="4"/>
      <ellipse cx="42" cy="24" rx="9" ry="20" fill="#FFFFFF" stroke="#E5C8CE" stroke-width="2.5" transform="rotate(-10 42 24)"/>
      <ellipse cx="42" cy="25" rx="4.5" ry="13" fill="#FFB3C1" transform="rotate(-10 42 25)"/>
      <ellipse cx="68" cy="24" rx="9" ry="20" fill="#FFFFFF" stroke="#E5C8CE" stroke-width="2.5" transform="rotate(10 68 24)"/>
      <ellipse cx="68" cy="25" rx="4.5" ry="13" fill="#FFB3C1" transform="rotate(10 68 25)"/>
      <ellipse cx="55" cy="82" rx="22" ry="15" fill="#FFFFFF" stroke="#E5C8CE" stroke-width="2.5"/>
      <circle cx="55" cy="54" r="24" fill="#FFFFFF" stroke="#E5C8CE" stroke-width="2.5"/>
      <circle cx="38" cy="59" r="5.5" fill="#FF8FA3" opacity="0.65"/>
      <circle cx="72" cy="59" r="5.5" fill="#FF8FA3" opacity="0.65"/>
      <circle cx="45" cy="51" r="4.2" fill="#2D3250"/>
      <circle cx="46.5" cy="49.5" r="1.5" fill="#fff"/>
      <circle cx="65" cy="51" r="4.2" fill="#2D3250"/>
      <circle cx="66.5" cy="49.5" r="1.5" fill="#fff"/>
      <polygon points="52,57 58,57 55,61" fill="#FF6B7A"/>
      <path d="M49 63 Q55 68 61 63" fill="none" stroke="#2D3250" stroke-width="2.8" stroke-linecap="round"/>
    </svg>`,
    spriteSvg: `<svg viewBox="0 0 90 90" class="walker-svg" aria-hidden="true">
      <circle cx="24" cy="61" r="7" fill="#FFFFFF" stroke="#E5C8CE" stroke-width="2"/>
      <!-- Ears -->
      <ellipse cx="43" cy="18" rx="6" ry="15" fill="#FFFFFF" stroke="#E5C8CE" stroke-width="2" transform="rotate(-12 43 18)"/>
      <ellipse cx="43" cy="19" rx="3" ry="9" fill="#FFB3C1" transform="rotate(-12 43 19)"/>
      <ellipse cx="55" cy="17" rx="6" ry="15" fill="#FFFFFF" stroke="#E5C8CE" stroke-width="2" transform="rotate(6 55 17)"/>
      <ellipse cx="55" cy="18" rx="3" ry="9" fill="#FFB3C1" transform="rotate(6 55 18)"/>
      <!-- Body & Dress -->
      <path d="M30 48 L59 48 L64 73 L26 73 Z" fill="#FF8FA3" rx="8"/>
      <circle cx="51" cy="37" r="17" fill="#FFFFFF" stroke="#E5C8CE" stroke-width="2"/>
      <circle cx="60" cy="41" r="4" fill="#FFB3C1" opacity="0.8"/>
      <circle cx="58" cy="34" r="3.4" fill="#2D3250"/>
      <circle cx="59" cy="33" r="1.1" fill="#fff"/>
      <polygon points="65,38 69,38 67,41" fill="#FF6B7A"/>
      <!-- Legs -->
      <rect class="leg-a" x="35" y="71" width="9" height="12" rx="4.5" fill="#FFFFFF" stroke="#E5C8CE" stroke-width="2"/>
      <rect class="leg-b" x="49" y="71" width="9" height="12" rx="4.5" fill="#FFFFFF" stroke="#E5C8CE" stroke-width="2"/>
    </svg>`
  },
  {
    id: 'fox',
    name: 'Fox Sunny',
    zhName: '小狐狸晴晴',
    emoji: '🦊',
    color: '#FF9A62',
    bg: '#FFF6EB',
    border: '#FFD1A9',
    tagline: 'Curious thinker who asks great questions!',
    zhTagline: '充满好奇心，最擅长问出好问题！',
    svg: `<svg viewBox="0 0 110 110" class="companion-svg" aria-hidden="true">
      <circle cx="55" cy="55" r="50" fill="#FFF6EB" stroke="#FFD1A9" stroke-width="4"/>
      <polygon points="30,42 35,15 50,34" fill="#FF8C42"/>
      <polygon points="34,37 37,22 46,33" fill="#FFF3E0"/>
      <polygon points="80,42 75,15 60,34" fill="#FF8C42"/>
      <polygon points="76,37 73,22 64,33" fill="#FFF3E0"/>
      <ellipse cx="55" cy="83" rx="22" ry="15" fill="#FF8C42"/>
      <ellipse cx="55" cy="84" rx="12" ry="10" fill="#FFF8EE"/>
      <ellipse cx="55" cy="54" rx="26" ry="22" fill="#FF8C42"/>
      <path d="M31 58 Q43 74 55 72 Q67 74 79 58 Q68 54 55 60 Q42 54 31 58 Z" fill="#FFF8EE"/>
      <circle cx="44" cy="51" r="8" fill="rgba(255,255,255,0.45)" stroke="#2D3250" stroke-width="2.5"/>
      <circle cx="66" cy="51" r="8" fill="rgba(255,255,255,0.45)" stroke="#2D3250" stroke-width="2.5"/>
      <line x1="52" y1="51" x2="58" y2="51" stroke="#2D3250" stroke-width="2.5"/>
      <circle cx="44" cy="51" r="3.5" fill="#2D3250"/>
      <circle cx="66" cy="51" r="3.5" fill="#2D3250"/>
      <circle cx="55" cy="60" r="3.2" fill="#2D3250"/>
      <path d="M49 65 Q55 70 61 65" fill="none" stroke="#2D3250" stroke-width="2.6" stroke-linecap="round"/>
    </svg>`,
    spriteSvg: `<svg viewBox="0 0 90 90" class="walker-svg" aria-hidden="true">
      <!-- Fluffy Tail -->
      <path d="M28 62 Q7 58 10 43 Q22 44 32 54 Z" fill="#FF8C42"/>
      <circle cx="12" cy="46" r="5" fill="#FFF8EE"/>
      <!-- Ears -->
      <polygon points="39,28 42,10 52,24" fill="#FF8C42"/>
      <polygon points="54,26 60,10 66,26" fill="#FF8C42"/>
      <!-- Body -->
      <ellipse cx="44" cy="59" rx="18" ry="15" fill="#FF8C42"/>
      <ellipse cx="51" cy="61" rx="9" ry="10" fill="#FFF8EE"/>
      <!-- Head -->
      <ellipse cx="53" cy="36" rx="18" ry="15" fill="#FF8C42"/>
      <ellipse cx="63" cy="40" rx="10" ry="7" fill="#FFF8EE"/>
      <circle cx="59" cy="34" r="6" fill="rgba(255,255,255,0.45)" stroke="#2D3250" stroke-width="2"/>
      <circle cx="60" cy="34" r="2.8" fill="#2D3250"/>
      <circle cx="72" cy="39" r="2.8" fill="#2D3250"/>
      <!-- Legs -->
      <rect class="leg-a" x="35" y="71" width="8" height="12" rx="4" fill="#2D3250"/>
      <rect class="leg-b" x="49" y="71" width="8" height="12" rx="4" fill="#2D3250"/>
    </svg>`
  },
  {
    id: 'panda',
    name: 'Panda Lulu',
    zhName: '小熊猫露露',
    emoji: '🐼',
    color: '#9B72FF',
    bg: '#F6F0FF',
    border: '#D0BFFF',
    tagline: 'Loves painting pictures & publishing books!',
    zhTagline: '爱画画的小画家，陪你一起出书！',
    svg: `<svg viewBox="0 0 110 110" class="companion-svg" aria-hidden="true">
      <circle cx="55" cy="55" r="50" fill="#F6F0FF" stroke="#D0BFFF" stroke-width="4"/>
      <circle cx="34" cy="32" r="10" fill="#2D3250"/>
      <circle cx="76" cy="32" r="10" fill="#2D3250"/>
      <ellipse cx="57" cy="24" rx="18" ry="8" fill="#9B72FF" transform="rotate(-8 57 24)"/>
      <circle cx="57" cy="16" r="3" fill="#7449E6"/>
      <ellipse cx="55" cy="84" rx="22" ry="14" fill="#2D3250"/>
      <ellipse cx="55" cy="84" rx="12" ry="10" fill="#FFFFFF"/>
      <circle cx="55" cy="54" r="24" fill="#FFFFFF" stroke="#D8D2E8" stroke-width="2.5"/>
      <ellipse cx="44" cy="52" rx="7.5" ry="9" fill="#2D3250" transform="rotate(14 44 52)"/>
      <ellipse cx="66" cy="52" rx="7.5" ry="9" fill="#2D3250" transform="rotate(-14 66 52)"/>
      <circle cx="45" cy="50" r="3" fill="#fff"/>
      <circle cx="65" cy="50" r="3" fill="#fff"/>
      <circle cx="45.5" cy="50.5" r="1.4" fill="#2D3250"/>
      <circle cx="64.5" cy="50.5" r="1.4" fill="#2D3250"/>
      <circle cx="36" cy="60" r="4.5" fill="#FF8FA3" opacity="0.7"/>
      <circle cx="74" cy="60" r="4.5" fill="#FF8FA3" opacity="0.7"/>
      <ellipse cx="55" cy="59" rx="3.8" ry="2.6" fill="#2D3250"/>
      <path d="M49 64 Q55 69 61 64" fill="none" stroke="#2D3250" stroke-width="2.6" stroke-linecap="round"/>
    </svg>`,
    spriteSvg: `<svg viewBox="0 0 90 90" class="walker-svg" aria-hidden="true">
      <circle cx="25" cy="62" r="5" fill="#2D3250"/>
      <!-- Ears & Beret -->
      <circle cx="40" cy="23" r="7" fill="#2D3250"/>
      <circle cx="58" cy="23" r="7" fill="#2D3250"/>
      <ellipse cx="49" cy="19" rx="14" ry="5.5" fill="#9B72FF" transform="rotate(-10 49 19)"/>
      <!-- Body -->
      <ellipse cx="44" cy="59" rx="19" ry="15" fill="#2D3250"/>
      <ellipse cx="49" cy="60" rx="11" ry="11" fill="#FFFFFF"/>
      <!-- Head -->
      <circle cx="52" cy="36" r="17" fill="#FFFFFF" stroke="#D8D2E8" stroke-width="2"/>
      <ellipse cx="59" cy="34" rx="5.5" ry="6.5" fill="#2D3250" transform="rotate(-12 59 34)"/>
      <circle cx="60" cy="33" r="2.2" fill="#fff"/>
      <circle cx="60.5" cy="33.5" r="1" fill="#2D3250"/>
      <circle cx="66" cy="40" r="3.5" fill="#FF8FA3" opacity="0.75"/>
      <!-- Legs -->
      <rect class="leg-a" x="35" y="71" width="9" height="12" rx="4.5" fill="#2D3250"/>
      <rect class="leg-b" x="49" y="71" width="9" height="12" rx="4.5" fill="#2D3250"/>
    </svg>`
  }
];

export function getCompanion(id) {
  return COMPANIONS.find((c) => c.id === id) || COMPANIONS[0];
}

// Forest obstacle definitions for Unit 1 (Seed Story) and Unit 2 (Teaching Book)
export const FOREST_OBSTACLES = {
  narrative: [
    { step: 1, icon: '🍉', clearedIcon: '🌱', name: 'Watermelon Boulder', zh: '大西瓜挡路石' },
    { step: 2, icon: '🌊', clearedIcon: '🌉', name: 'Sketching River', zh: '画板小河' },
    { step: 3, icon: '🧊', clearedIcon: '✨', name: 'Frozen Ice Gate', zh: '冰冻魔法门' },
    { step: 4, icon: '🦉', clearedIcon: '🗝️', name: 'Owl Detective Gate', zh: '猫头鹰侦探门' },
    { step: 5, icon: '🏰', clearedIcon: '🏆', name: 'Storybook Treehouse', zh: '森林树屋书馆' }
  ],
  teaching: [
    { step: 1, icon: '🌿', clearedIcon: '☀️', name: 'Misty Topic Hedge', zh: '迷雾主题树丛' },
    { step: 2, icon: '🪨', clearedIcon: '✋', name: 'Finger Stepping Stones', zh: '五指跳跳石' },
    { step: 3, icon: '🚧', clearedIcon: '🎨', name: 'Picture Drawbridge', zh: '科普画板桥' },
    { step: 4, icon: '🌳', clearedIcon: '👯', name: 'Twin-Sentence Tree', zh: '双子句智慧树' },
    { step: 5, icon: '🏰', clearedIcon: '🏆', name: 'Expert Forest Library', zh: '小专家森林图书馆' }
  ]
};

// ============================================================================
// 2D Side-Scrolling Forest Adventure World Component!
// - Renders a wide 2D forest world with sky, drifting clouds, parallax hills,
//   trees, pebble trail, 5 stage obstacles, and the walking animal sprite!
// - Animates walking forward from `prevStep` -> `step` with bouncy legs & dust!
// ============================================================================
export function mountForestAdventure(hostEl, {
  mode = 'narrative', // 'narrative' | 'teaching'
  step = 1,
  prevStep = 1,
  companionId = 'dino',
  onChangeCompanion = () => {},
  onSelectStep = () => {},
  speechEn = '',
  speechZh = '',
  autoSpeak = false
}) {
  const buddy = getCompanion(companionId);
  const obstacles = FOREST_OBSTACLES[mode] || FOREST_OBSTACLES.narrative;
  const curObstacle = obstacles[Math.min(obstacles.length - 1, Math.max(0, step - 1))];

  // World positions along a 2D track (percentage of the 180%-wide scrolling world)
  // 5 stops spaced evenly from 12% to 88%
  const stopX = [12, 31, 50, 69, 88];
  const fromIdx = Math.max(0, Math.min(4, prevStep - 1));
  const toIdx = Math.max(0, Math.min(4, step - 1));
  const isWalking = fromIdx !== toIdx;

  // Camera scroll offset (translateX on the 180%-wide world so character stays comfortably framed)
  const camShiftFor = (idx) => {
    const shifts = [0, -14, -28, -40, -44];
    return shifts[idx] ?? 0;
  };

  hostEl.innerHTML = `
    <div class="forest-adventure-card">
      <!-- Top HUD overlay bar -->
      <div class="forest-hud">
        <div class="forest-hud-left">
          <span class="chapter-pill" style="background:${buddy.color};">
            🌲 Stage ${step}/5 · ${curObstacle.icon} ${curObstacle.name}
          </span>
          <span class="zh-inline" style="color:#2D4A3E;">${curObstacle.zh}</span>
        </div>
        <div class="forest-hud-right">
          <button type="button" class="btn btn-sm btn-sun" id="btn-forest-talk">🔊 Hear ${buddy.name}</button>
          <div class="companion-switcher" title="Switch your forest buddy">
            ${COMPANIONS.map((c) => `
              <button type="button" class="buddy-dot ${c.id === buddy.id ? 'active' : ''}" data-pick-buddy="${c.id}" title="${c.name} · ${c.zhName}">${c.emoji}</button>
            `).join('')}
          </div>
        </div>
      </div>

      <!-- 2D Side-Scrolling Viewport -->
      <div class="forest-viewport ${mode === 'teaching' ? 'theme-teaching' : 'theme-narrative'}">
        <!-- Drifting Clouds (Sky Layer) -->
        <div class="forest-clouds" aria-hidden="true">
          <span class="cloud c1">☁️</span>
          <span class="cloud c2">☁️</span>
          <span class="cloud c3">☀️</span>
          <span class="cloud c4">☁️</span>
        </div>

        <!-- Parallax Distant Hills -->
        <div class="forest-hills" id="forest-hills" style="transform:translateX(${camShiftFor(fromIdx) * 0.45}%);">
          <svg viewBox="0 0 1200 130" preserveAspectRatio="none" class="hills-svg">
            <path d="M0,130 L0,78 Q120,22 250,72 T520,64 T820,76 T1080,45 L1200,72 L1200,130 Z" fill="#A9E6B8" opacity="0.72"/>
            <path d="M0,130 L0,92 Q160,48 340,88 T690,82 T990,90 L1200,70 L1200,130 Z" fill="#7FD89A" opacity="0.82"/>
          </svg>
        </div>

        <!-- Side-Scrolling World Track (Trees + Path + Obstacles + Walking Animal!) -->
        <div class="forest-world" id="forest-world" style="transform:translateX(${camShiftFor(fromIdx)}%);">
          <!-- Background Forest Trees -->
          <div class="forest-trees" aria-hidden="true">
            ${[4, 17, 25, 39, 45, 58, 64, 77, 83, 94].map((x, i) => `
              <span class="f-tree ${i % 2 === 0 ? 'big' : 'small'}" style="left:${x}%;">${i % 3 === 0 ? '🌲' : '🌳'}</span>
            `).join('')}
            ${[9, 22, 35, 48, 61, 74, 86].map((x, i) => `
              <span class="f-deco" style="left:${x}%;">${i % 2 === 0 ? '🍄' : '🌸'}</span>
            `).join('')}
          </div>

          <!-- Forest Dirt Trail -->
          <div class="forest-ground">
            <div class="forest-path-line"></div>
          </div>

          <!-- 5 Obstacles / Checkpoints Along the 2D Trail -->
          ${obstacles.map((ob, idx) => {
            const cleared = ob.step < step;
            const current = ob.step === step;
            const isFinish = ob.step === 5;
            return `
              <button
                type="button"
                class="forest-obstacle ${cleared ? 'cleared' : ''} ${current ? 'current' : ''} ${isFinish ? 'finish-gate' : ''}"
                style="left:${stopX[idx] + (isFinish ? 4.5 : 7)}%;"
                data-jump-step="${ob.step}"
                title="Stage ${ob.step}: ${ob.name}"
              >
                <span class="ob-burst" aria-hidden="true">✨</span>
                <span class="ob-emoji">${cleared ? ob.clearedIcon : ob.icon}</span>
                <span class="ob-tag">${cleared ? '✅ ' : ''}${ob.step}. ${ob.name.split(' ')[0]}</span>
              </button>
            `;
          }).join('')}

          <!-- Walking Cartoon Animal Sprite! -->
          <div
            class="forest-walker ${isWalking ? 'walking' : 'idle'}"
            id="forest-walker"
            style="left:${stopX[fromIdx]}%;"
          >
            <span class="walk-dust" aria-hidden="true">💨</span>
            ${buddy.spriteSvg}
          </div>
        </div>
      </div>

      <!-- Companion Speech Bubble Underneath the 2D Trail -->
      <div class="forest-speech-bar" style="background:${buddy.bg};border-color:${buddy.border};">
        <div class="forest-speech-badge" style="background:${buddy.color};">${buddy.emoji} ${buddy.name}</div>
        <div style="flex:1;">
          <p class="speech-en">"${speechEn}"</p>
          <p class="zh-block" style="margin-top:2px;">${speechZh}</p>
        </div>
      </div>
    </div>
  `;

  const walkerEl = hostEl.querySelector('#forest-walker');
  const worldEl = hostEl.querySelector('#forest-world');
  const hillsEl = hostEl.querySelector('#forest-hills');

  const triggerTalk = () => {
    walkerEl.classList.add('talking');
    speak(speechEn, {
      rate: 0.94,
      pitch: 1.12,
      onEnd: () => walkerEl.classList.remove('talking')
    });
  };

  // Trigger smooth 2D walk animation from prevStep -> step!
  if (isWalking) {
    if (toIdx > fromIdx) playSfx('clear');
    setTimeout(() => playSfx('step'), 180);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        walkerEl.style.left = `${stopX[toIdx]}%`;
        worldEl.style.transform = `translateX(${camShiftFor(toIdx)}%)`;
        hillsEl.style.transform = `translateX(${camShiftFor(toIdx) * 0.45}%)`;
        if (toIdx < fromIdx) walkerEl.classList.add('face-left');
      });
    });

    setTimeout(() => {
      walkerEl.classList.remove('walking', 'face-left');
      walkerEl.classList.add('idle');
      if (autoSpeak) triggerTalk();
    }, 950);
  } else if (autoSpeak) {
    setTimeout(triggerTalk, 180);
  }

  walkerEl.addEventListener('click', () => {
    playSfx('pop');
    triggerTalk();
  });

  hostEl.querySelector('#btn-forest-talk').addEventListener('click', () => {
    playSfx('pop');
    triggerTalk();
  });

  hostEl.querySelectorAll('[data-pick-buddy]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playSfx('pop');
      onChangeCompanion(btn.dataset.pickBuddy);
    });
  });

  hostEl.querySelectorAll('[data-jump-step]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playSfx('click');
      onSelectStep(Number(btn.dataset.jumpStep));
    });
  });
}
