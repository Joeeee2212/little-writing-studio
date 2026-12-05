// ============================================================================
// Sketch Canvas (Rich Categorized Emoji + System Emoji Picker + Photo Upload +
// True 2x Optical Zoom-In Magnifier + Teaching Arrows/Labels + Big Canvas Mode)
// + Freehand Pop-Out Word Drawing Modal!
// ============================================================================
import { playSfx } from './audio.js';
import { attachMicToInput } from './input_tools.js';

const COLORS = ['#2D3250', '#FF5964', '#FF9F1C', '#38C695', '#3B9EFF', '#9B72FF', '#A0522D', '#FF70A6'];

const EMOJI_CATEGORIES = [
  { id: 'animals', label: '🦕 Animals', zh: '动物', items: ['🦕', '🦖', '🐰', '🐱', '🐶', '🐼', '🦊', '🐻', '🦄', '🦋', '🐬', '🦈', '🐸', '🐧', '🐝', '🐢', '🦁', '🐘'] },
  { id: 'people', label: '👧 People', zh: '人物表情', items: ['👧', '👦', '👩', '👨', '👶', '🧚', '🦸', '🩰', '😊', '😄', '😮', '🤩', '🥳', '❤️', '💬', '💭', '✨', '🎉'] },
  { id: 'nature', label: '🌈 Nature', zh: '自然天气', items: ['☀️', '🌈', '☁️', '🌧️', '❄️', '🌊', '🌸', '🌻', '🌳', '🌲', '⛰️', '🏔️', '⭐', '🌙', '🔥', '🍁', '🌴', '🌵'] },
  { id: 'play', label: '🎨 Play', zh: '运动玩乐', items: ['🏂', '🎿', '🚲', '⚽', '🏀', '🏊', '🛝', '🎨', '📚', '✏️', '🎈', '🎁', '🪁', '🎹', '🎤', '🏆', '🧩', '🥽'] },
  { id: 'food', label: '🍉 Food', zh: '美食水果', items: ['🍉', '🍦', '🧁', '🍓', '🥕', '🥬', '🍎', '🍌', '🍕', '🍰', '🍪', '🍩', '🍿', '🥞', '🥛', '🍔', '🍇', '🍑'] },
  { id: 'places', label: '🏰 Places', zh: '场景交通', items: ['🏠', '🏫', '🏰', '⛺', '🌉', '🎡', '🚗', '🚌', '🚂', '✈️', '⛵', '🚀', '🛸', '🚤', '🏝️', '🎠', '🪴', '🛏️'] }
];

