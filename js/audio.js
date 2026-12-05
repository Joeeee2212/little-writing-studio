// ============================================================================
// Audio Engine — Phonics-Aware Web Speech API + Web Audio SFX
// Converts consonant blends, digraphs, single phonemes & tricky syllables into
// natural Phonics sounds so TTS NEVER spells letter names like "Pee-El"!
// ============================================================================

let audioCtx = null;

function getCtx() {
  if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playSfx(type = 'pop') {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const tone = (freq, start, dur, wave = 'sine', vol = 0.16, endFreq = null) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now + start);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + start + dur);
    }
    gain.gain.setValueAtTime(0.001, now + start);
    gain.gain.linearRampToValueAtTime(vol, now + start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + start + dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + start);
    osc.stop(now + start + dur + 0.02);
  };

  if (type === 'pop') {
    tone(520, 0, 0.09, 'sine', 0.14, 780);
  } else if (type === 'click') {
    tone(440, 0, 0.06, 'triangle', 0.1, 560);
  } else if (type === 'crash') {
    tone(220, 0, 0.12, 'sawtooth', 0.16, 110);
    tone(520, 0.07, 0.16, 'triangle', 0.18, 880);
    tone(784, 0.16, 0.22, 'sine', 0.15, 1046);
  } else if (type === 'star') {
    tone(523.25, 0, 0.13, 'triangle', 0.15);
    tone(659.25, 0.09, 0.13, 'triangle', 0.15);
    tone(783.99, 0.18, 0.16, 'triangle', 0.16);
    tone(1046.5, 0.28, 0.34, 'sine', 0.18);
  } else if (type === 'oops') {
    tone(310, 0, 0.14, 'sine', 0.12, 230);
  } else if (type === 'page') {
    tone(340, 0, 0.08, 'sine', 0.08, 480);
  } else if (type === 'step') {
    tone(290, 0, 0.07, 'triangle', 0.1, 370);
    tone(340, 0.14, 0.07, 'triangle', 0.1, 440);
    tone(390, 0.28, 0.07, 'triangle', 0.1, 510);
  } else if (type === 'clear') {
    tone(440, 0, 0.1, 'triangle', 0.14, 587);
    tone(587, 0.1, 0.12, 'triangle', 0.15, 784);
    tone(880, 0.22, 0.24, 'sine', 0.16, 1046);
  }
}

let cachedEnglishVoice = null;

