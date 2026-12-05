// ============================================================================
// Word Crash Lab (Free-Input Phonics Splitter + 3 Games) + Floating Helper
// ============================================================================
import {
  STRETCH_WORDS,
  CRASH_WORDS,
  VOWEL_TWO_WAYS,
  SNAP_WORD_GROUPS,
  SIX_WORD_STEPS
} from './data.js';
import { splitWordByPhonics } from './phonics.js';
import { enhanceAllTextInputs } from './input_tools.js';
import {
  speak,
  speakPhonicsChunk,
  speakCrashSequence,
  fetchWholeWordPhonics,
  prefetchWordAudio,
  playWordNatural,
  playIpaAudio,
  playCrashAudioSequence,
  playSfx
} from './audio.js';

export function renderWordLab(container, { addStars, showToast }) {
  let activeGame = 'crash'; // 'crash' | 'stretch' | 'vowel'
  let crashIdx = 0;
  let customCrashWord = null; // { word, parts, rule, zh, emoji }
  let stretchIdx = 0;
  let stretchAnswer = [];
  let vowelIdx = 0;
  let vowelQuizMode = false;
  let vowelTarget = 'short';

  const render = () => {
    container.innerHTML = `
      <div class="studio-top">
        <div>
          <h1>🚗 Word Crash & Phonics Lab</h1>
          <p class="zh-block">拼读与拼写游乐场 · 支持自由输入任意英文单词，用自然拼读算法拆块碰撞！</p>
        </div>
        <button class="btn btn-sun btn-sm" id="btn-lab-hear-rule">🔊 Hear Phonics Tip</button>
      </div>

      <div class="lab-tabs">
        <button class="lab-tab ${activeGame === 'crash' ? 'active' : ''}" data-game="crash">
          <strong>🚗 Crash the Parts!</strong>
          <span class="zh-sub">自由输入拆词 & 碰碰车碰撞</span>
        </button>
        <button class="lab-tab ${activeGame === 'stretch' ? 'active' : ''}" data-game="stretch">
          <strong>🐌 Say → Slide → Hear → Write</strong>
          <span class="zh-sub">拉长听音拼写</span>
        </button>
        <button class="lab-tab ${activeGame === 'vowel' ? 'active' : ''}" data-game="vowel">
          <strong>🔄 Try It Two Ways!</strong>
          <span class="zh-sub">长短元音切换挑战</span>
        </button>
      </div>

      <div id="lab-stage" class="lab-stage"></div>
    `;

    container.querySelector('#btn-lab-hear-rule').addEventListener('click', () => {
      speak('Type any word you want to solve! Look at all the parts, try vowels two ways, and crash the parts together!');
    });

    container.querySelectorAll('.lab-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        playSfx('click');
        activeGame = btn.dataset.game;
        render();
      });
    });

    const stage = container.querySelector('#lab-stage');
    if (activeGame === 'crash') renderCrashGame(stage);
    else if (activeGame === 'stretch') renderStretchGame(stage);
    else renderVowelGame(stage);
  };

  // ---------- Game 1: Free-Input Phonics Splitter + Whole-Word IPA Crash! ----------
  const renderCrashGame = (stage) => {
    const preset = CRASH_WORDS[crashIdx];
    const item = customCrashWord || {
      word: preset.word,
      parts: preset.parts,
      emoji: preset.emoji,
      rule: preset.note,
      zh: preset.zh
    };

    // Start with placeholder parts, then immediately enrich from macOS Oxford Whole-Word IPA!
    let alignedData = {
      word: item.word,
      full_ipa: '',
      zh: item.zh || '',
      parts: item.parts.map((p) => ({ text: p, ipa: '', speak_ipa: '' }))
    };

    const drawStage = () => {
      const fullIpaLabel = alignedData.full_ipa ? `/${alignedData.full_ipa}/` : '';
      const glossZh = alignedData.zh || item.zh || '';
      stage.innerHTML = `
        <!-- Free-Input Phonics Splitter Bar -->
        <form id="custom-crash-form" class="custom-phonics-bar">
          <div style="flex:1;min-width:220px;">
            <label style="font-weight:800;font-size:0.9rem;display:block;margin-bottom:4px;">
              ✏️ Type ANY English Word to Split by Phonics! <span class="zh-inline">自由输入任意单词，按整词音标精准拆块发音</span>
            </label>
            <input type="text" id="inp-custom-word" class="text-input" placeholder="Try: plays, cartilage, bread, beach, great, ocean, sunflower..." value="${customCrashWord ? customCrashWord.word : ''}" />
          </div>
          <button type="submit" class="btn btn-grape" style="align-self:flex-end;">✂️ Split & Load Cars!</button>
        </form>

        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin:16px 0 12px;">
          <div>
            <h2>${item.emoji || '✨'} "${item.word}" <span style="font-weight:600;color:#2482DF;font-size:1.1rem;">${fullIpaLabel}</span></h2>
            <p class="zh-block">🧩 ${item.rule}${glossZh ? ` · ${glossZh}` : ''}</p>
          </div>
          <span class="mini-chip" style="background:#EEF7FF;border:2px solid #B6DCFF;">
            ${customCrashWord ? `${alignedData.parts.length} Phonics Parts` : `Word ${crashIdx + 1} / ${CRASH_WORDS.length}`}
          </span>
        </div>

        <div class="crash-arena" id="crash-arena">
          <div class="car-track">
            ${alignedData.parts.map((p, i) => `
              <div class="word-car ${i === 0 ? 'car-left' : (i === alignedData.parts.length - 1 ? 'car-right' : '')}" data-pidx="${i}">
                <div class="car-body chunk-${i % 3}">
                  <span>${p.text}</span>
                  ${p.ipa ? `<small class="car-phonics-cue">/${p.ipa}/</small>` : ''}
                </div>
                <div class="car-wheels"><span class="car-wheel"></span><span class="car-wheel"></span></div>
              </div>
              ${i < alignedData.parts.length - 1 ? `<span style="font-size:1.7rem;font-weight:800;color:#FF922B;">➕</span>` : ''}
            `).join('')}
          </div>

          <div id="crash-result-slot" style="min-height:58px;display:flex;align-items:center;justify-content:center;">
            <span style="color:#5A6282;font-weight:700;">Tap each car to hear its exact sound from "${item.word}", then hit <strong>CRASH!</strong> 👇</span>
          </div>
        </div>

        <div style="display:flex;justify-content:center;gap:12px;flex-wrap:wrap;margin-top:18px;">
          <button class="btn btn-coral" id="btn-do-crash">💥 CRASH PARTS TOGETHER! <span class="zh-inline">碰撞拼读</span></button>
          <button class="btn btn-sky" id="btn-hear-full">🔊 Hear "${item.word}"</button>
          <button class="btn btn-soft" id="btn-prev-crash">⬅️ Prev</button>
          <button class="btn btn-primary" id="btn-next-crash">Next Word ➡️</button>
        </div>

        <div style="margin-top:20px;padding-top:16px;border-top:2px dashed #E5DAC2;">
          <strong style="font-size:0.9rem;color:#5A6282;">Or tap a fun word to try:</strong>
          <div class="snap-grid">
            ${CRASH_WORDS.map((w, i) => `
              <button class="snap-word-btn" style="${!customCrashWord && i === crashIdx ? 'background:#FFE58F;border-color:#E3A317;color:#5C3A00;' : ''}" data-pick="${i}">${w.emoji} ${w.word}</button>
            `).join('')}
          </div>
        </div>
      `;

      enhanceAllTextInputs(stage, { showToast });

      stage.querySelector('#custom-crash-form').addEventListener('submit', (e) => {
        e.preventDefault();
        const raw = stage.querySelector('#inp-custom-word').value.trim();
        const res = splitWordByPhonics(raw);
        if (!res.word || res.parts.length === 0) {
          showToast('Type an English word like "dinosaur" or "bread"! ✏️');
          return;
        }
        customCrashWord = { ...res, emoji: '🌟' };
        playSfx('pop');
        renderCrashGame(stage);
      });

      stage.querySelectorAll('.word-car').forEach((car) => {
        car.addEventListener('click', () => {
          const p = alignedData.parts[Number(car.dataset.pidx)];
          if (!p) return;
          stage.querySelectorAll('.word-car').forEach((c) => c.classList.remove('speaking'));
          car.classList.add('speaking');
          playIpaAudio(p.speak_ipa, p.text, item.word).finally(() => {
            car.classList.remove('speaking');
          });
        });
      });

      stage.querySelector('#btn-do-crash').addEventListener('click', () => {
        const arena = stage.querySelector('#crash-arena');
        const slot = stage.querySelector('#crash-result-slot');
        arena.classList.remove('crashed');
        void arena.offsetWidth;
        arena.classList.add('crashed');
        slot.innerHTML = `<div class="crash-boom">💥 ${item.emoji || '✨'} ${item.word}!</div>`;
        playCrashAudioSequence(alignedData.parts, item.word, alignedData.full_ipa, {
          onStep: (t) => {
            const cars = stage.querySelectorAll('.word-car');
            cars.forEach((c) => c.classList.remove('speaking'));
            if (t && t.type === 'part' && cars[t.index]) {
              cars[t.index].classList.add('speaking');
            } else if (t && t.type === 'word') {
              playSfx('pop');
            }
          }
        });
        addStars(1, `Crashed "${item.word}"! ✨`);
      });

      stage.querySelector('#btn-hear-full').addEventListener('click', () => {
        playWordNatural(item.word);
      });

      stage.querySelector('#btn-prev-crash').addEventListener('click', () => {
        playSfx('click');
        customCrashWord = null;
        crashIdx = (crashIdx - 1 + CRASH_WORDS.length) % CRASH_WORDS.length;
        renderCrashGame(stage);
      });

      stage.querySelector('#btn-next-crash').addEventListener('click', () => {
        playSfx('click');
        customCrashWord = null;
        crashIdx = (crashIdx + 1) % CRASH_WORDS.length;
        renderCrashGame(stage);
      });

      stage.querySelectorAll('[data-pick]').forEach((b) => {
        b.addEventListener('click', () => {
          playSfx('click');
          customCrashWord = null;
          crashIdx = Number(b.dataset.pick);
          renderCrashGame(stage);
        });
      });
    };

    drawStage();

    // Fetch exact whole-word Oxford IPA alignment from local server, warm audio cache & refresh badges
    fetchWholeWordPhonics(item.word, item.parts).then((res) => {
      if (!res || res.word !== item.word) return;
      alignedData = res;
      prefetchWordAudio(res);
      if (activeGame === 'crash') drawStage();
    });
  };

  // ---------- Game 2: Say It → Slide It → Hear It → Write It ----------
  const renderStretchGame = (stage) => {
    const item = STRETCH_WORDS[stretchIdx];
    const distractors = ['m', 's', 'e', 'p', 'l', 'n', 'r', 'd'].filter((x) => !item.sounds.includes(x)).slice(0, 3);
    const tilePool = [...item.sounds, ...distractors].sort((a, b) => a.localeCompare(b));

    stage.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:14px;">
        <div>
          <h2>🐌 Say it → Slide it → Hear it → Write it!</h2>
          <p class="zh-block">${item.hint} · ${item.zh}</p>
        </div>
        <span class="mini-chip" style="background:#FFF6D6;">Word ${stretchIdx + 1} / ${STRETCH_WORDS.length}</span>
      </div>

      <div class="stretch-box">
        <div style="font-size:3.5rem;line-height:1.1;">${item.emoji}</div>
        <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin:12px 0;">
          <button class="btn btn-sky btn-sm" id="btn-say-normal">🔊 1. Say it!</button>
          <button class="btn btn-sun btn-sm" id="btn-slide-slow">🐌 2. Slide it SLOW!</button>
          <button class="btn btn-soft btn-sm" id="btn-clear-slots">↺ Reset</button>
        </div>

        <p style="font-weight:700;color:#5A6282;margin:8px 0 4px;">3. Hear each sound & tap tiles to build the word (4. Write it!):</p>
        <div class="answer-slot-row" id="answer-slots">
          ${item.sounds.map((_, i) => `
            <div class="answer-slot ${stretchAnswer[i] ? 'filled' : ''}" data-slot="${i}">${stretchAnswer[i] || '?'}</div>
          `).join('')}
        </div>

        <div class="tile-bank">
          ${tilePool.map((t) => `<button class="letter-tile" data-tile="${t}">${t}</button>`).join('')}
        </div>

        <div style="margin-top:16px;display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">
          <button class="btn btn-primary" id="btn-check-stretch">✅ Check My Sounds!</button>
          <button class="btn btn-soft" id="btn-next-stretch">Next Word ➡️</button>
        </div>
      </div>
    `;

    let stretchAligned = {
      word: item.word,
      parts: item.sounds.map((s) => ({ text: s, ipa: '', speak_ipa: '' }))
    };
    fetchWholeWordPhonics(item.word, item.sounds).then((res) => {
      if (res && res.word === item.word) {
        stretchAligned = res;
        prefetchWordAudio(res);
      }
    });

    stage.querySelector('#btn-say-normal').addEventListener('click', () => playWordNatural(item.word));
    stage.querySelector('#btn-slide-slow').addEventListener('click', () => {
      playCrashAudioSequence(stretchAligned.parts, item.word);
    });
    stage.querySelector('#btn-clear-slots').addEventListener('click', () => {
      playSfx('click');
      stretchAnswer = [];
      renderStretchGame(stage);
    });

    stage.querySelectorAll('.letter-tile').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (stretchAnswer.length >= item.sounds.length) return;
        const val = btn.dataset.tile;
        const matchPart = stretchAligned.parts.find((p) => p.text === val);
        if (matchPart && matchPart.speak_ipa) {
          playIpaAudio(matchPart.speak_ipa, val, item.word);
        } else {
          playSfx('pop');
          speakPhonicsChunk(val, item.word);
        }
        stretchAnswer.push(val);
        renderStretchGame(stage);
      });
    });

    stage.querySelectorAll('.answer-slot').forEach((slot) => {
      slot.addEventListener('click', () => {
        const i = Number(slot.dataset.slot);
        if (stretchAnswer[i] !== undefined) {
          stretchAnswer.splice(i, 1);
          playSfx('click');
          renderStretchGame(stage);
        }
      });
    });

    stage.querySelector('#btn-check-stretch').addEventListener('click', () => {
      const built = stretchAnswer.join('');
      if (built === item.word) {
        playSfx('star');
        speak(`Awesome! ${item.word}!`);
        addStars(2, `Spelled "${item.word}" by hearing every sound! 🌟`);
        setTimeout(() => {
          stretchAnswer = [];
          stretchIdx = (stretchIdx + 1) % STRETCH_WORDS.length;
          renderStretchGame(stage);
        }, 1100);
      } else {
        playSfx('oops');
        showToast(`Nice try! Slide "${item.word}" slowly again and listen to each part! 🐌`);
        playCrashAudioSequence(stretchAligned.parts, item.word);
      }
    });

    stage.querySelector('#btn-next-stretch').addEventListener('click', () => {
      playSfx('click');
      stretchAnswer = [];
      stretchIdx = (stretchIdx + 1) % STRETCH_WORDS.length;
      renderStretchGame(stage);
    });
  };

  // ---------- Game 3: Try It Two Ways (Long vs Short Vowels) ----------
  const renderVowelGame = (stage) => {
    const pair = VOWEL_TWO_WAYS[vowelIdx];
    const targetWord = vowelTarget === 'short' ? pair.shortWord : pair.longWord;
    const targetEmoji = vowelTarget === 'short' ? pair.shortEmoji : pair.longEmoji;

    stage.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:10px;">
        <div>
          <h2>🔄 Try It Two Ways: Short vs. Long Vowel "${pair.vowel.toUpperCase()}"</h2>
          <p class="zh-block">${pair.zh}</p>
        </div>
        <div style="display:flex;gap:8px;">
          <button class="btn btn-sm ${!vowelQuizMode ? 'btn-sky' : 'btn-soft'}" id="btn-vowel-explore">🎧 Explore</button>
          <button class="btn btn-sm ${vowelQuizMode ? 'btn-grape' : 'btn-soft'}" id="btn-vowel-quiz">🎯 Listening Quiz</button>
        </div>
      </div>

      ${vowelQuizMode ? `
        <div style="background:#F6F1FF;border:2px solid #D0BFFF;border-radius:18px;padding:16px;text-align:center;margin-bottom:14px;">
          <p style="font-weight:800;margin:0 0 8px;">🎯 Listen carefully! Which card matches what you hear?</p>
          <button class="btn btn-grape" id="btn-play-quiz-word">🔊 Play Mystery Word (${targetEmoji})</button>
        </div>
      ` : ''}

      <div class="vowel-compare">
        <div class="vowel-card short-card" id="card-short">
          <span class="mini-chip">SHORT Vowel · 短元音</span>
          <div style="font-size:3rem;margin-top:8px;">${pair.shortEmoji}</div>
          <div class="vowel-word">${pair.shortWord}</div>
          <p style="margin:6px 0 10px;font-weight:700;color:#5A6282;">"${pair.shortSentence}"</p>
          <button class="btn btn-coral btn-sm">🔊 Hear Short Sound</button>
        </div>

        <div class="vowel-card long-card" id="card-long">
          <span class="mini-chip">LONG Vowel (Magic e!) · 长元音</span>
          <div style="font-size:3rem;margin-top:8px;">${pair.longEmoji}</div>
          <div class="vowel-word">${pair.longWord}</div>
          <p style="margin:6px 0 10px;font-weight:700;color:#5A6282;">"${pair.longSentence}"</p>
          <button class="btn btn-sky btn-sm">🔊 Hear Long Sound</button>
        </div>
      </div>

      <div style="display:flex;justify-content:center;gap:10px;margin-top:14px;">
        <button class="btn btn-soft" id="btn-prev-vowel">⬅️ Prev Pair</button>
        <button class="btn btn-primary" id="btn-next-vowel">Next Vowel Pair ➡️</button>
      </div>
    `;

    stage.querySelector('#btn-vowel-explore').addEventListener('click', () => {
      vowelQuizMode = false;
      renderVowelGame(stage);
    });
    stage.querySelector('#btn-vowel-quiz').addEventListener('click', () => {
      vowelQuizMode = true;
      vowelTarget = Math.random() < 0.5 ? 'short' : 'long';
      renderVowelGame(stage);
      setTimeout(() => speak(vowelTarget === 'short' ? pair.shortWord : pair.longWord, { rate: 0.84 }), 150);
    });

    if (vowelQuizMode) {
      stage.querySelector('#btn-play-quiz-word').addEventListener('click', () => speak(targetWord, { rate: 0.84 }));
    }

    const handleCard = (which) => {
      const word = which === 'short' ? pair.shortWord : pair.longWord;
      const sent = which === 'short' ? pair.shortSentence : pair.longSentence;
      if (!vowelQuizMode) {
        playSfx('pop');
        speak(`${word}. ${sent}`);
      } else if (which === vowelTarget) {
        playSfx('star');
        speak(`Yes! ${word}!`);
        addStars(2, `You tried it two ways and found "${word}"! ⭐`);
        setTimeout(() => {
          vowelIdx = (vowelIdx + 1) % VOWEL_TWO_WAYS.length;
          vowelTarget = Math.random() < 0.5 ? 'short' : 'long';
          renderVowelGame(stage);
        }, 950);
      } else {
        playSfx('oops');
        showToast('Close! Try the other vowel sound! 🔄');
        speak(targetWord, { rate: 0.82 });
      }
    };

    stage.querySelector('#card-short').addEventListener('click', () => handleCard('short'));
    stage.querySelector('#card-long').addEventListener('click', () => handleCard('long'));

    stage.querySelector('#btn-prev-vowel').addEventListener('click', () => {
      playSfx('click');
      vowelIdx = (vowelIdx - 1 + VOWEL_TWO_WAYS.length) % VOWEL_TWO_WAYS.length;
      renderVowelGame(stage);
    });
    stage.querySelector('#btn-next-vowel').addEventListener('click', () => {
      playSfx('click');
      vowelIdx = (vowelIdx + 1) % VOWEL_TWO_WAYS.length;
      renderVowelGame(stage);
    });
  };

  render();
}