export function mountSketchPad(container, { initialDataUrl = null, isTeaching = false, onSave = () => {}, showToast = () => {} }) {
  let activeCat = EMOJI_CATEGORIES[0].id;
  let tool = 'pen';
  let color = COLORS[0];
  let activeSticker = null;
  let enlarged = false;
  const bgUploadId = 'bg-img-' + Math.random().toString(36).slice(2, 8);

  container.innerHTML = `
    <div class="canvas-studio" id="canvas-studio-box">
      <div class="canvas-toolbar">
        <div class="color-row" style="display:flex;gap:6px;align-items:center;">
          ${COLORS.map((c, i) => `<button type="button" class="color-dot ${i === 0 ? 'active' : ''}" data-color="${c}" style="background:${c}" title="Color"></button>`).join('')}
        </div>
        <button type="button" class="tool-chip active" data-tool="pen">✏️ Draw<span class="zh-inline">画笔</span></button>
        <button type="button" class="tool-chip" data-tool="eraser">🧽 Eraser<span class="zh-inline">橡皮</span></button>
        ${isTeaching ? `
          <label for="${bgUploadId}" class="tool-chip teaching-tool" style="cursor:pointer;" title="Upload a photo to annotate with Labels, Arrows, and Zoom-In!">🖼️ Upload Photo<span class="zh-inline">上传配图</span></label>
          <input type="file" id="${bgUploadId}" accept="image/*" class="hidden" />
          <button type="button" class="tool-chip teaching-tool" data-tool="label">🏷️ Label<span class="zh-inline">贴标签</span></button>
          <button type="button" class="tool-chip teaching-tool" data-tool="arrow">➡️ Arrow<span class="zh-inline">画箭头</span></button>
          <button type="button" class="tool-chip teaching-tool" data-tool="zoom">🔍 2x Zoom-In<span class="zh-inline">放大镜细节</span></button>
        ` : ''}
        <button type="button" class="tool-chip" data-action="enlarge">⤢ Big Canvas<span class="zh-inline">放大画板</span></button>
        <button type="button" class="tool-chip" data-action="undo">↩️ Undo</button>
        <button type="button" class="tool-chip" data-action="clear">🗑️ Clear</button>
      </div>

      ${isTeaching ? `
        <div class="teaching-annotate-bar" id="teaching-annotate-bar">
          <span style="font-size:0.84rem;color:#1D7A58;">
            <strong>📘 Teaching Picture Tools:</strong> Upload a photo or draw, then type/speak a label below and tap canvas to place <strong>🏷️ Label</strong>, drag an <strong>➡️ Arrow</strong>, or tap any spot for a real <strong>🔍 2x Zoom-In lens</strong>!
          </span>
          <div class="label-input-row" id="label-input-row">
            <input type="text" class="text-input" id="inp-canvas-label" placeholder="🏷️ Label / Zoom word (e.g., goggles, ears)..." style="max-width:290px;padding:6px 10px;font-size:0.88rem;" />
          </div>
        </div>
      ` : ''}

      <div class="canvas-wrap" id="canvas-wrap">
        <canvas class="sketch-canvas" width="840" height="380"></canvas>
      </div>

      <div class="emoji-panel">
        <div class="emoji-cat-row">
          ${EMOJI_CATEGORIES.map((cat) => `
            <button type="button" class="emoji-cat-btn ${cat.id === activeCat ? 'active' : ''}" data-ecat="${cat.id}">${cat.label}</button>
          `).join('')}
          <div class="sys-emoji-box" title="Press Ctrl + Cmd + Space on Mac to pick ANY system emoji!">
            <input type="text" class="sys-emoji-input" id="sys-emoji-input" placeholder="😀 Any Emoji (⌃⌘Space)" maxlength="8" />
            <button type="button" class="tool-chip" id="btn-use-sys-emoji">Stamp!</button>
          </div>
        </div>
        <div class="sticker-bar" id="sticker-bar-items"></div>
      </div>
    </div>
  `;

  const studioBox = container.querySelector('#canvas-studio-box');
  const canvas = container.querySelector('.sketch-canvas');
  const ctx = canvas.getContext('2d');
  const labelInput = container.querySelector('#inp-canvas-label');
  if (labelInput) {
    attachMicToInput(labelInput, { replace: true, showToast });
  }

  let drawing = false;
  let startPt = null;
  let snapshotBeforeDrag = null;
  const history = [];

  const fillWhite = () => {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  };

  const pushHistory = () => {
    if (history.length > 20) history.shift();
    history.push(canvas.toDataURL('image/png'));
  };

  const emitSave = () => onSave(canvas.toDataURL('image/png'));

  fillWhite();
  if (initialDataUrl) {
    const img = new Image();
    img.onload = () => {
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      pushHistory();
    };
    img.src = initialDataUrl;
  } else {
    pushHistory();
  }

  const setActiveTool = (newTool) => {
    tool = newTool;
    if (newTool !== 'sticker') activeSticker = null;
    container.querySelectorAll('.tool-chip[data-tool]').forEach((b) => {
      b.classList.toggle('active', b.dataset.tool === newTool);
    });
    if (newTool !== 'sticker') {
      container.querySelectorAll('.sticker-btn').forEach((b) => b.classList.remove('active'));
    }
    if ((newTool === 'label' || newTool === 'zoom') && labelInput && !labelInput.value.trim()) {
      labelInput.focus();
    }
  };

  const selectSticker = (emojiStr) => {
    if (!emojiStr) return;
    playSfx('click');
    tool = 'sticker';
    activeSticker = emojiStr;
    container.querySelectorAll('.tool-chip[data-tool]').forEach((b) => b.classList.remove('active'));
    container.querySelectorAll('.sticker-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.sticker === emojiStr);
    });
  };

  const renderStickers = () => {
    const cat = EMOJI_CATEGORIES.find((c) => c.id === activeCat) || EMOJI_CATEGORIES[0];
    const bar = container.querySelector('#sticker-bar-items');
    bar.innerHTML = cat.items.map((em) => `
      <button type="button" class="sticker-btn ${activeSticker === em ? 'active' : ''}" data-sticker="${em}">${em}</button>
    `).join('');
    bar.querySelectorAll('.sticker-btn').forEach((btn) => {
      btn.addEventListener('click', () => selectSticker(btn.dataset.sticker));
    });
  };
  renderStickers();

  container.querySelectorAll('[data-ecat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playSfx('click');
      activeCat = btn.dataset.ecat;
      container.querySelectorAll('[data-ecat]').forEach((b) => b.classList.toggle('active', b === btn));
      renderStickers();
    });
  });

  const sysInput = container.querySelector('#sys-emoji-input');
  const useSysBtn = container.querySelector('#btn-use-sys-emoji');
  const activateCustomEmoji = () => {
    const val = sysInput.value.trim();
    if (val) {
      selectSticker(val);
      useSysBtn.classList.add('active');
    }
  };
  useSysBtn.addEventListener('click', activateCustomEmoji);
  sysInput.addEventListener('input', () => {
    if (sysInput.value.trim()) activateCustomEmoji();
  });

  // Upload Photo Background onto this page's Teaching Picture canvas!
  const bgFileInp = container.querySelector(`#${bgUploadId}`);
  if (bgFileInp) {
    bgFileInp.addEventListener('change', () => {
      const file = bgFileInp.files && bgFileInp.files[0];
      if (!file) return;
      bgFileInp.value = '';
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          fillWhite();
          // Fit nicely inside canvas preserving aspect ratio
          const scale = Math.min(canvas.width / img.width, canvas.height / img.height);
          const w = img.width * scale;
          const h = img.height * scale;
          const x = (canvas.width - w) / 2;
          const y = (canvas.height - h) / 2;
          ctx.drawImage(img, x, y, w, h);
          pushHistory();
          emitSave();
          playSfx('star');
          showToast('Photo placed on this page! Now add 🏷️ Labels, ➡️ Arrows, or 🔍 2x Zoom-In! ✨');
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  // Enlarge / Big Canvas toggle
  const enlargeBtn = container.querySelector('[data-action="enlarge"]');
  enlargeBtn.addEventListener('click', () => {
    enlarged = !enlarged;
    studioBox.classList.toggle('canvas-enlarged', enlarged);
    enlargeBtn.classList.toggle('active', enlarged);
    enlargeBtn.innerHTML = enlarged
      ? '⤡ Normal Size<span class="zh-inline">恢复大小</span>'
      : '⤢ Big Canvas<span class="zh-inline">放大画板</span>';
    playSfx('click');
  });

  const getPos = (e) => {
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height
    };
  };

  const drawArrow = (from, to) => {
    const headLen = 20;
    const angle = Math.atan2(to.y - from.y, to.x - from.x);
    ctx.save();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();

    ctx.strokeStyle = '#E04B5B';
    ctx.fillStyle = '#E04B5B';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(from.x, from.y);
    ctx.lineTo(to.x, to.y);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(to.x, to.y);
    ctx.lineTo(to.x - headLen * Math.cos(angle - Math.PI / 6), to.y - headLen * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(to.x - headLen * Math.cos(angle + Math.PI / 6), to.y - headLen * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };

  const drawLabelPill = (pt, text) => {
    ctx.save();
    ctx.font = 'bold 21px Nunito, sans-serif';
    const padX = 14;
    const w = ctx.measureText(text).width + padX * 2;
    const h = 36;
    const x = Math.max(8, Math.min(canvas.width - w - 8, pt.x - w / 2));
    const y = Math.max(8, Math.min(canvas.height - h - 8, pt.y - h / 2));

    ctx.fillStyle = '#FFF9DB';
    ctx.strokeStyle = '#E3A317';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#2D3250';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + padX, y + h / 2 + 1);
    ctx.restore();
  };

  // REAL 2x Optical Magnifying Zoom-In Callout!
  // Captures the pixels around `pt`, draws a small dotted target circle at `pt`,
  // connects a line to a BIG circular lens showing the 2x magnified image + optional caption!
  const drawOpticalZoomCallout = (pt, note) => {
    const srcCanvas = document.createElement('canvas');
    srcCanvas.width = canvas.width;
    srcCanvas.height = canvas.height;
    srcCanvas.getContext('2d').drawImage(canvas, 0, 0);

    const srcR = 30;
    const zoomR = 62;
    // Place the magnified lens neatly offset away from edges
    const offsetX = pt.x > canvas.width * 0.55 ? -118 : 118;
    const offsetY = pt.y > canvas.height * 0.52 ? -76 : 76;
    const lx = Math.max(zoomR + 14, Math.min(canvas.width - zoomR - 14, pt.x + offsetX));
    const ly = Math.max(zoomR + 14, Math.min(canvas.height - zoomR - 28, pt.y + offsetY));

    ctx.save();
    // 1. Small source target circle
    ctx.strokeStyle = '#2482DF';
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, srcR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // 2. Connector line from source ring to magnified lens
    ctx.strokeStyle = '#2482DF';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    ctx.lineTo(lx, ly);
    ctx.stroke();

    // 3. Clipped 2x magnified image inside lens
    ctx.save();
    ctx.beginPath();
    ctx.arc(lx, ly, zoomR, 0, Math.PI * 2);
    ctx.closePath();
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.clip();

    const sx = Math.max(0, Math.min(canvas.width - srcR * 2, pt.x - srcR));
    const sy = Math.max(0, Math.min(canvas.height - srcR * 2, pt.y - srcR));
    ctx.drawImage(srcCanvas, sx, sy, srcR * 2, srcR * 2, lx - zoomR, ly - zoomR, zoomR * 2, zoomR * 2);
    ctx.restore();

    // 4. Glossy Magnifier Rim + Handle
    ctx.strokeStyle = '#2482DF';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(lx, ly, zoomR, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(lx, ly, zoomR - 4, 0, Math.PI * 2);
    ctx.stroke();

    // 5. Optional Zoom Caption Pill under the lens
    const caption = (note || '🔍 Zoom-In!').trim();
    ctx.font = 'bold 17px Nunito, sans-serif';
    const cw = ctx.measureText(caption).width + 20;
    const cx = Math.max(8, Math.min(canvas.width - cw - 8, lx - cw / 2));
    const cy = Math.min(canvas.height - 30, ly + zoomR - 10);
    ctx.fillStyle = '#E8F4FF';
    ctx.strokeStyle = '#2482DF';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(cx, cy, cw, 28, 10);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#164C86';
    ctx.textBaseline = 'middle';
    ctx.fillText(caption, cx + 10, cy + 14);
    ctx.restore();
  };

  container.querySelectorAll('.color-dot').forEach((btn) => {
    btn.addEventListener('click', () => {
      color = btn.dataset.color;
      container.querySelectorAll('.color-dot').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      if (tool === 'eraser' || tool === 'sticker') setActiveTool('pen');
    });
  });

  container.querySelectorAll('.tool-chip[data-tool]').forEach((btn) => {
    btn.addEventListener('click', () => {
      playSfx('click');
      useSysBtn.classList.remove('active');
      setActiveTool(btn.dataset.tool);
    });
  });

  container.querySelector('[data-action="undo"]').addEventListener('click', () => {
    if (history.length > 1) {
      history.pop();
      const prev = history[history.length - 1];
      const img = new Image();
      img.onload = () => {
        fillWhite();
        ctx.drawImage(img, 0, 0);
        emitSave();
      };
      img.src = prev;
      playSfx('click');
    }
  });

  container.querySelector('[data-action="clear"]').addEventListener('click', () => {
    fillWhite();
    pushHistory();
    emitSave();
    playSfx('click');
  });

  const handleDown = (e) => {
    e.preventDefault();
    const pt = getPos(e);

    if (tool === 'sticker' && activeSticker) {
      ctx.font = '52px Apple Color Emoji, Segoe UI Emoji, Noto Color Emoji, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(activeSticker, pt.x, pt.y);
      ctx.textAlign = 'start';
      pushHistory();
      emitSave();
      playSfx('pop');
      return;
    }

    if (tool === 'label') {
      let labelText = labelInput ? labelInput.value.trim() : '';
      if (!labelText) {
        labelText = window.prompt('🏷️ Type a Teaching Label word (e.g., goggles, ears, wing):') || '';
      }
      if (labelText.trim()) {
        drawLabelPill(pt, labelText.trim());
        if (labelInput) labelInput.value = '';
        pushHistory();
        emitSave();
        playSfx('pop');
      }
      return;
    }

    if (tool === 'zoom') {
      const note = labelInput ? labelInput.value.trim() : '';
      drawOpticalZoomCallout(pt, note || '🔍 Zoom-In');
      if (labelInput) labelInput.value = '';
      pushHistory();
      emitSave();
      playSfx('star');
      return;
    }

    drawing = true;
    startPt = pt;
    if (tool === 'arrow') {
      snapshotBeforeDrag = ctx.getImageData(0, 0, canvas.width, canvas.height);
    } else {
      ctx.beginPath();
      ctx.moveTo(pt.x, pt.y);
    }
  };

  const handleMove = (e) => {
    if (!drawing) return;
    e.preventDefault();
    const pt = getPos(e);

    if (tool === 'arrow') {
      ctx.putImageData(snapshotBeforeDrag, 0, 0);
      drawArrow(startPt, pt);
      return;
    }

    ctx.lineTo(pt.x, pt.y);
    ctx.strokeStyle = tool === 'eraser' ? '#FFFFFF' : color;
    ctx.lineWidth = tool === 'eraser' ? 24 : 5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  };

  const handleUp = () => {
    if (!drawing) return;
    drawing = false;
    pushHistory();
    emitSave();
  };

  canvas.addEventListener('mousedown', handleDown);
  canvas.addEventListener('mousemove', handleMove);
  window.addEventListener('mouseup', handleUp);

  canvas.addEventListener('touchstart', handleDown, { passive: false });
  canvas.addEventListener('touchmove', handleMove, { passive: false });
  window.addEventListener('touchend', handleUp);

  return {
    destroy() {
      window.removeEventListener('mouseup', handleUp);
      window.removeEventListener('touchend', handleUp);
    }
  };
}

// ============================================================================
// Freehand Pop-Out Word Drawing Modal!
// ============================================================================
export function openPopOutWordDrawer({ onSaveArt }) {
  const modal = document.getElementById('popout-modal');
  const content = document.getElementById('popout-modal-content');

  content.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;margin-bottom:12px;">
      <div>
        <h2>💥 Draw Your Own POP-OUT Word!</h2>
        <p class="zh-block">自由手绘一个“魔法放大词”（比如画大大的 BOOM!、给 look 画小眼睛、或把 DROP 画成掉落形状），发布成书时会自动放大展示在故事里！</p>
      </div>
      <button class="icon-close-btn" id="btn-close-popout">✕</button>
    </div>

    <div class="canvas-toolbar">
      <div style="display:flex;gap:6px;align-items:center;">
        ${COLORS.map((c, i) => `<button type="button" class="color-dot ${i === 1 ? 'active' : ''}" data-pcolor="${c}" style="background:${c}"></button>`).join('')}
      </div>
      <button type="button" class="tool-chip active" data-psize="10">🖍️ Bold Marker</button>
      <button type="button" class="tool-chip" data-psize="5">✏️ Thin Pen</button>
      <button type="button" class="tool-chip" data-psize="eraser">🧽 Eraser</button>
      <button type="button" class="tool-chip" id="btn-pop-clear">🗑️ Clear</button>
    </div>

    <div class="canvas-wrap" style="background:#FFFDF6;border:3px dashed #FFB3C1;">
      <canvas id="popout-canvas" width="600" height="210" style="width:100%;height:210px;display:block;cursor:crosshair;"></canvas>
    </div>

    <div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px;flex-wrap:wrap;gap:10px;">
      <span style="font-size:0.86rem;color:#5A6282;">💡 Tip: Draw BIG & colorful — it will POP OUT huge in your finished book!</span>
      <div style="display:flex;gap:8px;">
        <button type="button" class="btn btn-soft btn-sm" id="btn-cancel-popout">Cancel</button>
        <button type="button" class="btn btn-coral" id="btn-save-popout">✨ Add Pop-Out Word to My Page!</button>
      </div>
    </div>
  `;

  modal.classList.remove('hidden');

  const canvas = content.querySelector('#popout-canvas');
  const ctx = canvas.getContext('2d');
  let color = COLORS[1];
  let lineWidth = 10;
  let erasing = false;
  let drawing = false;
  let hasDrawn = false;

  const clearCanvas = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    hasDrawn = false;
  };
  clearCanvas();

  const getPos = (e) => {
    const rect = canvas.getBoundingClientRect();
    const cx = e.touches ? e.touches[0].clientX : e.clientX;
    const cy = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: ((cx - rect.left) / rect.width) * canvas.width,
      y: ((cy - rect.top) / rect.height) * canvas.height
    };
  };

  const down = (e) => {
    e.preventDefault();
    drawing = true;
    hasDrawn = true;
    const pt = getPos(e);
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
  };
  const move = (e) => {
    if (!drawing) return;
    e.preventDefault();
    const pt = getPos(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.globalCompositeOperation = erasing ? 'destination-out' : 'source-over';
    ctx.strokeStyle = color;
    ctx.lineWidth = erasing ? 24 : lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  };
  const up = () => { drawing = false; };

  canvas.addEventListener('mousedown', down);
  canvas.addEventListener('mousemove', move);
  window.addEventListener('mouseup', up);
  canvas.addEventListener('touchstart', down, { passive: false });
  canvas.addEventListener('touchmove', move, { passive: false });
  window.addEventListener('touchend', up);

  const cleanup = () => {
    window.removeEventListener('mouseup', up);
    window.removeEventListener('touchend', up);
    modal.classList.add('hidden');
  };

  content.querySelectorAll('[data-pcolor]').forEach((b) => {
    b.addEventListener('click', () => {
      color = b.dataset.pcolor;
      erasing = false;
      content.querySelectorAll('[data-pcolor]').forEach((x) => x.classList.remove('active'));
      b.classList.add('active');
    });
  });

  content.querySelectorAll('[data-psize]').forEach((b) => {
    b.addEventListener('click', () => {
      const v = b.dataset.psize;
      content.querySelectorAll('[data-psize]').forEach((x) => x.classList.remove('active'));
      b.classList.add('active');
      if (v === 'eraser') erasing = true;
      else {
        erasing = false;
        lineWidth = Number(v);
      }
    });
  });

  content.querySelector('#btn-pop-clear').addEventListener('click', () => {
    playSfx('click');
    clearCanvas();
  });

  content.querySelector('#btn-close-popout').addEventListener('click', cleanup);
  content.querySelector('#btn-cancel-popout').addEventListener('click', cleanup);

  content.querySelector('#btn-save-popout').addEventListener('click', () => {
    if (!hasDrawn) {
      playSfx('oops');
      return;
    }
    const png = canvas.toDataURL('image/png');
    cleanup();
    playSfx('star');
    onSaveArt(png);
  });
}
