// ============================================================================
// StorySeed Studio — Main Application Controller
// ============================================================================
import { MODEL_BOOKS } from './data.js';
import { COMPANIONS, getCompanion } from './companions.js';
import { playSfx, speak } from './audio.js';
import { renderWordLab, setupSpellingDrawer } from './wordlab.js';
import { renderNarrativeStudio, renderTeachingStudio, insertIntoActiveWriting } from './studio.js';
import { renderBookshelf, openBookReader } from './bookshelf.js';

const STORAGE_KEYS = {
  books: 'storyseed_books_v1',
  seedDraft: 'storyseed_seed_draft_v1',
  teachDraft: 'storyseed_teach_draft_v1',
  lang: 'storyseed_lang_v1',
  companion: 'storyseed_companion_v1'
};

function loadJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJson(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // Ignore storage quota errors
  }
}

const state = {
  view: 'home',
  companionId: loadJson(STORAGE_KEYS.companion, 'dino'),
  books: loadJson(STORAGE_KEYS.books, MODEL_BOOKS),
  seedDraft: loadJson(STORAGE_KEYS.seedDraft, {
    title: '',
    author: 'Little Author',
    seedLabel: '',
    step: 1,
    themeIdx: 0,
    pages: [
      { heading: 'Page 1 · Beginning', text: '', drawing: null, popouts: [] },
      { heading: 'Page 2 · Middle', text: '', drawing: null, popouts: [] },
      { heading: 'Page 3 · Ending', text: '', drawing: null, popouts: [] }
    ],
    checklist: {}
  }),
  teachDraft: loadJson(STORAGE_KEYS.teachDraft, {
    topicId: '',
    title: '',
    author: 'Little Expert',
    step: 1,
    pages: [
      { heading: 'Page 1: Where', fact: '', twin: '', text: '', drawing: null, popouts: [] },
      { heading: 'Page 2: What You Need', fact: '', twin: '', text: '', drawing: null, popouts: [] },
      { heading: 'Page 3: Fun Facts', fact: '', twin: '', text: '', drawing: null, popouts: [] }
    ],
    checklist: {}
  }),
  enOnly: loadJson(STORAGE_KEYS.lang, false)
};

function showToast(msg) {
  const wrap = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  wrap.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transition = 'opacity 0.25s ease';
    setTimeout(() => el.remove(), 260);
  }, 2600);
}

function launchConfetti() {
  const layer = document.getElementById('confetti-layer');
  const colors = ['#FF6B7A', '#FFC947', '#38C695', '#4DA8FF', '#9B72FF', '#FF9A62'];
  for (let i = 0; i < 48; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti-piece';
    piece.style.left = Math.random() * 100 + 'vw';
    piece.style.top = -10 - Math.random() * 60 + 'px';
    piece.style.background = colors[i % colors.length];
    piece.style.animationDelay = Math.random() * 0.35 + 's';
    piece.style.transform = `rotate(${Math.random() * 360}deg)`;
    layer.appendChild(piece);
    setTimeout(() => piece.remove(), 1900);
  }
}

function addStars(_amount, reason = '') {
  if (reason) showToast(reason.replace(/⭐/g, '✨'));
}

function setCompanion(id) {
  state.companionId = id;
  saveJson(STORAGE_KEYS.companion, id);
}

function applyLangMode() {
  document.body.classList.toggle('en-only', !!state.enOnly);
  document.getElementById('lang-label').textContent = state.enOnly ? 'EN Only' : 'EN + 中';
}

const helperDrawer = setupSpellingDrawer({
  onInsertWord: (word) => {
    const inserted = insertIntoActiveWriting(word);
    if (inserted) {
      showToast(`Added "${word.trim()}" into your writing! ✨`);
    } else {
      showToast(`Heard "${word.trim()}"! Open a writing page to insert it directly.`);
    }
  }
});

function saveBooks() {
  saveJson(STORAGE_KEYS.books, state.books);
}

function publishBook(book) {
  state.books.unshift(book);
  saveBooks();
  launchConfetti();
  playSfx('star');
  addStars(10, `Published "${book.title}"!`);
  speak(`Hooray! You published ${book.title}!`);
  navigate('bookshelf');
  setTimeout(() => {
    openBookReader(book, { saveBooks, addStars, showToast });
  }, 300);
}

