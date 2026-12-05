// ============================================================================
// Multimodal Input Tools — Universal 🎤 Voice Input (for ALL inputs & textareas)
// + 📷 Offline Photo OCR (/api/ocr)
// ============================================================================
import { playSfx } from './audio.js';

function startSpeechOnce({ onStart, onInterim, onResult, onError, onEnd }) {
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition || null;
  if (!SpeechRec) {
    if (onError) onError('unsupported');
    return null;
  }

  const recognition = new SpeechRec();
  recognition.lang = 'en-US';
  recognition.interimResults = true;
  recognition.continuous = false;

  let finalTranscript = '';

  recognition.onresult = (event) => {
    let interim = '';
    for (let i = event.resultIndex; i < event.results.length; i++) {
      const res = event.results[i];
      if (res.isFinal) finalTranscript += res[0].transcript + ' ';
      else interim += res[0].transcript;
    }
    if (onInterim) onInterim(interim);
  };

  recognition.onerror = (err) => {
    if (onError) onError(err.error || 'unknown');
  };

  recognition.onend = () => {
    if (finalTranscript.trim() && onResult) onResult(finalTranscript.trim());
    if (onEnd) onEnd();
  };

  try {
    recognition.start();
    if (onStart) onStart();
    return recognition;
  } catch {
    if (onError) onError('start-failed');
    return null;
  }
}

function showVoiceHelpToast(code, showToast) {
  if (code === 'network' || code === 'service-not-allowed' || code === 'unsupported') {
    showToast('当前内置浏览器无法连语音服务：请用 Safari 打开 localhost:8765，或点进输入框按 Mac 听写键 (F5 / 双击Fn) 🎤');
  } else if (code === 'not-allowed' || code === 'audio-capture') {
    showToast('未获取麦克风权限：请在 Safari 打开 localhost:8765 或按 Mac 听写键 (F5 / 双击Fn) 🎤');
  } else if (code === 'no-speech') {
    showToast('没听到声音，点一下 🎤 再大声说一遍英文吧！');
  } else {
    showToast(`语音输入暂不可用 (${code})，可用 Safari 或 Mac 键盘听写键 (F5 / 双击Fn) 🎤`);
  }
}

// ============================================================================
// Universal Inline 🎤 Mic Enhancer for ANY <input type="text" class="text-input">
// (Book Title, Author Name, Finger Page Headings, Custom Phonics Word, Labels!)
// ============================================================================
export function attachMicToInput(inputEl, { replace = false, showToast = () => {} } = {}) {
  if (!inputEl || inputEl.dataset.micAttached === '1') return;
  inputEl.dataset.micAttached = '1';

  const wrap = document.createElement('div');
  wrap.className = 'mic-input-wrap';
  inputEl.parentNode.insertBefore(wrap, inputEl);
  wrap.appendChild(inputEl);

  const micBtn = document.createElement('button');
  micBtn.type = 'button';
  micBtn.className = 'inline-mic-btn';
  micBtn.title = 'Tap to speak English into this box (点一下语音输入)';
  micBtn.innerHTML = '🎤';
  wrap.appendChild(micBtn);

  let activeRec = null;
  let listening = false;

  const stopUI = () => {
    listening = false;
    activeRec = null;
    micBtn.classList.remove('recording');
    micBtn.innerHTML = '🎤';
  };

  micBtn.addEventListener('click', () => {
    if (listening && activeRec) {
      activeRec.stop();
      return;
    }
    playSfx('pop');
    activeRec = startSpeechOnce({
      onStart: () => {
        listening = true;
        micBtn.classList.add('recording');
        micBtn.innerHTML = '🛑';
      },
      onInterim: (interim) => {
        if (interim) inputEl.placeholder = `🎤 "${interim}..."`;
      },
      onResult: (spoken) => {
        const clean = spoken.replace(/[.。]+$/, '').trim();
        if (replace || !inputEl.value.trim()) {
          inputEl.value = clean;
        } else {
          const cur = inputEl.value.trim();
          inputEl.value = `${cur} ${clean}`;
        }
        inputEl.dispatchEvent(new Event('input', { bubbles: true }));
        inputEl.focus();
        playSfx('star');
        showToast(`🎤 Heard: "${clean}"`);
      },
      onError: (code) => {
        stopUI();
        showVoiceHelpToast(code, showToast);
      },
      onEnd: () => {
        stopUI();
      }
    });
  });
}

export function enhanceAllTextInputs(rootEl, { showToast = () => {} } = {}) {
  if (!rootEl) return;
  rootEl.querySelectorAll('input[type="text"].text-input').forEach((inp) => {
    if (inp.classList.contains('no-mic')) return;
    const isReplaceField = inp.id === 'inp-custom-word' || inp.id === 'helper-stretch-input' || inp.id === 'drawer-split-inp' || inp.id === 'inp-seed-author' || inp.id === 'inp-teach-author';
    attachMicToInput(inp, { replace: isReplaceField, showToast });
  });
}