function pickEnglishVoice() {
  if (!('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  if (cachedEnglishVoice && voices.includes(cachedEnglishVoice)) return cachedEnglishVoice;

  const preferred = ['Samantha', 'Karen', 'Moira', 'Daniel', 'Google US English', 'Google UK English Female', 'Tessa'];
  for (const name of preferred) {
    const found = voices.find((v) => v.name.includes(name) && v.lang.startsWith('en'));
    if (found) {
      cachedEnglishVoice = found;
      return found;
    }
  }
  const anyEn = voices.find((v) => v.lang.startsWith('en'));
  cachedEnglishVoice = anyEn || null;
  return cachedEnglishVoice;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = () => {
    cachedEnglishVoice = null;
    pickEnglishVoice();
  };
}

export function stopSpeaking() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export function speak(text, { rate = 0.92, pitch = 1.06, onEnd = null } = {}) {
  if (!('speechSynthesis' in window) || !text) {
    if (onEnd) onEnd();
    return;
  }
  window.speechSynthesis.cancel();
  const clean = text.replace(/\*\*/g, '').replace(/~/g, '').replace(/👀/g, 'oo');
  const utter = new SpeechSynthesisUtterance(clean);
  utter.lang = 'en-US';
  utter.rate = rate;
  utter.pitch = pitch;
  const voice = pickEnglishVoice();
  if (voice) utter.voice = voice;
  if (onEnd) utter.onend = onEnd;
  window.speechSynthesis.speak(utter);
}

// ============================================================================
// Phonics Pronunciation Engine
// Maps consonant blends, digraphs, single phonemes, and tricky syllables into
// natural speakable phonics sounds so TTS pronounces /pl/ ("pluh") instead of "P-L"!
// ============================================================================

const WORD_CONTEXT_PHONICS = {
  plays: { pl: 'pluh', ay: 'ay', s: 'zzz' },
  shark: { sh: 'shhh', ark: 'ark' },
  running: { run: 'run', ning: 'ning' },
  cartilage: { car: 'car', ti: 'tih', lage: 'lij' },
  acrobat: { ac: 'ack', ro: 'roh', bat: 'bat' },
  goggles: { gog: 'gog', gles: 'gulls' },
  lettuce: { let: 'let', tuce: 'tiss' },
  snow: { sn: 'snuh', ow: 'oh' },
  rainbow: { rain: 'rain', bow: 'boh' },
  flower: { flow: 'flau', er: 'err' },
  sunflower: { sun: 'sun', flow: 'flau', er: 'err' },
  dinosaur: { di: 'dye', no: 'noh', saur: 'sore' },
  elephant: { el: 'ell', e: 'uh', phant: 'fant' },
  tiger: { ti: 'tye', ger: 'ger' },
  spider: { spi: 'spy', der: 'der' },
  paper: { pa: 'pay', per: 'per' },
  water: { wa: 'wah', ter: 'ter' },
  watermelon: { wa: 'wah', ter: 'ter', mel: 'mel', on: 'uhn' },
  unicorn: { u: 'you', ni: 'nih', corn: 'corn' },
  people: { peo: 'pee', ple: 'pull' },
  vegetable: { vege: 'vej', ta: 'tuh', ble: 'bull' },
  chocolate: { choc: 'chock', o: 'uh', late: 'lit' },
  beautiful: { beau: 'byoo', ti: 'tih', ful: 'full' },
  together: { to: 'tuh', geth: 'geth', er: 'err' },
  adventure: { ad: 'add', ven: 'ven', ture: 'cher' },
  book: { b: 'buh', oo: 'uh', k: 'kuh' },
  tree: { tr: 'truh', ee: 'eee' },
  boat: { b: 'buh', oa: 'oh', t: 'tuh' },
  cat: { c: 'kuh', a: 'ah', t: 'tuh' },
  fall: { f: 'fff', all: 'all' },
  crunch: { cr: 'kruh', unch: 'unch' },
  rabbit: { r: 'rrr', a: 'ah', bb: 'buh', i: 'ih', t: 'tuh', rab: 'rab', bit: 'bit' },
  happy: { hap: 'hap', py: 'pee' },
  butterfly: { but: 'but', ter: 'ter', fly: 'fly' },
  strawberry: { straw: 'straw', ber: 'bare', ry: 'ree' }
};

const PHONICS_SOUNDS = {
  // Digraphs
  sh: 'shhh',
  ch: 'chuh',
  th: 'thuh',
  wh: 'wuh',
  ph: 'fff',
  ck: 'kuh',
  ng: 'nng',
  qu: 'kwuh',
  kn: 'nnn',
  wr: 'rrr',

  // 2-letter & 3-letter Consonant Blends (NO vowel -> natural phonics sound!)
  pl: 'pluh',
  bl: 'bluh',
  cl: 'kluh',
  fl: 'fluh',
  gl: 'gluh',
  sl: 'sluh',
  br: 'bruh',
  cr: 'kruh',
  dr: 'druh',
  fr: 'fruh',
  gr: 'gruh',
  pr: 'pruh',
  tr: 'truh',
  sc: 'skuh',
  sk: 'skuh',
  sm: 'smuh',
  sn: 'snuh',
  sp: 'spuh',
  st: 'stuh',
  sw: 'swuh',
  tw: 'twuh',
  spl: 'spluh',
  spr: 'spruh',
  str: 'struh',
  scr: 'skruh',
  shr: 'shruh',
  thr: 'thruh',
  squ: 'skwuh',
  sch: 'skuh',

  // Single Consonants (continuous sounds stay pure; stops use crisp short phonics sound)
  s: 'sss',
  f: 'fff',
  m: 'mmm',
  n: 'nnn',
  l: 'lll',
  r: 'rrr',
  v: 'vvv',
  z: 'zzz',
  b: 'buh',
  c: 'kuh',
  d: 'duh',
  g: 'guh',
  h: 'huh',
  j: 'juh',
  k: 'kuh',
  p: 'puh',
  t: 'tuh',
  w: 'wuh',
  x: 'kss',
  y: 'yuh',

  // Doubled consonants
  bb: 'buh',
  pp: 'puh',
  tt: 'tuh',
  dd: 'duh',
  gg: 'guh',
  ll: 'lll',
  ss: 'sss',
  nn: 'nnn',
  mm: 'mmm',
  rr: 'rrr',
  ff: 'fff',

  // Single Short Vowels (never letter names "ay/eye/oh/you"!)
  a: 'ah',
  e: 'eh',
  i: 'ih',
  o: 'aww',
  u: 'uh',

  // Vowel teams & r-controlled vowels
  ay: 'ay',
  ai: 'ay',
  ee: 'eee',
  ea: 'eee',
  oa: 'oh',
  oo: 'ooh',
  ow: 'oh',
  oi: 'oy',
  oy: 'oy',
  ou: 'oww',
  au: 'aww',
  aw: 'aww',
  igh: 'eye',
  ar: 'are',
  er: 'err',
  ir: 'err',
  ur: 'err',
  or: 'or',

  // Common phonics endings & syllables
  tion: 'shun',
  sion: 'zhun',
  ture: 'cher',
  ble: 'bull',
  ple: 'pull',
  tle: 'tull',
  dle: 'dull',
  gle: 'gull',
  kle: 'kull',
  gles: 'gulls',
  lage: 'lij',
  tuce: 'tiss',
  py: 'pee',
  ry: 'ree',
  ly: 'lee',
  ty: 'tee',
  by: 'bee',
  ny: 'nee',
  dy: 'dee',
  my: 'mee',
  fy: 'fee',
  gy: 'gee',
  sy: 'see',
  cy: 'see',
  un: 'uhn',
  co: 'cuh',
  ti: 'tih',
  ni: 'nih',
  ac: 'ack',
  ro: 'roh',
  di: 'dye',
  no: 'noh',
  wa: 'wah',
  pa: 'pay'
};

const REAL_SHORT_WORDS = new Set([
  'in', 'on', 'at', 'an', 'am', 'as', 'it', 'is', 'if', 'up', 'us', 'of', 'or',
  'go', 'no', 'so', 'to', 'do', 'me', 'he', 'we', 'be', 'my', 'by', 'ok', 'hi'
]);

export function toPhonicsSpeakText(rawChunk, contextWord = '') {
  const chunk = (rawChunk || '').toLowerCase().trim();
  const word = (contextWord || '').toLowerCase().trim();
  if (!chunk) return '';

  // 1. Word-specific context override (e.g., plays->s='/z/', cartilage->ti='tih', tiger->ti='tye')
  if (word && WORD_CONTEXT_PHONICS[word] && WORD_CONTEXT_PHONICS[word][chunk]) {
    return WORD_CONTEXT_PHONICS[word][chunk];
  }

  // 2. Voiced plural -s check (e.g., dogs, plays, bees, cars -> 'zzz'; cats, hops -> 'sss')
  if (chunk === 's' && word.length >= 3 && word.endsWith('s')) {
    const beforeS = word[word.length - 2];
    if ('aeiouylmnrvgdb'.includes(beforeS)) return 'zzz';
    return 'sss';
  }

  // 3. Direct phonics lookup
  if (PHONICS_SOUNDS[chunk]) {
    return PHONICS_SOUNDS[chunk];
  }

  // 4. ANY consonant-only chunk (no vowel at all!) -> NEVER spell letter names!
  if (!/[aeiouy]/.test(chunk)) {
    return `${chunk}uh`;
  }

  // 5. Prevent macOS TTS from spelling 2-letter syllables as acronyms (e.g. "ac" -> "ack", "li" -> "lih")
  if (chunk.length === 2 && !REAL_SHORT_WORDS.has(chunk)) {
    if (chunk.endsWith('c')) return `${chunk}k`;
    if ('aeio'.includes(chunk[1])) return `${chunk}h`;
  }

  return chunk;
}

export function getPhonicsHintBadge(rawChunk, contextWord = '') {
  const chunk = (rawChunk || '').toLowerCase().trim();
  const spoken = toPhonicsSpeakText(chunk, contextWord);
  if (!chunk || spoken === chunk) return '';
  return `/${spoken}/`;
}

const PHONICS_ANALYZE_CACHE = new Map();
const CRASH_AUDIO_CACHE = new Map();
const CHUNK_BLOB_CACHE = new Map();
let activeAudioEl = null;
let activeStepTimers = [];

const IS_LOCAL_HOST = typeof window !== 'undefined' && ['localhost', '127.0.0.1'].includes(window.location.hostname);
let localApiAvailable = IS_LOCAL_HOST;
let staticManifestPromise = null;

function getStaticManifest() {
  if (!staticManifestPromise) {
    staticManifestPromise = fetch('./assets/phonics/manifest.json')
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null);
  }
  return staticManifestPromise;
}

function clearStepTimers() {
  for (const id of activeStepTimers) clearTimeout(id);
  activeStepTimers = [];
}

export function stopAllAudio() {
  stopSpeaking();
  clearStepTimers();
  if (activeAudioEl) {
    try {
      activeAudioEl.pause();
      activeAudioEl.currentTime = 0;
    } catch {}
    activeAudioEl = null;
  }
}

export async function fetchWholeWordPhonics(word, parts) {
  const key = `${(word || '').toLowerCase()}|${parts.join(',')}`;
  if (PHONICS_ANALYZE_CACHE.has(key)) {
    return PHONICS_ANALYZE_CACHE.get(key);
  }

  if (localApiAvailable) {
    try {
      const url = `/api/phonics_analyze?word=${encodeURIComponent(word)}&parts=${encodeURIComponent(parts.join(','))}`;
      const resp = await fetch(url);
      if (resp.ok) {
        const json = await resp.json();
        if (json && json.ok && Array.isArray(json.parts)) {
          PHONICS_ANALYZE_CACHE.set(key, json);
          return json;
        }
      } else {
        localApiAvailable = false;
      }
    } catch {
      localApiAvailable = false;
    }
  }

  // Static GitHub Pages / offline fallback: load pre-baked whole-word IPA & mastered audio bundle!
  const manifest = await getStaticManifest();
  const entry = manifest && manifest.entries && manifest.entries[key];
  if (entry) {
    const res = {
      ok: true,
      word: entry.word,
      full_ipa: entry.full_ipa || '',
      zh: entry.zh || '',
      parts: entry.parts || []
    };
    PHONICS_ANALYZE_CACHE.set(key, res);
    return res;
  }
  return null;
}

async function loadCrashBundle(word, partTexts) {
  const key = `${(word || '').toLowerCase()}|${partTexts.join(',')}`;
  if (CRASH_AUDIO_CACHE.has(key)) {
    return CRASH_AUDIO_CACHE.get(key);
  }

  if (localApiAvailable) {
    try {
      const url = `/api/crash_audio?word=${encodeURIComponent(word)}&parts=${encodeURIComponent(partTexts.join(','))}`;
      const resp = await fetch(url);
      if (resp.ok) {
        let timings = [];
        try {
          const hdr = resp.headers.get('X-Crash-Timings');
          if (hdr) timings = JSON.parse(hdr);
        } catch {}
        const blob = await resp.blob();
        const blobUrl = URL.createObjectURL(blob);
        const bundle = { blobUrl, timings };
        CRASH_AUDIO_CACHE.set(key, bundle);
        return bundle;
      }
      localApiAvailable = false;
    } catch {
      localApiAvailable = false;
    }
  }

  const manifest = await getStaticManifest();
  const entry = manifest && manifest.entries && manifest.entries[key];
  if (entry && entry.crash_audio) {
    const src = await loadChunkBlobUrl(`./assets/phonics/${entry.crash_audio}`);
    const bundle = { blobUrl: src, timings: entry.timings || [] };
    CRASH_AUDIO_CACHE.set(key, bundle);
    return bundle;
  }
  throw new Error('crash_audio unavailable');
}

async function loadChunkBlobUrl(url) {
  if (CHUNK_BLOB_CACHE.has(url)) return CHUNK_BLOB_CACHE.get(url);
  const resp = await fetch(url);
  if (!resp.ok) throw new Error('tts failed');
  const blobUrl = URL.createObjectURL(await resp.blob());
  CHUNK_BLOB_CACHE.set(url, blobUrl);
  return blobUrl;
}

async function resolveWordAudioUrl(word) {
  const w = (word || '').toLowerCase().trim();
  if (localApiAvailable) {
    return `/api/ipa_tts?ipa=&text=${encodeURIComponent(w)}&kind=word`;
  }
  const manifest = await getStaticManifest();
  const fn = manifest && manifest.words && manifest.words[w];
  return fn ? `./assets/phonics/${fn}` : null;
}

async function resolveChunkAudioUrl(speakIpa, text) {
  if (localApiAvailable) {
    return `/api/ipa_tts?ipa=${encodeURIComponent(speakIpa)}&text=${encodeURIComponent(text || 'a')}&kind=chunk`;
  }
  const manifest = await getStaticManifest();
  const fn = manifest && manifest.chunks && manifest.chunks[`${speakIpa}|${text}`];
  return fn ? `./assets/phonics/${fn}` : null;
}

// Warm cache in background so car taps & Crash! start with 0ms lag
export function prefetchWordAudio(alignedData) {
  if (!alignedData || !alignedData.word || !Array.isArray(alignedData.parts)) return;
  const partTexts = alignedData.parts.map((p) => p.text);
  loadCrashBundle(alignedData.word, partTexts).catch(() => {});
  resolveWordAudioUrl(alignedData.word).then((u) => { if (u) loadChunkBlobUrl(u).catch(() => {}); });
  for (const p of alignedData.parts) {
    if (p.speak_ipa) {
      resolveChunkAudioUrl(p.speak_ipa, p.text || 'a').then((u) => { if (u) loadChunkBlobUrl(u).catch(() => {}); });
    }
  }
}

export function playWordNatural(word) {
  return new Promise(async (resolve) => {
    stopAllAudio();
    if (!word) {
      resolve();
      return;
    }
    try {
      const url = await resolveWordAudioUrl(word);
      if (!url) throw new Error('no static word audio');
      const src = await loadChunkBlobUrl(url);
      const audio = new Audio(src);
      activeAudioEl = audio;
      const done = () => {
        if (activeAudioEl === audio) activeAudioEl = null;
        resolve();
      };
      audio.onended = done;
      audio.onerror = () => {
        if (activeAudioEl === audio) activeAudioEl = null;
        speak(word, { rate: 0.9, onEnd: resolve });
      };
      await audio.play();
    } catch {
      speak(word, { rate: 0.9, onEnd: resolve });
    }
  });
}

export function playIpaAudio(speakIpa, fallbackText = '', contextWord = '') {
  return new Promise(async (resolve) => {
    stopAllAudio();
    if (!speakIpa) {
      speakPhonicsChunk(fallbackText, contextWord);
      setTimeout(resolve, 350);
      return;
    }
    try {
      const url = await resolveChunkAudioUrl(speakIpa, fallbackText || 'a');
      if (!url) throw new Error('no static chunk audio');
      const src = await loadChunkBlobUrl(url);
      const audio = new Audio(src);
      activeAudioEl = audio;
      let settled = false;
      const done = () => {
        if (settled) return;
        settled = true;
        if (activeAudioEl === audio) activeAudioEl = null;
        resolve();
      };
      audio.onended = done;
      audio.onerror = () => {
        if (!settled) {
          settled = true;
          if (activeAudioEl === audio) activeAudioEl = null;
          speakPhonicsChunk(fallbackText, contextWord);
          setTimeout(resolve, 350);
        }
      };
      await audio.play();
    } catch {
      speakPhonicsChunk(fallbackText, contextWord);
      setTimeout(resolve, 350);
    }
  });
}

// Plays ONE seamless, mastered, gapless Phonics blend + natural full word!
export async function playCrashAudioSequence(alignedParts, fullWord, fullIpa = '', { onStep = null } = {}) {
  stopAllAudio();
  const partTexts = (alignedParts || []).map((p) => p.text).filter(Boolean);
  if (fullWord && partTexts.length) {
    try {
      const bundle = await loadCrashBundle(fullWord, partTexts);
      await new Promise((resolve) => {
        const audio = new Audio(bundle.blobUrl);
        activeAudioEl = audio;
        let settled = false;
        const finish = () => {
          if (settled) return;
          settled = true;
          clearStepTimers();
          if (onStep) onStep(null);
          if (activeAudioEl === audio) activeAudioEl = null;
          resolve();
        };
        audio.onended = finish;
        audio.onerror = finish;
        audio.play().then(() => {
          if (onStep && Array.isArray(bundle.timings)) {
            for (const t of bundle.timings) {
              activeStepTimers.push(setTimeout(() => {
                onStep(t);
              }, Math.max(0, t.startMs || 0)));
            }
          }
        }).catch(finish);
      });
      return;
    } catch {
      // Fallback below if local server crash endpoint unavailable
    }
  }

  for (let i = 0; i < alignedParts.length; i += 1) {
    const p = alignedParts[i];
    if (onStep) onStep({ type: 'part', index: i });
    await playIpaAudio(p.speak_ipa || '', p.text, fullWord);
    await new Promise((r) => setTimeout(r, 60));
  }
  await new Promise((r) => setTimeout(r, 120));
  if (onStep) onStep({ type: 'word', index: -1 });
  await playWordNatural(fullWord);
  if (onStep) onStep(null);
}

export function speakPhonicsChunk(chunk, contextWord = '') {
  const phonetic = toPhonicsSpeakText(chunk, contextWord);
  speak(phonetic, { rate: 0.78, pitch: 1.05 });
}

// Speaks each chunk using natural Phonics pronunciation, then crashes into the full word!
export function speakCrashSequence(parts, fullWord, onStep = null) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const items = [
    ...parts.map((p) => ({ text: toPhonicsSpeakText(p, fullWord), isFull: false })),
    { text: fullWord, isFull: true }
  ];
  let idx = 0;

  const next = () => {
    if (idx >= items.length) {
      if (onStep) onStep(-1);
      return;
    }
    const cur = items[idx];
    if (onStep) onStep(idx);
    const u = new SpeechSynthesisUtterance(cur.text);
    u.lang = 'en-US';
    u.rate = cur.isFull ? 0.9 : 0.78;
    u.pitch = cur.isFull ? 1.1 : 1.04;
    const voice = pickEnglishVoice();
    if (voice) u.voice = voice;
    u.onend = () => {
      idx += 1;
      setTimeout(next, cur.isFull ? 0 : 210);
    };
    window.speechSynthesis.speak(u);
  };
  next();
}