function renderHome(container) {
  const myBooksCount = state.books.filter((b) => !b.isModel).length;
  const buddy = getCompanion(state.companionId);

  container.innerHTML = `
    <section class="hero-banner">
      <div>
        <div class="hero-badge">✨ Interactive English Writing & Phonics Adventure</div>
        <h1>Grow Tiny Seeds Into Amazing English Books! 🌱✨</h1>
        <p class="hero-desc">
          Pick a cartoon buddy to guide you step by step! Play Phonics Word-Crash games, draw scenes with emojis & giant POP-OUT words, speak or snap photos of your notebook, and publish real illustrated books!
          <span class="zh-sub" style="margin-top:6px;font-size:0.9rem;">
            选一位可爱的动物小伙伴陪你闯关：自然拼读拆词碰撞 + 小种子故事冒险 + 科普双子句小书 + 手绘魔法放大词与语音/拍照识字！
          </span>
        </p>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <button class="btn btn-primary" data-go="teaching">📘 Teaching Book Adventure</button>
          <button class="btn btn-coral" data-go="narrative">🍉 Seed Story Adventure</button>
          <button class="btn btn-sky" data-go="wordlab">🚗 Word Crash Lab</button>
        </div>
      </div>

      <div class="hero-notebook-preview">
        <h3>🐾 Choose Your Writing Buddy <span class="zh-inline">选你的伙伴</span></h3>
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:10px;">
          <div style="width:76px;height:76px;flex-shrink:0;">${buddy.svg}</div>
          <div>
            <strong style="font-family:var(--font-display);font-size:1.1rem;">${buddy.name}</strong>
            <span class="zh-sub">${buddy.zhName}</span>
            <p style="margin:3px 0 0;font-size:0.84rem;color:#5A6282;">"${buddy.tagline}"</p>
          </div>
        </div>
        <div style="display:flex;gap:8px;justify-content:space-between;">
          ${COMPANIONS.map((c) => `
            <button type="button" class="home-buddy-btn ${c.id === buddy.id ? 'active' : ''}" data-home-buddy="${c.id}" style="background:${c.bg};border-color:${c.id === buddy.id ? c.color : c.border};">
              <span>${c.emoji}</span>
              <small>${c.name.split(' ')[1]}</small>
            </button>
          `).join('')}
        </div>
      </div>
    </section>

    <section class="world-grid">
      <article class="world-card wordlab" data-go="wordlab">
        <div>
          <div class="world-header">
            <span class="world-emoji">🚗</span>
            <span class="world-tag">Phonics & Spelling</span>
          </div>
          <h2>Word Crash Lab</h2>
          <p>Type ANY word to split it automatically by Phonics rules and crash bumper cars together, stretch sounds, and flip Long vs. Short vowels!</p>
          <p class="zh-block">拼读与拼写游乐场：自由输入单词按自然拼读自动拆块碰撞 + 拉长听音拼写 + 长短元音挑战</p>
        </div>
        <div class="world-pills">
          <span class="mini-chip">✂️ Free-Input Phonics Split</span>
          <span class="mini-chip">💥 Bumper Car Crash</span>
          <span class="mini-chip">🔄 Long vs. Short</span>
        </div>
      </article>

      <article class="world-card narrative" data-go="narrative">
        <div>
          <div class="world-header">
            <span class="world-emoji">🍉</span>
            <span class="world-tag">Story Adventure</span>
          </div>
          <h2>Seed Story Adventure</h2>
          <p>Follow your animal buddy to pick a teeny-tiny seed, sketch with 100+ emojis, unfreeze characters (Move, Talk, Feel, Think), and draw giant POP-OUT words!</p>
          <p class="zh-block">小故事闯关工坊：卡通伙伴全程语音引导 → 挑小种子 → 绘画+系统Emoji → 语音/拍照输入与手绘放大词</p>
        </div>
        <div class="world-pills">
          <span class="mini-chip">🎤 Voice & 📷 Photo OCR</span>
          <span class="mini-chip">🏃 Move · 💬 Talk · ❤️ Feel</span>
          <span class="mini-chip">🎨 Draw POP-OUT Words</span>
        </div>
      </article>

      <article class="world-card teaching" data-go="teaching">
        <div>
          <div class="world-header">
            <span class="world-emoji">📘</span>
            <span class="world-tag">Nonfiction Expert</span>
          </div>
          <h2>Teaching Book Adventure</h2>
          <p>Become an expert! Plan chapters on your fingers, make Teaching Pictures (Labels, Arrows, Zoom-In), and answer reader questions with Twin Sentences!</p>
          <p class="zh-block">科普教学书闯关工坊：主题云朵 → 手指规划 → 标签/箭头/放大镜插画 → 小读者提问与双子句写作</p>
        </div>
        <div class="world-pills">
          <span class="mini-chip">✋ Plan on Fingers</span>
          <span class="mini-chip">🏷️ Labels & 🔍 Zoom-In</span>
          <span class="mini-chip">👯 Twin Sentences</span>
        </div>
      </article>

      <article class="world-card bookshelf" data-go="bookshelf">
        <div>
          <div class="world-header">
            <span class="world-emoji">📚</span>
            <span class="world-tag">${myBooksCount} Published Book${myBooksCount === 1 ? '' : 's'}</span>
          </div>
          <h2>My Published Bookshelf</h2>
          <p>Collect and showcase every story you publish! Flip pages with giant zoomed POP-OUT art, Smooth Voice read-aloud, Post-It notes, and printable keepsakes!</p>
          <p class="zh-block">我的书架：专门收藏并发布小朋友创作完成的所有绘本与科普小书，支持朗读、便利贴与打印！</p>
        </div>
        <div class="world-pills">
          <span class="mini-chip">🔊 Smooth Voice</span>
          <span class="mini-chip">💥 Zoomed Pop-Out Art</span>
          <span class="mini-chip">🖨️ Printable Book</span>
        </div>
      </article>
    </section>

    <section class="method-strip">
      <h3>🧭 4-Step English Writing & Phonics Magic <span class="zh-inline">英文写作与拼读四步魔法</span></h3>
      <div class="method-pillars">
        <div class="pillar-box">
          <strong>1. Brave Phonics Spelling</strong>
          <span>Never stop writing because of a hard word! Use 🔍 <em>Word Helper</em> to stretch sounds, find Snap Words, or split & crash word parts.</span>
        </div>
        <div class="pillar-box">
          <strong>2. Plan → Sketch → Write</strong>
          <span>Pick a small seed or expert topic, plan across 3+ pages on your fingers, and sketch pictures first so ideas always flow.</span>
        </div>
        <div class="pillar-box">
          <strong>3. Expand with Details</strong>
          <span>Bring stories to life with actions, talk, feelings, thoughts & hand-drawn POP-OUT words — or teach readers using Twin Sentences!</span>
        </div>
        <div class="pillar-box">
          <strong>4. Check & Publish!</strong>
          <span>Check Capitals & Full Stops, tick the self-checklist, read smoothly aloud, stick Post-It notes, and celebrate on My Bookshelf.</span>
        </div>
      </div>
    </section>
  `;

  container.querySelectorAll('[data-go]').forEach((el) => {
    el.addEventListener('click', () => {
      playSfx('pop');
      navigate(el.dataset.go);
    });
  });

  container.querySelectorAll('[data-home-buddy]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playSfx('pop');
      setCompanion(btn.dataset.homeBuddy);
      const chosen = getCompanion(btn.dataset.homeBuddy);
      speak(`Hi! I am ${chosen.name}! Let's write a fun story together!`, { pitch: 1.12 });
      renderHome(container);
    });
  });
}