// ============================================================================
// Full Multimodal Toolbar for Story / Fact / Twin Textareas (Voice + Photo OCR)
// ============================================================================
export function mountInputBar(container, { textarea, onTextAdded = () => {}, showToast = () => {} }) {
  let recognition = null;
  let listening = false;

  const fileInputId = 'ocr-file-' + Math.random().toString(36).slice(2, 8);

  container.innerHTML = `
    <div class="input-tools-bar">
      <span class="input-tools-label">✨ Input<span class="zh-inline">输入方式</span>:</span>
      <button type="button" class="tool-chip voice-btn" data-role="voice" title="Click once to start speaking English, click again to stop">
        🎤 Tap to Speak<span class="zh-inline">点一下说话</span>
      </button>
      <label for="${fileInputId}" class="tool-chip ocr-btn" data-role="ocr-label" style="cursor:pointer;">
        📷 Photo → Text<span class="zh-inline">拍照/传图识字</span>
      </label>
      <input type="file" id="${fileInputId}" accept="image/*" capture="environment" class="hidden" />
      <span class="voice-status" data-role="status"></span>
    </div>
    <div class="voice-fallback-tip hidden" data-role="fallback"></div>
  `;

  const voiceBtn = container.querySelector('[data-role="voice"]');
  const statusEl = container.querySelector('[data-role="status"]');
  const fallbackEl = container.querySelector('[data-role="fallback"]');
  const fileInp = container.querySelector(`#${fileInputId}`);

  const appendText = (text) => {
    const clean = (text || '').trim();
    if (!clean) return;
    const cur = textarea.value;
    const pad = cur && !/\s$/.test(cur) ? ' ' : '';
    textarea.value = cur + pad + clean;
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
    textarea.focus();
    onTextAdded(clean);
  };

  const showFallbackTip = (reason) => {
    fallbackEl.classList.remove('hidden');
    fallbackEl.innerHTML = `
      <div style="background:#FFF8E7;border:2px solid #F3CE75;border-radius:12px;padding:8px 12px;margin-bottom:8px;font-size:0.84rem;line-height:1.5;color:#5C3A00;">
        <strong>💡 ${reason}</strong><br/>
        • <strong>方式 1（推荐）：</strong>用 <strong>Safari 浏览器</strong>打开本页面，点一下「🎤 点一下说话」即可直接说英文！<br/>
        • <strong>方式 2（当前页面也能用）：</strong>点进下方写作框，直接按 Mac 键盘 <strong>🎤 听写键（F5 或连按两下 Fn）</strong>离线说英文！
      </div>
    `;
  };

  const resetVoiceBtn = () => {
    listening = false;
    recognition = null;
    voiceBtn.classList.remove('recording');
    voiceBtn.innerHTML = '🎤 Tap to Speak<span class="zh-inline">点一下说话</span>';
  };

  voiceBtn.addEventListener('click', () => {
    if (listening && recognition) {
      recognition.stop();
      return;
    }

    fallbackEl.classList.add('hidden');
    playSfx('pop');

    recognition = startSpeechOnce({
      onStart: () => {
        listening = true;
        voiceBtn.classList.add('recording');
        voiceBtn.innerHTML = '🛑 Listening... Tap to Stop<span class="zh-inline">正在听，再点停止</span>';
        statusEl.textContent = 'Speak English now...';
      },
      onInterim: (interim) => {
        statusEl.textContent = interim ? `"${interim}..."` : 'Got it!';
      },
      onResult: (spoken) => {
        appendText(spoken);
        playSfx('star');
        showToast('Added your spoken words! 🎤✨');
      },
      onError: (code) => {
        resetVoiceBtn();
        statusEl.textContent = '';
        if (code === 'network' || code === 'service-not-allowed' || code === 'unsupported') {
          showFallbackTip('当前内置浏览器/Chrome 无法连接云端语音服务：');
        } else if (code === 'not-allowed' || code === 'audio-capture') {
          showFallbackTip('未获取到麦克风权限（内置预览窗格默认拦截麦克风）：');
        }
        showVoiceHelpToast(code, showToast);
      },
      onEnd: () => {
        resetVoiceBtn();
        statusEl.textContent = '';
      }
    });
  });

  // --- Photo Upload OCR (macOS Vision via /api/ocr) ---
  fileInp.addEventListener('change', async () => {
    const file = fileInp.files && fileInp.files[0];
    if (!file) return;
    fileInp.value = '';

    statusEl.textContent = '🔍 Reading words from photo...';
    playSfx('click');

    try {
      const dataUrl = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const resp = await fetch('/api/ocr', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: dataUrl })
      });
      const json = await resp.json();

      if (resp.ok && json.ok && json.text) {
        appendText(json.text);
        playSfx('star');
        showToast('Photo words recognized & added! You can edit any letter! 📷✨');
      } else {
        playSfx('oops');
        showToast(json.error || 'Could not find clear English words in that photo — try brighter light! 📷');
      }
    } catch {
      playSfx('oops');
      showToast('拍照识字需要运行本地 Mac 服务；网页版可直接用 🎤 语音或键盘输入！📷');
    } finally {
      statusEl.textContent = '';
    }
  });
}
