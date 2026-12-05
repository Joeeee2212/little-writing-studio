// ============================================================================
// Story-Adventure Writing Studios — Unit 1 (Seed Story) & Unit 2 (Teaching Book)
// Guided by Talking Cartoon Companion + Keyboard/Voice/Photo-OCR + Freehand Pop-Out Art!
// ============================================================================
import {
  WATERMELON_THEMES,
  UNFREEZE_BOOSTERS,
  FIVE_W_QUESTIONS,
  TEACHING_TOPICS,
  READER_QUESTIONS,
  NARRATIVE_CHECKLIST,
  TEACHING_CHECKLIST
} from './data.js';
import { mountSketchPad, openPopOutWordDrawer } from './canvas.js';
import { mountForestAdventure, COMPANIONS, getCompanion } from './companions.js';
import { mountInputBar, enhanceAllTextInputs } from './input_tools.js';
import { speak, playSfx } from './audio.js';

function analyzeEditing(pages) {
  const issues = [];
  pages.forEach((p, i) => {
    const raw = (p.text || '').trim();
    const label = p.heading || `Page ${i + 1}`;
    if (!raw) {
      issues.push({ ok: false, page: i, msg: `${label}: No words yet — write, speak, or snap a photo!`, zh: `${label} 还没有文字哦，可以打字、语音说或拍照识字！` });
      return;
    }
    const startsCap = /^[A-Z"“]/.test(raw);
    const hasLowerI = /\bi\b/.test(raw);
    const endsPunct = /[.!?…"]$/.test(raw);

    if (startsCap && !hasLowerI && endsPunct) {
      issues.push({ ok: true, page: i, msg: `${label}: Great capitals & full stops! ✨`, zh: `${label} 的大写字母和句号都很棒！` });
    } else {
      const tips = [];
      if (!startsCap) tips.push('Start with a CAPITAL letter');
      if (hasLowerI) tips.push('Make the word "i" a big "I"');
      if (!endsPunct) tips.push('Add a full stop (.) or (!) at the end');
      issues.push({
        ok: false,
        page: i,
        msg: `${label}: ${tips.join(' · ')}`,
        zh: `${label} 小提醒：检查句首大写、单词 I 大写、句尾加句号`
      });
    }
  });
  return issues;
}

function autoPolishText(text) {
  let t = (text || '').trim();
  if (!t) return '';
  t = t.replace(/^([a-z])/, (m, c) => c.toUpperCase());
  t = t.replace(/\bi\b/g, 'I').replace(/\bi'/g, "I'");
  t = t.replace(/([.!?]\s+)([a-z])/g, (m, p1, c) => p1 + c.toUpperCase());
  if (!/[.!?…"]$/.test(t)) t += '.';
  return t;
}

let activeTextareaEl = null;
export function insertIntoActiveWriting(text) {
  if (!activeTextareaEl || !document.body.contains(activeTextareaEl)) return false;
  const el = activeTextareaEl;
  const start = el.selectionStart ?? el.value.length;
  const end = el.selectionEnd ?? el.value.length;
  const before = el.value.slice(0, start);
  const after = el.value.slice(end);
  const pad = before && !/\s$/.test(before) && !/^\s/.test(text) ? ' ' : '';
  el.value = before + pad + text + after;
  const newPos = start + pad.length + text.length;
  el.setSelectionRange(newPos, newPos);
  el.focus();
  el.dispatchEvent(new Event('input', { bubbles: true }));
  return true;
}

// ============================================================================
// UNIT 1: 🍉 SEED STORY ADVENTURE
// ============================================================================
export function renderNarrativeStudio(container, {
  draft, saveDraft, publishBook, addStars, showToast, openHelper, companionId, setCompanion
}) {
  let step = draft.step || 1;
  let prevStep = step;
  let activePage = 0;
  let themeIdx = draft.themeIdx || 0;
  let padHandle = null;

  const goStep = (targetStep, speakAfter = true) => {
    prevStep = step;
    step = targetStep;
    render(speakAfter);
  };

  const ensurePages = () => {
    if (!draft.pages || draft.pages.length < 3) {
      draft.pages = [
        { heading: 'Page 1 · Beginning', text: '', drawing: null, popouts: [] },
        { heading: 'Page 2 · Middle', text: '', drawing: null, popouts: [] },
        { heading: 'Page 3 · Ending', text: '', drawing: null, popouts: [] }
      ];
    }
    draft.pages.forEach((p) => { if (!Array.isArray(p.popouts)) p.popouts = []; });
    if (!draft.checklist) draft.checklist = {};
  };
  ensurePages();

  const cleanupPad = () => {
    if (padHandle) {
      padHandle.destroy();
      padHandle = null;
    }
  };

  const getStoryDialog = (curStep, curPage) => {
    const b = getCompanion(companionId);
    const title = draft.title || 'our tiny seed story';
    if (curStep === 1) {
      return {
        speechEn: `Whoa! A giant Watermelon Boulder is blocking our forest trail! Tap ONE tiny black seed to shrink it so we can walk deeper into the forest!`,
        speechZh: `哇！一颗大西瓜石头挡住了森林小路！快挑一颗黑黑的小种子把它变小，我们就能继续往前走啦！`
      };
    }
    if (curStep === 2) {
      const pagePrompts = [
        `Yay, we passed the boulder! Now the Sketching River blocks our way! Draw Page 1 (Beginning) to build the first plank of our bridge!`,
        `Great plank! Now sketch Page 2 (Middle) to build the middle of our river bridge!`,
        `One last plank! Sketch Page 3 (Ending) to finish our bridge across the Sketching River!`
      ];
      const pageZh = [
        `太棒啦，绕过大石头了！前面有条“画板小河”挡路，画出第1页（开头）来搭第一块桥板吧！`,
        `桥板搭好啦！继续画第2页（中间精彩部分），把小桥搭到河中央！`,
        `最后一块桥板！画好第3页（结尾），我们就能过河啦！`
      ];
      return {
        speechEn: pagePrompts[curPage],
        speechZh: pageZh[curPage]
      };
    }
    if (curStep === 3) {
      return {
        speechEn: `Brrr! A Frozen Ice Gate blocks the forest path! Write, speak, or snap a photo to unfreeze Page ${curPage + 1} with Move, Talk, Feel, Think & POP-OUT words to melt the ice!`,
        speechZh: `呀！前方有一道“冰冻魔法门”！通过打字、语音或拍照写出第 ${curPage + 1} 页故事，加上动作、对话、感受、想法和手绘放大词来融化冰门！`
      };
    }
    if (curStep === 4) {
      return {
        speechEn: `We reached the Owl Detective Gate! Check capital letters, full stops, and our Checklist so the owl unlocks the golden forest door!`,
        speechZh: `我们走到了“猫头鹰侦探关卡”！检查好大小写、句号并点选小作家清单，猫头鹰就会打开金色森林大门！`
      };
    }
    return {
      speechEn: `WOOHOO! ${b.name} and YOU walked all the way through the forest to the Storybook Treehouse! Hit Publish to celebrate "${title}"!`,
      speechZh: `耶！！你和${b.zhName}成功穿过整片森林，到达终点树屋书馆啦！快点发布《${title}》庆祝吧！`
    };
  };

  const render = (speakOnEnter = false) => {
    cleanupPad();
    draft.step = step;
    draft.themeIdx = themeIdx;
    saveDraft(draft);

    container.innerHTML = `
      <div class="studio-top">
        <div>
          <h1>🍉 Seed Story Forest Adventure</h1>
          <p class="zh-block">森林闯关小故事 · 每完成一个阶段就清除森林障碍，带领小动物走到终点完成整篇故事！</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-soft btn-sm" id="btn-new-seed-draft">✨ New Adventure</button>
          <button class="btn btn-sky btn-sm" id="btn-studio-helper">🔍 Word Helper</button>
        </div>
      </div>

      <div id="narrative-companion-host"></div>
      <div id="narrative-stage"></div>
    `;

    const dialog = getStoryDialog(step, activePage);
    mountForestAdventure(container.querySelector('#narrative-companion-host'), {
      mode: 'narrative',
      step,
      prevStep,
      companionId,
      onChangeCompanion: (newId) => {
        setCompanion(newId);
        companionId = newId;
        prevStep = step;
        render(true);
      },
      onSelectStep: (target) => goStep(target, true),
      speechEn: dialog.speechEn,
      speechZh: dialog.speechZh,
      autoSpeak: speakOnEnter
    });
    prevStep = step;

    container.querySelector('#btn-studio-helper').addEventListener('click', openHelper);
    container.querySelector('#btn-new-seed-draft').addEventListener('click', () => {
      if (window.confirm('Start a brand new Seed Story? (Your published books stay safe on My Bookshelf!)')) {
        draft.title = '';
        draft.seedLabel = '';
        draft.step = 1;
        draft.pages = [
          { heading: 'Page 1 · Beginning', text: '', drawing: null, popouts: [] },
          { heading: 'Page 2 · Middle', text: '', drawing: null, popouts: [] },
          { heading: 'Page 3 · Ending', text: '', drawing: null, popouts: [] }
        ];
        draft.checklist = {};
        activePage = 0;
        saveDraft(draft);
        goStep(1, true);
      }
    });

    const stage = container.querySelector('#narrative-stage');
    if (step === 1) renderStep1Seed(stage);
    else if (step === 2) renderStep2Sketch(stage);
    else if (step === 3) renderStep3Write(stage);
    else if (step === 4) renderStep4Edit(stage);
    else renderStep5Publish(stage);
  };

  // --- Step 1: Pick Buddy + Watermelon Seed ---
  const renderStep1Seed = (stage) => {
    const theme = WATERMELON_THEMES[themeIdx];
    const seedCoords = [
      { cx: 135, cy: 112 },
      { cx: 210, cy: 105 },
      { cx: 280, cy: 118 },
      { cx: 175, cy: 168 },
      { cx: 245, cy: 175 }
    ];

    stage.innerHTML = `
      <div class="card">
        <div style="margin-bottom:16px;">
          <h3 style="margin-bottom:8px;">🐾 Choose Your Story Guide Buddy <span class="zh-inline">先选一位陪你写故事的动物伙伴</span></h3>
          <div class="buddy-picker-grid">
            ${COMPANIONS.map((c) => `
              <button type="button" class="buddy-card ${c.id === companionId ? 'active' : ''}" data-choose-buddy="${c.id}" style="background:${c.bg};border-color:${c.id === companionId ? c.color : c.border};">
                <span style="font-size:1.9rem;">${c.emoji}</span>
                <div>
                  <strong>${c.name}</strong>
                  <span class="zh-sub">${c.zhName} · ${c.zhTagline}</span>
                </div>
              </button>
            `).join('')}
          </div>
        </div>

        <h2>🍉 Pick a Teeny-Tiny Seed Story (Not a Big Watermelon!)</h2>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin:12px 0;">
          ${WATERMELON_THEMES.map((t, i) => `
            <button class="btn btn-sm ${i === themeIdx ? 'btn-coral' : 'btn-soft'}" data-theme="${i}">🍉 ${t.watermelon}</button>
          `).join('')}
        </div>

        <div class="watermelon-layout">
          <div class="watermelon-stage">
            <strong style="display:block;margin-bottom:6px;">Big Watermelon: "${theme.watermelon}" <span class="zh-inline">${theme.zh}</span></strong>
            <svg class="watermelon-svg" viewBox="0 0 420 260" aria-label="Watermelon with clickable seeds">
              <path d="M 35 65 Q 210 10 385 65 L 210 245 Z" fill="#43C57A" stroke="#239B71" stroke-width="5" stroke-linejoin="round" />
              <path d="M 52 75 Q 210 28 368 75 L 210 232 Z" fill="#E9FBF0" />
              <path d="M 66 84 Q 210 42 354 84 L 210 222 Z" fill="#FF6B7A" />
              ${theme.seeds.map((sd, idx) => {
                const pos = seedCoords[idx];
                const isSel = draft.seedLabel === sd.label;
                return `
                  <g class="seed-node ${isSel ? 'active-seed' : ''}" data-seed="${sd.label}">
                    <ellipse cx="${pos.cx}" cy="${pos.cy}" rx="12" ry="18" fill="#2D3250" transform="rotate(${idx % 2 === 0 ? -18 : 18} ${pos.cx} ${pos.cy})" />
                    <text x="${pos.cx}" y="${pos.cy + 5}" text-anchor="middle" font-size="13">${sd.emoji}</text>
                  </g>
                `;
              }).join('')}
            </svg>
            <p style="font-size:0.86rem;color:#5A6282;margin:6px 0 0;">👆 Tap any black seed on the watermelon!</p>
          </div>

          <div>
            <div class="seed-list">
              ${theme.seeds.map((sd) => `
                <button class="seed-option ${draft.seedLabel === sd.label ? 'active' : ''}" data-seed="${sd.label}">
                  <span style="font-size:1.5rem;">${sd.emoji}</span>
                  <span>
                    ${sd.label}
                    <span class="zh-sub">${sd.zh}</span>
                  </span>
                </button>
              `).join('')}
            </div>

            <div style="margin-top:16px;padding:14px;background:#FFFDF6;border:2px dashed #E7D5AE;border-radius:16px;">
              <label style="font-weight:800;display:block;margin-bottom:6px;">✏️ Or type your own Seed Story Title:<span class="zh-inline">或自己写故事题目</span></label>
              <input type="text" id="inp-seed-title" class="text-input" value="${(draft.title || draft.seedLabel || '').replace(/"/g, '&quot;')}" placeholder="e.g., Eating Mango Ice Cream" />
              <label style="font-weight:800;display:block;margin:10px 0 6px;">👧 Author Name:<span class="zh-inline">小作家名字</span></label>
              <input type="text" id="inp-seed-author" class="text-input" value="${(draft.author || 'Little Author').replace(/"/g, '&quot;')}" placeholder="Your English name" />
            </div>

            <div style="margin-top:16px;display:flex;justify-content:flex-end;">
              <button class="btn btn-coral" id="btn-seed-next">🌱 Shrink Boulder & Walk On! ➡️</button>
            </div>
          </div>
        </div>
      </div>
    `;

    stage.querySelectorAll('[data-choose-buddy]').forEach((b) => {
      b.addEventListener('click', () => {
        playSfx('pop');
        setCompanion(b.dataset.chooseBuddy);
        companionId = b.dataset.chooseBuddy;
        render(true);
      });
    });

    stage.querySelectorAll('[data-theme]').forEach((b) => {
      b.addEventListener('click', () => {
        playSfx('click');
        themeIdx = Number(b.dataset.theme);
        renderStep1Seed(stage);
      });
    });

    stage.querySelectorAll('[data-seed]').forEach((el) => {
      el.addEventListener('click', () => {
        playSfx('pop');
        const label = el.dataset.seed;
        draft.seedLabel = label;
        draft.title = label;
        draft.topicLabel = `Seed from: ${theme.watermelon} 🍉`;
        saveDraft(draft);
        speak(label);
        renderStep1Seed(stage);
      });
    });

    stage.querySelector('#inp-seed-title').addEventListener('input', (e) => {
      draft.title = e.target.value;
      saveDraft(draft);
    });
    stage.querySelector('#inp-seed-author').addEventListener('input', (e) => {
      draft.author = e.target.value;
      saveDraft(draft);
    });
    enhanceAllTextInputs(stage, { showToast });

    stage.querySelector('#btn-seed-next').addEventListener('click', () => {
      if (!draft.title || !draft.title.trim()) {
        showToast('Pick a black seed or type your story title first! 🌱');
        return;
      }
      goStep(2, true);
    });
  };

  // --- Step 2: Touch & Tell + Sketch Across 3 Pages ---
  const renderStep2Sketch = (stage) => {
    const page = draft.pages[activePage];
    stage.innerHTML = `
      <div class="card">
        <div class="page-tabs">
          ${draft.pages.map((p, idx) => `
            <button class="page-tab ${idx === activePage ? 'active' : ''}" data-pg="${idx}">
              ${p.drawing ? '🎨 ' : ''}${p.heading}
            </button>
          `).join('')}
        </div>

        <div id="sketch-pad-host"></div>

        <div style="display:flex;justify-content:space-between;margin-top:16px;flex-wrap:wrap;gap:10px;">
          <button class="btn btn-soft" id="btn-s2-back">⬅️ Back to Seed</button>
          <div style="display:flex;gap:10px;">
            ${activePage < 2 ? `<button class="btn btn-sun" id="btn-next-sketch-pg">Next Scene (${activePage + 2}/3) ➡️</button>` : ''}
            <button class="btn btn-coral" id="btn-s2-next">🌉 Cross the River & Walk On! ➡️</button>
          </div>
        </div>
      </div>
    `;

    stage.querySelectorAll('.page-tab').forEach((b) => {
      b.addEventListener('click', () => {
        playSfx('page');
        activePage = Number(b.dataset.pg);
        render(false);
      });
    });

    padHandle = mountSketchPad(stage.querySelector('#sketch-pad-host'), {
      initialDataUrl: page.drawing,
      isTeaching: false,
      showToast,
      onSave: (dataUrl) => {
        draft.pages[activePage].drawing = dataUrl;
        saveDraft(draft);
      }
    });

    stage.querySelector('#btn-s2-back').addEventListener('click', () => goStep(1, true));
    const nextPgBtn = stage.querySelector('#btn-next-sketch-pg');
    if (nextPgBtn) {
      nextPgBtn.addEventListener('click', () => {
        playSfx('page');
        activePage += 1;
        render(true);
      });
    }
    stage.querySelector('#btn-s2-next').addEventListener('click', () => {
      activePage = 0;
      goStep(3, true);
    });
  };

  // --- Step 3: Write + Voice + Photo OCR + Freehand Pop-Out Words ---
  const renderStep3Write = (stage) => {
    const page = draft.pages[activePage];
    if (!Array.isArray(page.popouts)) page.popouts = [];

    stage.innerHTML = `
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
          <div class="page-tabs" style="margin-bottom:0;">
            ${draft.pages.map((p, idx) => `
              <button class="page-tab ${idx === activePage ? 'active' : ''}" data-pg="${idx}">
                ${p.text && p.text.trim() ? '✍️ ' : ''}${p.heading}
              </button>
            `).join('')}
          </div>
          <button class="btn btn-sky btn-sm" id="btn-read-page-aloud">🔊 Read My Page Aloud</button>
        </div>

        <div class="writing-grid">
          <div>
            ${page.drawing ? `
              <div style="margin-bottom:12px;border:2px solid #E3DAC6;border-radius:16px;overflow:hidden;background:#fff;">
                <img src="${page.drawing}" alt="My sketch" style="width:100%;max-height:175px;object-fit:contain;display:block;" />
              </div>
            ` : ''}

            <div id="narrative-input-bar"></div>

            <div class="notebook-paper">
              <div style="font-family:var(--font-display);font-weight:700;color:#FF6B7A;margin-bottom:6px;">
                ${page.heading} — "${draft.title}"
              </div>
              <textarea id="story-page-text" class="story-textarea" placeholder="Type here, tap 🎤 Voice Speak, or tap 📷 Photo → Text to scan your handwritten notebook!">${page.text || ''}</textarea>
            </div>

            <!-- Hand-Drawn Pop-Out Words Preview Strip -->
            <div class="popout-tray">
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
                <strong>💥 Hand-Drawn POP-OUT Words on This Page <span class="zh-inline">本页手绘魔法放大词（成书时自动放大！）</span></strong>
                <button type="button" class="btn btn-coral btn-sm" id="btn-draw-popout">🎨 Draw a POP-OUT Word!</button>
              </div>
              <div class="popout-thumbs" id="popout-thumbs">
                ${page.popouts.length
                  ? page.popouts.map((src, i) => `
                      <div class="popout-thumb-card">
                        <img src="${src}" alt="Hand-drawn pop-out word" />
                        <button type="button" class="popout-del-btn" data-del-pop="${i}" title="Remove">✕</button>
                      </div>
                    `).join('')
                  : `<span style="font-size:0.84rem;color:#8A92AC;">Tap "🎨 Draw a POP-OUT Word!" to draw BIG colorful words like BOOM!, l👀k, or D-R-O-P!</span>`
                }
              </div>
            </div>
          </div>

          <div class="booster-panel">
            <div class="booster-group">
              <h4>🏃 1. Make Them MOVE <span class="zh-inline">动作解冻</span></h4>
              <div class="prompt-chips">
                ${UNFREEZE_BOOSTERS.move.map((m) => `<button class="insert-chip move" data-ins="${m.text.replace(/"/g, '&quot;')}" title="${m.zh}">${m.text}</button>`).join('')}
              </div>
            </div>

            <div class="booster-group">
              <h4>💬 2. Make Them TALK <span class="zh-inline">加上对话</span></h4>
              <div class="prompt-chips">
                ${UNFREEZE_BOOSTERS.talk.map((m) => `<button class="insert-chip talk" data-ins="${m.text.replace(/"/g, '&quot;')}" title="${m.zh}">${m.text}</button>`).join('')}
              </div>
            </div>

            <div class="booster-group">
              <h4>❤️ 3. Make Them FEEL <span class="zh-inline">写出心情</span></h4>
              <div class="prompt-chips">
                ${UNFREEZE_BOOSTERS.feel.map((m) => `<button class="insert-chip feel" data-ins="${m.text.replace(/"/g, '&quot;')}" title="${m.zh}">${m.text}</button>`).join('')}
              </div>
            </div>

            <div class="booster-group">
              <h4>💭 4. Make Them THINK <span class="zh-inline">内心想法</span></h4>
              <div class="prompt-chips">
                ${UNFREEZE_BOOSTERS.think.map((m) => `<button class="insert-chip think" data-ins="${m.text.replace(/"/g, '&quot;')}" title="${m.zh}">${m.text}</button>`).join('')}
              </div>
            </div>

            <div class="booster-group">
              <h4>🪄 5. Author’s Craft Moves <span class="zh-inline">作家小魔法</span></h4>
              <div class="prompt-chips">
                <button class="insert-chip craft" id="btn-chip-draw-popout">🎨 Draw POP-OUT Art!</button>
                ${UNFREEZE_BOOSTERS.craft.filter((c) => c.label !== 'POP-OUT WORD').map((c) => `<button class="insert-chip craft" data-ins="${c.insert.replace(/"/g, '&quot;')}" title="${c.zh}">${c.label}</button>`).join('')}
              </div>
            </div>

            <div class="booster-group">
              <h4>❓ Revise with 5W1H <span class="zh-inline">提问延展细节</span></h4>
              <div class="prompt-chips">
                ${FIVE_W_QUESTIONS.map((q) => `<button class="insert-chip" data-ask="${q.prompt} ${q.zh}">${q.emoji} ${q.key}?</button>`).join('')}
              </div>
            </div>
          </div>
        </div>

        <div style="display:flex;justify-content:space-between;margin-top:18px;flex-wrap:wrap;gap:10px;">
          <button class="btn btn-soft" id="btn-s3-back">⬅️ Back to Sketches</button>
          <div style="display:flex;gap:10px;">
            ${activePage < 2 ? `<button class="btn btn-sun" id="btn-next-write-pg">Next Page (${activePage + 2}/3) ➡️</button>` : ''}
            <button class="btn btn-coral" id="btn-s3-next">✨ Melt Ice Gate & Walk On! ➡️</button>
          </div>
        </div>
      </div>
    `;

    const textarea = stage.querySelector('#story-page-text');
    activeTextareaEl = textarea;
    textarea.addEventListener('focus', () => { activeTextareaEl = textarea; });
    textarea.addEventListener('input', () => {
      draft.pages[activePage].text = textarea.value;
      saveDraft(draft);
    });

    mountInputBar(stage.querySelector('#narrative-input-bar'), {
      textarea,
      showToast,
      onTextAdded: () => addStars(1, 'Great words added! ⭐')
    });

    const launchPopOut = () => {
      openPopOutWordDrawer({
        onSaveArt: (pngUrl) => {
          draft.pages[activePage].popouts.push(pngUrl);
          saveDraft(draft);
          addStars(2, 'Hand-drawn POP-OUT Word added! 💥⭐');
          renderStep3Write(stage);
        }
      });
    };

    stage.querySelector('#btn-draw-popout').addEventListener('click', launchPopOut);
    stage.querySelector('#btn-chip-draw-popout').addEventListener('click', launchPopOut);

    stage.querySelectorAll('[data-del-pop]').forEach((b) => {
      b.addEventListener('click', () => {
        draft.pages[activePage].popouts.splice(Number(b.dataset.delPop), 1);
        saveDraft(draft);
        renderStep3Write(stage);
      });
    });

    stage.querySelectorAll('.page-tab').forEach((b) => {
      b.addEventListener('click', () => {
        playSfx('page');
        activePage = Number(b.dataset.pg);
        render(false);
      });
    });

    stage.querySelector('#btn-read-page-aloud').addEventListener('click', () => {
      const txt = textarea.value.trim();
      if (!txt) {
        showToast('Write or speak a sentence first, then hear it read smoothly! 🔊');
        return;
      }
      speak(txt, { rate: 0.9 });
    });

    stage.querySelectorAll('[data-ins]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeTextareaEl = textarea;
        insertIntoActiveWriting(btn.dataset.ins);
        playSfx('pop');
        addStars(1, 'Great detail added! ⭐');
      });
    });

    stage.querySelectorAll('[data-ask]').forEach((btn) => {
      btn.addEventListener('click', () => {
        playSfx('click');
        showToast(`💡 Ask yourself: ${btn.dataset.ask}`);
        speak(btn.dataset.ask.split('？')[0].replace(/[\u4e00-\u9fa5]/g, ''));
      });
    });

    stage.querySelector('#btn-s3-back').addEventListener('click', () => goStep(2, true));
    const nextPg = stage.querySelector('#btn-next-write-pg');
    if (nextPg) {
      nextPg.addEventListener('click', () => {
        playSfx('page');
        activePage += 1;
        render(true);
      });
    }
    stage.querySelector('#btn-s3-next').addEventListener('click', () => {
      goStep(4, true);
    });
  };

  // --- Step 4: Detective Edit & Checklist ---
  const renderStep4Edit = (stage) => {
    const report = analyzeEditing(draft.pages);
    stage.innerHTML = `
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:8px;">
          <h3>🔎 Capital Letters & Full Stops Check</h3>
          <button class="btn btn-sky btn-sm" id="btn-auto-polish">✨ Auto-Fix Capitals & Full Stops</button>
        </div>

        <div class="edit-report">
          ${report.map((r) => `
            <div class="edit-item ${r.ok ? 'ok' : 'hint'}">
              <div>
                <strong>${r.ok ? '✅' : '💡'} ${r.msg}</strong>
                <span class="zh-sub">${r.zh}</span>
              </div>
              ${!r.ok ? `<button class="btn btn-soft btn-sm" data-goto-pg="${r.page}">Edit Page ${r.page + 1}</button>` : ''}
            </div>
          `).join('')}
        </div>

        <h3 style="margin-top:18px;">📋 Little Author Self-Checklist</h3>
        <table class="checklist-table">
          <tbody>
            ${NARRATIVE_CHECKLIST.map((item) => {
              const cur = draft.checklist[item.id] || '';
              return `
                <tr class="checklist-row">
                  <td>
                    <span class="mini-chip" style="background:#FFF3D6;margin-right:6px;">${item.grade}</span>
                    ${item.text}
                    <span class="zh-sub">${item.zh}</span>
                  </td>
                  <td style="text-align:right;white-space:nowrap;">
                    <div class="tri-group">
                      <button class="tri-btn ${cur === 'notyet' ? 'sel-notyet' : ''}" data-chk="${item.id}" data-val="notyet">Not Yet</button>
                      <button class="tri-btn ${cur === 'starting' ? 'sel-starting' : ''}" data-chk="${item.id}" data-val="starting">Starting To</button>
                      <button class="tri-btn ${cur === 'yes' ? 'sel-yes' : ''}" data-chk="${item.id}" data-val="yes">YES! 🌟</button>
                    </div>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>

        <div style="display:flex;justify-content:space-between;margin-top:18px;flex-wrap:wrap;gap:10px;">
          <button class="btn btn-soft" id="btn-s4-back">⬅️ Walk Back & Add More</button>
          <button class="btn btn-primary" id="btn-s4-next">🗝️ Unlock Gate & Reach Treehouse! 🏰➡️</button>
        </div>
      </div>
    `;

    stage.querySelector('#btn-auto-polish').addEventListener('click', () => {
      draft.pages.forEach((p) => {
        if (p.text && p.text.trim()) p.text = autoPolishText(p.text);
      });
      saveDraft(draft);
      playSfx('star');
      showToast('Polished capitals and full stops on every page! ✨');
      renderStep4Edit(stage);
    });

    stage.querySelectorAll('[data-goto-pg]').forEach((b) => {
      b.addEventListener('click', () => {
        activePage = Number(b.dataset.gotoPg);
        goStep(3, false);
      });
    });

    stage.querySelectorAll('[data-chk]').forEach((b) => {
      b.addEventListener('click', () => {
        playSfx('pop');
        draft.checklist[b.dataset.chk] = b.dataset.val;
        saveDraft(draft);
        renderStep4Edit(stage);
      });
    });

    stage.querySelector('#btn-s4-back').addEventListener('click', () => goStep(3, true));
    stage.querySelector('#btn-s4-next').addEventListener('click', () => goStep(5, true));
  };

  // --- Step 5: Publish Book! ---
  const renderStep5Publish = (stage) => {
    const b = getCompanion(companionId);
    stage.innerHTML = `
      <div class="card" style="text-align:center;padding:34px 24px;">
        <div style="font-size:4rem;">${b.emoji} 🎉 📖 🌟</div>
        <h2 style="font-size:1.8rem;margin:8px 0;">You Are an Author, ${draft.author || 'Little Author'}!</h2>
        <p style="font-size:1.05rem;color:#5A6282;max-width:560px;margin:0 auto 18px;">
          Your Seed Story <strong>"${draft.title || 'My Small Moment'}"</strong> (with all your drawings & giant POP-OUT words!) is ready to publish to My Bookshelf!
          <span class="zh-sub">你的绘本和手绘放大词都已经准备好啦！点击发布即可放进“我的书架”翻页朗读与打印留念！</span>
        </p>

        <div style="display:flex;justify-content:center;gap:12px;flex-wrap:wrap;">
          <button class="btn btn-soft" id="btn-s5-back">⬅️ Keep Editing</button>
          <button class="btn btn-coral" id="btn-do-publish">🚀 Publish & Open My Flipbook!</button>
        </div>
      </div>
    `;

    stage.querySelector('#btn-s5-back').addEventListener('click', () => goStep(4, false));
    stage.querySelector('#btn-do-publish').addEventListener('click', () => {
      const book = {
        id: 'book-' + Date.now(),
        type: 'narrative',
        companionId,
        title: (draft.title || 'My Small Moment').trim(),
        author: (draft.author || 'Little Author').trim(),
        createdAt: new Date().toISOString().slice(0, 10),
        topicLabel: draft.topicLabel || 'Small Moment Seed Story 🍉',
        pages: draft.pages.map((p) => ({
          heading: p.heading,
          text: (p.text || '').trim() || '(Illustrated page)',
          drawing: p.drawing || null,
          popouts: [...(p.popouts || [])]
        })),
        postits: []
      };
      publishBook(book);
    });
  };

  render(false);
}

// ============================================================================
// UNIT 2: 📘 TEACHING BOOK ADVENTURE (Nonfiction Informational Writing)
// ============================================================================
export function renderTeachingStudio(container, {
  draft, saveDraft, publishBook, addStars, showToast, openHelper, companionId, setCompanion
}) {
  let step = draft.step || 1;
  let prevStep = step;
  let activePage = 0;
  let padHandle = null;

  const goStep = (targetStep, speakAfter = true) => {
    prevStep = step;
    step = targetStep;
    render(speakAfter);
  };

  const ensurePages = () => {
    if (!draft.pages || draft.pages.length < 3) {
      draft.pages = [
        { heading: 'Page 1: Where', fact: '', twin: '', text: '', drawing: null, popouts: [] },
        { heading: 'Page 2: What You Need', fact: '', twin: '', text: '', drawing: null, popouts: [] },
        { heading: 'Page 3: Fun Facts', fact: '', twin: '', text: '', drawing: null, popouts: [] }
      ];
    }
    draft.pages.forEach((p) => { if (!Array.isArray(p.popouts)) p.popouts = []; });
    if (!draft.checklist) draft.checklist = {};
  };
  ensurePages();

  const cleanupPad = () => {
    if (padHandle) {
      padHandle.destroy();
      padHandle = null;
    }
  };

  const getTeachDialog = (curStep, curPage) => {
    const b = getCompanion(companionId);
    const title = draft.title || 'our Teaching Book';
    if (curStep === 1) {
      return {
        speechEn: `Oh! A Misty Topic Hedge is hiding the forest trail! Pick a topic you're an expert on from the Idea Cloud to clear the mist and walk forward!`,
        speechZh: `哇！前面有一片“迷雾主题树丛”挡路！从主题云朵里选一个你最拿手的主题，吹散迷雾继续前进吧！`
      };
    }
    if (curStep === 2) {
      return {
        speechEn: `Look, Finger Stepping Stones across the stream! Name each chapter of "${title}" on your fingers to light up the stones and hop across!`,
        speechZh: `看，小溪上是“五指跳跳石”！伸出手指规划好《${title}》的每一页章节，点亮石头跳过去！`
      };
    }
    if (curStep === 3) {
      return {
        speechEn: `The Picture Drawbridge is up! Draw a super clear Teaching Picture for "${draft.pages[curPage].heading}" with Labels, Arrows, Zoom-In, or Emojis to lower the bridge!`,
        speechZh: `前方的“科普画板桥”拉起来了！画出第 ${curPage + 1} 页的科普插图（加上标签、箭头、放大镜或 Emoji），就能放下小桥过河！`
      };
    }
    if (curStep === 4) {
      return {
        speechEn: `We reached the Twin-Sentence Wisdom Tree! Write a Fact + Twin Sentence (by typing, speaking, or photo!) to swing open the giant tree door!`,
        speechZh: `到达“双子句智慧树门”啦！写出知识点 + 双子句（支持键盘、语音或拍照识字），大树门就会哗啦打开！`
      };
    }
    return {
      speechEn: `HOORAY! ${b.name} and YOU crossed the whole forest to the Expert Library Treehouse! Check your book and hit Publish to finish "${title}"!`,
      speechZh: `耶！你和${b.zhName}成功穿过森林到达终点“小专家森林图书馆”啦！完成最后自检并点击发布《${title}》！`
    };
  };

  const render = (speakOnEnter = false) => {
    cleanupPad();
    draft.step = step;
    saveDraft(draft);

    container.innerHTML = `
      <div class="studio-top">
        <div>
          <h1>📘 Teaching Book Forest Adventure</h1>
          <p class="zh-block">森林科普闯关 · 带领小动物逐个闯过森林障碍，走出森林就完成整本英文科普书！</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-soft btn-sm" id="btn-new-teach-draft">✨ New Adventure</button>
          <button class="btn btn-sky btn-sm" id="btn-teach-helper">🔍 Word Helper</button>
        </div>
      </div>

      <div id="teaching-companion-host"></div>
      <div id="teaching-stage"></div>
    `;

    const dialog = getTeachDialog(step, activePage);
    mountForestAdventure(container.querySelector('#teaching-companion-host'), {
      mode: 'teaching',
      step,
      prevStep,
      companionId,
      onChangeCompanion: (newId) => {
        setCompanion(newId);
        companionId = newId;
        prevStep = step;
        render(true);
      },
      onSelectStep: (target) => goStep(target, true),
      speechEn: dialog.speechEn,
      speechZh: dialog.speechZh,
      autoSpeak: speakOnEnter
    });
    prevStep = step;

    container.querySelector('#btn-teach-helper').addEventListener('click', openHelper);
    container.querySelector('#btn-new-teach-draft').addEventListener('click', () => {
      if (window.confirm('Start a brand new Teaching Book?')) {
        draft.topicId = '';
        draft.title = '';
        draft.step = 1;
        draft.pages = [
          { heading: 'Page 1: Where', fact: '', twin: '', text: '', drawing: null, popouts: [] },
          { heading: 'Page 2: What You Need', fact: '', twin: '', text: '', drawing: null, popouts: [] },
          { heading: 'Page 3: Fun Facts', fact: '', twin: '', text: '', drawing: null, popouts: [] }
        ];
        draft.checklist = {};
        activePage = 0;
        saveDraft(draft);
        goStep(1, true);
      }
    });

    const stage = container.querySelector('#teaching-stage');
    if (step === 1) renderStep1Cloud(stage);
    else if (step === 2) renderStep2Fingers(stage);
    else if (step === 3) renderStep3Pictures(stage);
    else if (step === 4) renderStep4Twins(stage);
    else renderStep5Publish(stage);
  };

  // --- Step 1: Pick Buddy + Topics Cloud ---
  const renderStep1Cloud = (stage) => {
    stage.innerHTML = `
      <div class="card">
        <div style="margin-bottom:16px;">
          <h3 style="margin-bottom:8px;">🐾 Choose Your Curious Reader Buddy <span class="zh-inline">选一位陪你写科普书的动物伙伴</span></h3>
          <div class="buddy-picker-grid">
            ${COMPANIONS.map((c) => `
              <button type="button" class="buddy-card ${c.id === companionId ? 'active' : ''}" data-choose-tbuddy="${c.id}" style="background:${c.bg};border-color:${c.id === companionId ? c.color : c.border};">
                <span style="font-size:1.9rem;">${c.emoji}</span>
                <div>
                  <strong>${c.name}</strong>
                  <span class="zh-sub">${c.zhName} · ${c.zhTagline}</span>
                </div>
              </button>
            `).join('')}
          </div>
        </div>

        <h2>☁️ Topics I Can Teach! <span class="zh-inline">选一个参考主题，或直接点「自选主题」自己写！</span></h2>
        <div class="cloud-grid">
          <button class="cloud-chip ${!draft.topicId || draft.topicId === 'custom' ? 'active' : ''}" data-tid="custom">
            ✨ Other / My Own Topic <span class="zh-inline">自选主题</span>
          </button>
          ${TEACHING_TOPICS.map((t) => `
            <button class="cloud-chip ${draft.topicId === t.id ? 'active' : ''}" data-tid="${t.id}">
              ${t.emoji} ${t.topic}
            </button>
          `).join('')}
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:16px;">
          <div>
            <label style="font-weight:800;display:block;margin-bottom:6px;">📘 Teaching Book Title:<span class="zh-inline">科普书书名（支持语音）</span></label>
            <input type="text" id="inp-teach-title" class="text-input" value="${(draft.title || '').replace(/"/g, '&quot;')}" placeholder="Type or speak ANY topic (e.g., All About Butterflies)..." />
          </div>
          <div>
            <label style="font-weight:800;display:block;margin-bottom:6px;">👩‍🏫 Expert Author Name:<span class="zh-inline">小专家名字（支持语音）</span></label>
            <input type="text" id="inp-teach-author" class="text-input" value="${(draft.author || 'Little Expert').replace(/"/g, '&quot;')}" placeholder="Your English name" />
          </div>
        </div>

        <div style="display:flex;justify-content:flex-end;margin-top:18px;">
          <button class="btn btn-primary" id="btn-t1-next">☀️ Clear Mist & Walk On! ➡️</button>
        </div>
      </div>
    `;

    stage.querySelectorAll('[data-choose-tbuddy]').forEach((b) => {
      b.addEventListener('click', () => {
        playSfx('pop');
        setCompanion(b.dataset.chooseTbuddy);
        companionId = b.dataset.chooseTbuddy;
        render(true);
      });
    });

    stage.querySelectorAll('[data-tid]').forEach((b) => {
      b.addEventListener('click', () => {
        playSfx('pop');
        const tid = b.dataset.tid;
        if (tid === 'custom') {
          draft.topicId = 'custom';
          draft.pages = [
            { heading: 'Page 1', fact: draft.pages[0]?.fact || '', twin: draft.pages[0]?.twin || '', text: draft.pages[0]?.text || '', drawing: draft.pages[0]?.drawing || null, popouts: draft.pages[0]?.popouts || [] },
            { heading: 'Page 2', fact: draft.pages[1]?.fact || '', twin: draft.pages[1]?.twin || '', text: draft.pages[1]?.text || '', drawing: draft.pages[1]?.drawing || null, popouts: draft.pages[1]?.popouts || [] },
            { heading: 'Page 3', fact: draft.pages[2]?.fact || '', twin: draft.pages[2]?.twin || '', text: draft.pages[2]?.text || '', drawing: draft.pages[2]?.drawing || null, popouts: draft.pages[2]?.popouts || [] }
          ];
          saveDraft(draft);
          renderStep1Cloud(stage);
          const tInp = stage.querySelector('#inp-teach-title');
          if (tInp) tInp.focus();
          return;
        }
        const t = TEACHING_TOPICS.find((x) => x.id === tid);
        if (!t) return;
        draft.topicId = t.id;
        draft.title = `All About ${t.topic}`;
        draft.pages = t.chapters.map((ch, i) => ({
          heading: `Page ${i + 1}: ${ch}`,
          fact: draft.pages[i]?.fact || '',
          twin: draft.pages[i]?.twin || '',
          text: draft.pages[i]?.text || '',
          drawing: draft.pages[i]?.drawing || null,
          popouts: draft.pages[i]?.popouts || []
        }));
        saveDraft(draft);
        speak(`All About ${t.topic}`);
        renderStep1Cloud(stage);
      });
    });

    stage.querySelector('#inp-teach-title').addEventListener('input', (e) => {
      draft.title = e.target.value;
      // If user edits title manually away from a preset, treat as custom topic so no unrelated hints show!
      const matched = TEACHING_TOPICS.find((t) => `All About ${t.topic}`.toLowerCase() === draft.title.trim().toLowerCase());
      if (!matched && draft.topicId && draft.topicId !== 'custom') {
        draft.topicId = 'custom';
        draft.pages.forEach((p, idx) => {
          if (/^Page \d+:/.test(p.heading)) p.heading = `Page ${idx + 1}`;
        });
      }
      saveDraft(draft);
    });
    stage.querySelector('#inp-teach-author').addEventListener('input', (e) => {
      draft.author = e.target.value;
      saveDraft(draft);
    });
    enhanceAllTextInputs(stage, { showToast });

    stage.querySelector('#btn-t1-next').addEventListener('click', () => {
      if (!draft.title || !draft.title.trim()) {
        showToast('Pick a topic from the cloud or type your own title! ☁️');
        return;
      }
      goStep(2, true);
    });
  };

  // --- Step 2: Plan on Your Fingers ---
  const renderStep2Fingers = (stage) => {
    const fingerIcons = ['☝️ Finger 1', '✌️ Finger 2', '🤟 Finger 3', '🖖 Finger 4'];
    stage.innerHTML = `
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
          <h2>✋ Say It on Your Fingers! (3 or More Pages)</h2>
          ${draft.pages.length < 4 ? `<button class="btn btn-soft btn-sm" id="btn-add-finger">➕ Add 4th Finger Page</button>` : ''}
        </div>

        <div class="finger-grid">
          ${draft.pages.map((p, i) => `
            <div class="finger-card">
              <span class="finger-badge">${fingerIcons[i] || `Page ${i + 1}`}</span>
              <input type="text" class="text-input finger-heading" data-fidx="${i}" value="${(p.heading || '').replace(/"/g, '&quot;')}" placeholder="What will you teach on this page?" />
              <button class="btn btn-soft btn-sm" data-say-finger="${i}">🔊 Say Out Loud</button>
            </div>
          `).join('')}
        </div>

        <div style="display:flex;justify-content:space-between;margin-top:18px;flex-wrap:wrap;gap:10px;">
          <button class="btn btn-soft" id="btn-t2-back">⬅️ Walk Back</button>
          <button class="btn btn-primary" id="btn-t2-next">✋ Hop Stepping Stones & Walk On! ➡️</button>
        </div>
      </div>
    `;

    const addBtn = stage.querySelector('#btn-add-finger');
    if (addBtn) {
      addBtn.addEventListener('click', () => {
        playSfx('pop');
        draft.pages.push({ heading: 'Page 4: Extra Expert Fact', fact: '', twin: '', text: '', drawing: null, popouts: [] });
        saveDraft(draft);
        renderStep2Fingers(stage);
      });
    }

    stage.querySelectorAll('.finger-heading').forEach((inp) => {
      inp.addEventListener('input', () => {
        draft.pages[Number(inp.dataset.fidx)].heading = inp.value;
        saveDraft(draft);
      });
    });
    enhanceAllTextInputs(stage, { showToast });

    stage.querySelectorAll('[data-say-finger]').forEach((b) => {
      b.addEventListener('click', () => {
        const i = Number(b.dataset.sayFinger);
        speak(`On page ${i + 1}, I will teach you about ${draft.pages[i].heading}`);
      });
    });

    stage.querySelector('#btn-t2-back').addEventListener('click', () => goStep(1, true));
    stage.querySelector('#btn-t2-next').addEventListener('click', () => {
      activePage = 0;
      goStep(3, true);
    });
  };

  // --- Step 3: Good Teaching Pictures (Per-Page Visual Strip + Annotate/Zoom) ---
  const renderStep3Pictures = (stage) => {
    const page = draft.pages[activePage];
    const doneCount = draft.pages.filter((p) => !!p.drawing).length;

    stage.innerHTML = `
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
          <div>
            <h3>🎨 Every Page Gets Its Own Teaching Picture! (${doneCount} / ${draft.pages.length} Ready)</h3>
            <p class="zh-block">点击下方每一页的卡片，分别给每一页画图或上传照片，再用 🏷️标签 / ➡️箭头 / 🔍2倍放大镜 做标注！</p>
          </div>
          <span class="mini-chip" style="background:#ECFFF7;border:2px solid #9EE9CA;color:#167956;">
            Now Editing: Page ${activePage + 1} of ${draft.pages.length}
          </span>
        </div>

        <div class="page-pic-strip" id="teach-pic-strip">
          ${draft.pages.map((p, idx) => `
            <button type="button" class="page-pic-card ${idx === activePage ? 'active' : ''}" data-pg="${idx}">
              <div class="page-pic-preview" data-thumb="${idx}">
                ${p.drawing
                  ? `<img src="${p.drawing}" alt="${p.heading}" />`
                  : `<span>🎨 Tap to add Page ${idx + 1} picture</span>`
                }
              </div>
              <div class="page-pic-title">${p.drawing ? '✅ ' : '⬜ '}${p.heading}</div>
            </button>
          `).join('')}
        </div>

        <div id="teach-pad-host"></div>

        <div style="display:flex;justify-content:space-between;margin-top:16px;flex-wrap:wrap;gap:10px;">
          <button class="btn btn-soft" id="btn-t3-back">⬅️ Back to Fingers</button>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            ${activePage < draft.pages.length - 1 ? `<button class="btn btn-sun" id="btn-t3-nextpg">Next Page Picture (${activePage + 2}/${draft.pages.length}) 🎨➡️</button>` : ''}
            <button class="btn btn-primary" id="btn-t3-next">🎨 Lower Bridge & Walk On! ➡️</button>
          </div>
        </div>
      </div>
    `;

    stage.querySelectorAll('[data-pg]').forEach((b) => {
      b.addEventListener('click', () => {
        playSfx('page');
        activePage = Number(b.dataset.pg);
        render(false);
      });
    });

    padHandle = mountSketchPad(stage.querySelector('#teach-pad-host'), {
      initialDataUrl: page.drawing,
      isTeaching: true,
      showToast,
      onSave: (dataUrl) => {
        draft.pages[activePage].drawing = dataUrl;
        saveDraft(draft);
        const thumbBox = stage.querySelector(`[data-thumb="${activePage}"]`);
        if (thumbBox) thumbBox.innerHTML = `<img src="${dataUrl}" alt="Page ${activePage + 1}" />`;
      }
    });

    stage.querySelector('#btn-t3-back').addEventListener('click', () => goStep(2, true));
    const nextPg = stage.querySelector('#btn-t3-nextpg');
    if (nextPg) {
      nextPg.addEventListener('click', () => {
        playSfx('page');
        activePage += 1;
        render(true);
      });
    }
    stage.querySelector('#btn-t3-next').addEventListener('click', () => {
      activePage = 0;
      goStep(4, true);
    });
  };

  // --- Step 4: Twin Sentences + Voice + Photo OCR + Freehand Pop-Out Words ---
  const renderStep4Twins = (stage) => {
    const page = draft.pages[activePage];
    if (!Array.isArray(page.popouts)) page.popouts = [];
    const topicObj = draft.topicId && draft.topicId !== 'custom'
      ? TEACHING_TOPICS.find((t) => t.id === draft.topicId)
      : null;
    const factPlaceholder = topicObj
      ? `e.g., ${topicObj.twinStarter.fact}`
      : `Teach one clear fact about ${draft.title || 'your topic'}...`;
    const twinPlaceholder = topicObj
      ? `e.g., ${topicObj.twinStarter.twin}`
      : `Add a Twin Sentence (give an example or explain WHY / HOW)...`;
    const curQ = READER_QUESTIONS[activePage % READER_QUESTIONS.length];
    const buddy = getCompanion(companionId);

    stage.innerHTML = `
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
          <div class="page-tabs" style="margin-bottom:0;">
            ${draft.pages.map((p, idx) => `
              <button class="page-tab ${idx === activePage ? 'active' : ''}" data-pg="${idx}">
                ${(p.fact || p.twin) ? '✍️ ' : ''}${p.heading}
              </button>
            `).join('')}
          </div>
          <button class="btn btn-sky btn-sm" id="btn-read-teach-page">🔊 Read Page Aloud</button>
        </div>

        <div class="writing-grid">
          <div class="twin-box">
            ${page.drawing ? `
              <div class="zoomable-img-box" id="btn-zoom-teach-pic" title="Click to enlarge picture!">
                <img src="${page.drawing}" alt="Teaching picture" style="width:100%;max-height:190px;object-fit:contain;display:block;" />
                <span class="zoomable-img-badge">🔍 Tap to Zoom</span>
              </div>
              <div style="display:flex;justify-content:flex-end;">
                <button type="button" class="btn btn-soft btn-sm" id="btn-edit-page-pic">🎨 Edit Page ${activePage + 1} Picture / Labels / Arrows</button>
              </div>
            ` : `
              <div style="background:#ECFFF7;border:2px dashed #9EE9CA;border-radius:14px;padding:10px 14px;display:flex;justify-content:space-between;align-items:center;gap:10px;">
                <span style="font-size:0.88rem;font-weight:700;color:#167956;">🖼️ Page ${activePage + 1} doesn’t have a Teaching Picture yet!</span>
                <button type="button" class="btn btn-primary btn-sm" id="btn-edit-page-pic">🎨 Add Picture for Page ${activePage + 1}</button>
              </div>
            `}

            <div class="twin-card">
              <strong style="color:#165DA8;">1️⃣ Sentence 1 — Teach a Fact! <span class="zh-inline">第一句：教一个知识点</span></strong>
              <div id="fact-input-bar" style="margin-top:6px;"></div>
              <textarea id="teach-fact" placeholder="${factPlaceholder.replace(/"/g, '&quot;')}">${page.fact || ''}</textarea>
            </div>

            <div class="reader-buddy">
              <div class="reader-avatar">${buddy.emoji}</div>
              <div>
                <strong>${buddy.name} asks (${curQ.key}?):</strong>
                <div style="font-weight:700;color:#8A5800;margin-top:2px;">"${curQ.q}"</div>
                <span class="zh-sub">${curQ.zh}</span>
              </div>
            </div>

            <div class="twin-card twin-second">
              <strong style="color:#B82A62;">2️⃣ Twin Sentence — Give an Example or Explain! <span class="zh-inline">双子句：举例子或回答提问！</span></strong>
              <div id="twin-input-bar" style="margin-top:6px;"></div>
              <textarea id="teach-twin" placeholder="${twinPlaceholder.replace(/"/g, '&quot;')}">${page.twin || ''}</textarea>
            </div>

            <div class="popout-tray">
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
                <strong>💥 Hand-Drawn POP-OUT Word <span class="zh-inline">手绘重点放大词（成书时放大展示！）</span></strong>
                <button type="button" class="btn btn-coral btn-sm" id="btn-teach-popout">🎨 Draw POP-OUT Word!</button>
              </div>
              <div class="popout-thumbs">
                ${page.popouts.length
                  ? page.popouts.map((src, i) => `
                      <div class="popout-thumb-card">
                        <img src="${src}" alt="Hand-drawn pop-out word" />
                        <button type="button" class="popout-del-btn" data-del-tpop="${i}" title="Remove">✕</button>
                      </div>
                    `).join('')
                  : `<span style="font-size:0.84rem;color:#8A92AC;">Draw an important topic word BIG and colorful to make it POP OUT in your book!</span>`
                }
              </div>
            </div>
          </div>

          <div class="booster-panel">
            ${topicObj ? `
              <div class="booster-group">
                <h4>🌟 Twin Sentence Example (${topicObj.topic})</h4>
                <div style="background:#FFF8E7;border:2px dashed #EBD29B;border-radius:14px;padding:10px 12px;font-size:0.88rem;line-height:1.5;">
                  <strong>Fact:</strong> ${topicObj.twinStarter.fact}<br/>
                  <span style="color:#8A5800;">❓ Reader asks: ${topicObj.twinStarter.question}</span><br/>
                  <strong style="color:#167956;">👯 Twin:</strong> ${topicObj.twinStarter.twin}
                </div>
              </div>
            ` : `
              <div class="booster-group">
                <h4>💡 How Twin Sentences Work <span class="zh-inline">双子句怎么写？</span></h4>
                <div style="background:#FFF8E7;border:2px dashed #EBD29B;border-radius:14px;padding:10px 12px;font-size:0.88rem;line-height:1.5;">
                  <strong>Sentence 1 (Fact):</strong> Teach one big idea.<br/>
                  <strong>Sentence 2 (Twin):</strong> Give an example (<em>For example...</em>) or explain <em>Why / How</em>!
                </div>
              </div>
            `}

            <div class="booster-group">
              <h4>❓ Tap Any Reader Question <span class="zh-inline">点击听小读者提问</span></h4>
              <div class="prompt-chips">
                ${READER_QUESTIONS.map((rq) => `<button class="insert-chip" data-rq="${rq.q}">${rq.emoji} ${rq.key}?</button>`).join('')}
              </div>
            </div>

            <div class="booster-group">
              <h4>💬 Twin Sentence Starters <span class="zh-inline">双子句开头词一键插入</span></h4>
              <div class="prompt-chips">
                ${[
                  'For example, ',
                  'They can ',
                  'This helps because ',
                  'You will need ',
                  'It protects ',
                  'It looks like ',
                  'Did you know that '
                ].map((st) => `<button class="insert-chip move" data-ins-twin="${st}">${st}</button>`).join('')}
              </div>
            </div>
          </div>
        </div>

        <div style="display:flex;justify-content:space-between;margin-top:18px;flex-wrap:wrap;gap:10px;">
          <button class="btn btn-soft" id="btn-t4-back">⬅️ Back to Pictures</button>
          <div style="display:flex;gap:10px;">
            ${activePage < draft.pages.length - 1 ? `<button class="btn btn-sun" id="btn-t4-nextpg">Next Page ➡️</button>` : ''}
            <button class="btn btn-primary" id="btn-t4-next">🌳 Open Tree Door & Reach Library! 🏰➡️</button>
          </div>
        </div>
      </div>
    `;

    const factEl = stage.querySelector('#teach-fact');
    const twinEl = stage.querySelector('#teach-twin');
    activeTextareaEl = factEl;

    const syncCombined = () => {
      const f = factEl.value.trim();
      const tw = twinEl.value.trim();
      draft.pages[activePage].fact = factEl.value;
      draft.pages[activePage].twin = twinEl.value;
      draft.pages[activePage].text = [f, tw].filter(Boolean).join(' ');
      saveDraft(draft);
    };

    factEl.addEventListener('focus', () => { activeTextareaEl = factEl; });
    twinEl.addEventListener('focus', () => { activeTextareaEl = twinEl; });
    factEl.addEventListener('input', syncCombined);
    twinEl.addEventListener('input', syncCombined);

    mountInputBar(stage.querySelector('#fact-input-bar'), {
      textarea: factEl,
      showToast,
      onTextAdded: () => addStars(1, 'Fact added! ⭐')
    });
    mountInputBar(stage.querySelector('#twin-input-bar'), {
      textarea: twinEl,
      showToast,
      onTextAdded: () => addStars(1, 'Twin sentence added! 👯⭐')
    });

    stage.querySelector('#btn-teach-popout').addEventListener('click', () => {
      openPopOutWordDrawer({
        onSaveArt: (pngUrl) => {
          draft.pages[activePage].popouts.push(pngUrl);
          saveDraft(draft);
          addStars(2, 'Hand-drawn POP-OUT Word added! 💥⭐');
          renderStep4Twins(stage);
        }
      });
    });

    stage.querySelectorAll('[data-del-tpop]').forEach((b) => {
      b.addEventListener('click', () => {
        draft.pages[activePage].popouts.splice(Number(b.dataset.delTpop), 1);
        saveDraft(draft);
        renderStep4Twins(stage);
      });
    });

    stage.querySelector('#btn-edit-page-pic').addEventListener('click', () => {
      syncCombined();
      goStep(3, false);
    });

    const zoomPic = stage.querySelector('#btn-zoom-teach-pic');
    if (zoomPic && page.drawing) {
      zoomPic.addEventListener('click', () => {
        const modal = document.getElementById('zoom-modal');
        const content = document.getElementById('zoom-modal-content');
        content.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <h3>🔍 ${page.heading}</h3>
            <button class="icon-close-btn" id="btn-close-zoompic">✕</button>
          </div>
          <img src="${page.drawing}" alt="Enlarged teaching picture" style="width:100%;border-radius:14px;border:2px solid #CDEEDD;" />
        `;
        content.querySelector('#btn-close-zoompic').addEventListener('click', () => modal.classList.add('hidden'));
        modal.classList.remove('hidden');
      });
    }

    stage.querySelectorAll('.page-tab').forEach((b) => {
      b.addEventListener('click', () => {
        playSfx('page');
        activePage = Number(b.dataset.pg);
        render(false);
      });
    });

    stage.querySelector('#btn-read-teach-page').addEventListener('click', () => {
      syncCombined();
      const txt = draft.pages[activePage].text;
      if (!txt) {
        showToast('Write or speak a fact and twin sentence first! 👯');
        return;
      }
      speak(txt, { rate: 0.9 });
    });

    stage.querySelectorAll('[data-rq]').forEach((b) => {
      b.addEventListener('click', () => {
        playSfx('click');
        showToast(`${buddy.emoji} ${buddy.name} asks: ${b.dataset.rq}`);
        speak(b.dataset.rq);
      });
    });

    stage.querySelectorAll('[data-ins-twin]').forEach((b) => {
      b.addEventListener('click', () => {
        activeTextareaEl = twinEl;
        insertIntoActiveWriting(b.dataset.insTwin);
        playSfx('pop');
        addStars(1, 'Twin sentence power! 👯⭐');
      });
    });

    stage.querySelector('#btn-t4-back').addEventListener('click', () => goStep(3, true));
    const nextPg = stage.querySelector('#btn-t4-nextpg');
    if (nextPg) {
      nextPg.addEventListener('click', () => {
        playSfx('page');
        activePage += 1;
        render(true);
      });
    }
    stage.querySelector('#btn-t4-next').addEventListener('click', () => {
      syncCombined();
      goStep(5, true);
    });
  };

  // --- Step 5: Check & Publish ---
  const renderStep5Publish = (stage) => {
    draft.pages.forEach((p) => {
      p.text = [p.fact?.trim(), p.twin?.trim()].filter(Boolean).join(' ') || p.text || '';
    });
    const report = analyzeEditing(draft.pages);

    stage.innerHTML = `
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:8px;">
          <h3>🔎 Capital Letters & Full Stops Check</h3>
          <button class="btn btn-sky btn-sm" id="btn-teach-polish">✨ Auto-Fix Capitals & Full Stops</button>
        </div>

        <div class="edit-report">
          ${report.map((r) => `
            <div class="edit-item ${r.ok ? 'ok' : 'hint'}">
              <div>
                <strong>${r.ok ? '✅' : '💡'} ${r.msg}</strong>
                <span class="zh-sub">${r.zh}</span>
              </div>
              ${!r.ok ? `<button class="btn btn-soft btn-sm" data-goto-tpg="${r.page}">Edit Page ${r.page + 1}</button>` : ''}
            </div>
          `).join('')}
        </div>

        <h3 style="margin-top:16px;">📋 Teaching Book Expert Checklist</h3>
        <table class="checklist-table">
          <tbody>
            ${TEACHING_CHECKLIST.map((item) => {
              const cur = draft.checklist[item.id] || '';
              return `
                <tr class="checklist-row">
                  <td>
                    <span class="mini-chip" style="background:#E6FBF2;margin-right:6px;">${item.group}</span>
                    ${item.text}
                    <span class="zh-sub">${item.zh}</span>
                  </td>
                  <td style="text-align:right;white-space:nowrap;">
                    <div class="tri-group">
                      <button class="tri-btn ${cur === 'notyet' ? 'sel-notyet' : ''}" data-tchk="${item.id}" data-val="notyet">Not Yet</button>
                      <button class="tri-btn ${cur === 'starting' ? 'sel-starting' : ''}" data-tchk="${item.id}" data-val="starting">Starting To</button>
                      <button class="tri-btn ${cur === 'yes' ? 'sel-yes' : ''}" data-tchk="${item.id}" data-val="yes">YES! 🌟</button>
                    </div>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>

        <div style="display:flex;justify-content:space-between;margin-top:20px;flex-wrap:wrap;gap:10px;">
          <button class="btn btn-soft" id="btn-t5-back">⬅️ Back to Twin Sentences</button>
          <button class="btn btn-primary" id="btn-teach-publish">🚀 Publish My Teaching Book!</button>
        </div>
      </div>
    `;

    stage.querySelector('#btn-teach-polish').addEventListener('click', () => {
      draft.pages.forEach((p) => {
        if (p.fact && p.fact.trim()) p.fact = autoPolishText(p.fact);
        if (p.twin && p.twin.trim()) p.twin = autoPolishText(p.twin);
        p.text = [p.fact?.trim(), p.twin?.trim()].filter(Boolean).join(' ');
      });
      saveDraft(draft);
      playSfx('star');
      showToast('Polished capitals and full stops! ✨');
      renderStep5Publish(stage);
    });

    stage.querySelectorAll('[data-goto-tpg]').forEach((b) => {
      b.addEventListener('click', () => {
        activePage = Number(b.dataset.gotoTpg);
        goStep(4, false);
      });
    });

    stage.querySelectorAll('[data-tchk]').forEach((b) => {
      b.addEventListener('click', () => {
        playSfx('pop');
        draft.checklist[b.dataset.tchk] = b.dataset.val;
        saveDraft(draft);
        renderStep5Publish(stage);
      });
    });

    stage.querySelector('#btn-t5-back').addEventListener('click', () => goStep(4, true));
    stage.querySelector('#btn-teach-publish').addEventListener('click', () => {
      const book = {
        id: 'book-' + Date.now(),
        type: 'teaching',
        companionId,
        title: (draft.title || 'My Teaching Book').trim(),
        author: (draft.author || 'Little Expert').trim(),
        createdAt: new Date().toISOString().slice(0, 10),
        topicLabel: 'Nonfiction Teaching Book 📘',
        pages: draft.pages.map((p) => ({
          heading: p.heading,
          fact: p.fact || '',
          twin: p.twin || '',
          text: [p.fact?.trim(), p.twin?.trim()].filter(Boolean).join(' ') || '(Illustrated teaching page)',
          drawing: p.drawing || null,
          popouts: [...(p.popouts || [])]
        })),
        postits: []
      };
      publishBook(book);
    });
  };

  render(false);
}