function navigate(view) {
  state.view = view;
  document.querySelectorAll('.nav-pill').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.view === view);
  });

  const main = document.getElementById('app-main');
  window.scrollTo({ top: 0, behavior: 'smooth' });

  if (view === 'home') {
    renderHome(main);
  } else if (view === 'wordlab') {
    renderWordLab(main, { addStars, showToast });
  } else if (view === 'narrative') {
    renderNarrativeStudio(main, {
      draft: state.seedDraft,
      saveDraft: (d) => saveJson(STORAGE_KEYS.seedDraft, d),
      publishBook,
      addStars,
      showToast,
      openHelper: helperDrawer.open,
      companionId: state.companionId,
      setCompanion
    });
  } else if (view === 'teaching') {
    renderTeachingStudio(main, {
      draft: state.teachDraft,
      saveDraft: (d) => saveJson(STORAGE_KEYS.teachDraft, d),
      publishBook,
      addStars,
      showToast,
      openHelper: helperDrawer.open,
      companionId: state.companionId,
      setCompanion
    });
  } else if (view === 'bookshelf') {
    renderBookshelf(main, {
      books: state.books,
      saveBooks,
      addStars,
      showToast,
      navigate
    });
  }
}

document.getElementById('btn-home-logo').addEventListener('click', () => {
  playSfx('click');
  navigate('home');
});

document.querySelectorAll('.nav-pill').forEach((btn) => {
  btn.addEventListener('click', () => {
    playSfx('click');
    navigate(btn.dataset.view);
  });
});

document.getElementById('btn-lang-toggle').addEventListener('click', () => {
  state.enOnly = !state.enOnly;
  saveJson(STORAGE_KEYS.lang, state.enOnly);
  applyLangMode();
  playSfx('click');
});

['reader-modal', 'popout-modal', 'zoom-modal'].forEach((id) => {
  document.getElementById(id).addEventListener('click', (e) => {
    if (e.target.id === id) e.target.classList.add('hidden');
  });
});

applyLangMode();
navigate('home');