// ============================================================================
// Floating Spelling Helper Drawer (Now with Live Phonics Splitter!)
// ============================================================================
export function setupSpellingDrawer({ onInsertWord }) {
  const backdrop = document.getElementById('helper-backdrop');
  const drawer = document.getElementById('spelling-drawer');
  const body = document.getElementById('drawer-body');
  let tab = 'stretch';

  const open = () => {
    playSfx('click');
    backdrop.classList.remove('hidden');
    drawer.classList.remove('hidden');
    renderDrawerBody();
  };

  const close = () => {
    backdrop.classList.add('hidden');
    drawer.classList.add('hidden');
  };

  document.getElementById('btn-open-helper').addEventListener('click', open);
  document.getElementById('btn-close-helper').addEventListener('click', close);
  backdrop.addEventListener('click', close);

  drawer.querySelectorAll('.drawer-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      playSfx('click');
      tab = btn.dataset.htab;
      drawer.querySelectorAll('.drawer-tab').forEach((b) => b.classList.toggle('active', b === btn));
      renderDrawerBody();
    });
  });

  const renderDrawerBody = () => {
    if (tab === 'stretch') {
      body.innerHTML = `
        <div class="card" style="padding:14px;background:#FFFDF6;">
          <h3>🐌 Stretch Any Word Out!</h3>
          <p class="zh-block">输入你想写但不确定怎么拼的词，点“慢速拉长读”听音写下来，不怕拼错，勇敢写下去！</p>
          <input type="text" id="helper-stretch-input" class="text-input" placeholder="Type a word (e.g., mountain, goggles)..." style="margin:10px 0;" />
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-sun btn-sm" id="btn-helper-slow">🐌 Slide Slow</button>
            <button class="btn btn-sky btn-sm" id="btn-helper-say">🔊 Say Normal</button>
            <button class="btn btn-primary btn-sm" id="btn-helper-insert">➕ Insert</button>
          </div>
          <div id="helper-letter-bubbles" class="phoneme-row" style="margin-top:12px;"></div>
        </div>
        <div style="margin-top:14px;">
          <h4 style="margin-bottom:6px;">Quick Words (Tap to hear & insert):</h4>
          <div class="snap-grid">
            ${STRETCH_WORDS.map((w) => `<button class="snap-word-btn" data-quick="${w.word}">${w.emoji} ${w.word}</button>`).join('')}
          </div>
        </div>
      `;

      const inp = body.querySelector('#helper-stretch-input');
      enhanceAllTextInputs(body, { showToast: () => {} });
      const bubbles = body.querySelector('#helper-letter-bubbles');
      const updateBubbles = () => {
        const val = inp.value.trim();
        bubbles.innerHTML = val
          ? val.split('').map((ch) => `<span class="sound-bubble" style="min-width:38px;height:40px;font-size:1.1rem;">${ch}</span>`).join('')
          : '';
      };
      inp.addEventListener('input', updateBubbles);
      body.querySelector('#btn-helper-slow').addEventListener('click', () => {
        const val = inp.value.trim();
        if (!val) return;
        speak(val, { rate: 0.45 });
        updateBubbles();
      });
      body.querySelector('#btn-helper-say').addEventListener('click', () => {
        const val = inp.value.trim();
        if (val) speak(val, { rate: 0.9 });
      });
      body.querySelector('#btn-helper-insert').addEventListener('click', () => {
        const val = inp.value.trim();
        if (val) {
          onInsertWord(val + ' ');
          playSfx('pop');
        }
      });
      body.querySelectorAll('[data-quick]').forEach((b) => {
        b.addEventListener('click', () => {
          const w = b.dataset.quick;
          speak(w);
          onInsertWord(w + ' ');
          playSfx('pop');
        });
      });
    } else if (tab === 'snap') {
      body.innerHTML = `
        <p style="margin-top:0;font-size:0.88rem;color:#5A6282;">Tap any Snap Word to <strong>hear it</strong> & <strong>drop it into your story</strong>!<span class="zh-sub">点击任意高频词，听发音并一键插入！</span></p>
        ${SNAP_WORD_GROUPS.map((g) => `
          <div style="margin-bottom:16px;">
            <h4>${g.title} <span class="zh-inline">${g.zh}</span></h4>
            <div class="snap-grid">
              ${g.words.map((w) => `<button class="snap-word-btn" data-snap="${w}">${w}</button>`).join('')}
            </div>
          </div>
        `).join('')}
      `;
      body.querySelectorAll('[data-snap]').forEach((b) => {
        b.addEventListener('click', () => {
          const w = b.dataset.snap;
          speak(w);
          onInsertWord(w + ' ');
          playSfx('pop');
        });
      });
    } else if (tab === 'parts') {
      body.innerHTML = `
        <div class="card" style="padding:12px;background:#F3F8FF;margin-bottom:12px;">
          <strong style="font-size:0.9rem;">✂️ Split Any Word by Phonics:</strong>
          <div style="display:flex;gap:6px;margin-top:6px;">
            <input type="text" id="drawer-split-inp" class="text-input" placeholder="Type any word..." />
            <button class="btn btn-grape btn-sm" id="btn-drawer-split">Split</button>
          </div>
          <div id="drawer-split-out" style="margin-top:8px;"></div>
        </div>
        <div style="display:grid;gap:8px;">
          ${CRASH_WORDS.map((w, idx) => `
            <div style="background:#fff;border:2px solid #D7EAFF;border-radius:14px;padding:9px 11px;display:flex;align-items:center;justify-content:space-between;gap:8px;">
              <div>
                <strong>${w.emoji} ${w.parts.join(' + ')} = ${w.word}</strong>
                <span class="zh-sub">${w.zh}</span>
              </div>
              <div style="display:flex;gap:6px;">
                <button class="btn btn-sky btn-sm" data-hear-crash="${idx}">🔊</button>
                <button class="btn btn-primary btn-sm" data-ins-crash="${w.word}">➕</button>
              </div>
            </div>
          `).join('')}
        </div>
      `;

      const out = body.querySelector('#drawer-split-out');
      enhanceAllTextInputs(body, { showToast: () => {} });
      body.querySelector('#btn-drawer-split').addEventListener('click', async () => {
        const raw = body.querySelector('#drawer-split-inp').value.trim();
        const res = splitWordByPhonics(raw);
        if (!res.word) return;
        playSfx('crash');
        const aligned = await fetchWholeWordPhonics(res.word, res.parts);
        if (aligned) {
          playCrashAudioSequence(aligned.parts, res.word, aligned.full_ipa);
        } else {
          speakCrashSequence(res.parts, res.word);
        }
        const partBadges = aligned
          ? aligned.parts.map((p) => `${p.text}${p.ipa ? ` (/${p.ipa}/)` : ''}`).join(' + ')
          : res.parts.join(' + ');
        out.innerHTML = `
          <div style="background:#fff;border:2px solid #B6DCFF;border-radius:12px;padding:8px 10px;display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <div>
              <strong>💥 ${partBadges} = ${res.word}</strong>
              <span class="zh-sub">${res.rule}</span>
            </div>
            <button class="btn btn-primary btn-sm" id="btn-ins-custom-split">➕</button>
          </div>
        `;
        out.querySelector('#btn-ins-custom-split').addEventListener('click', () => {
          onInsertWord(res.word + ' ');
          playSfx('pop');
        });
      });

      body.querySelectorAll('[data-hear-crash]').forEach((b) => {
        b.addEventListener('click', async () => {
          const w = CRASH_WORDS[Number(b.dataset.hearCrash)];
          const aligned = await fetchWholeWordPhonics(w.word, w.parts);
          if (aligned) playCrashAudioSequence(aligned.parts, w.word, aligned.full_ipa);
          else speakCrashSequence(w.parts, w.word);
        });
      });
      body.querySelectorAll('[data-ins-crash]').forEach((b) => {
        b.addEventListener('click', () => {
          onInsertWord(b.dataset.insCrash + ' ');
          playSfx('pop');
        });
      });
    } else {
      body.innerHTML = `
        <h3 style="margin-bottom:8px;">💡 Solving Hard Words (6 Steps)</h3>
        <p class="zh-block" style="margin-bottom:12px;">遇到难词时的六步拆解策略：</p>
        <div style="display:grid;gap:10px;">
          ${SIX_WORD_STEPS.map((s) => `
            <div style="background:#fff;border:2px solid #EFE5D1;border-radius:14px;padding:10px 12px;display:flex;gap:10px;align-items:flex-start;">
              <span style="font-size:1.5rem;">${s.icon}</span>
              <div>
                <strong>${s.num}. ${s.title}</strong> <span class="zh-inline">${s.zh}</span>
                <p style="margin:3px 0 0;font-size:0.84rem;color:#5A6282;">${s.desc}</p>
              </div>
            </div>
          `).join('')}
        </div>
      `;
    }
  };

  return { open, close };
}
