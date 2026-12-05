#!/usr/bin/env python3
"""Local server for StorySeed Studio:
- Static web app
- POST /api/ocr              (offline macOS Vision handwriting OCR)
- GET  /api/phonics_analyze  (whole-word Oxford Dictionary IPA -> exact chunk IPA alignment)
- GET  /api/ipa_tts          (offline Apple Neural Voice exact IPA WAV synthesis, cached)
"""
import base64
import io
import json
import math
import os
import re
import struct
import subprocess
import tempfile
import wave
from collections import OrderedDict
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse

ROOT = os.path.dirname(os.path.abspath(__file__))
OCR_BIN = os.path.join(ROOT, 'mac_ocr')
PHONICS_BIN = os.path.join(ROOT, 'mac_phonics')

# In-memory LRU caches for instant repeat lookups & audio playback
LOOKUP_CACHE = {}
AUDIO_CACHE = OrderedDict()
MAX_AUDIO_CACHE = 400
CRASH_AUDIO_CACHE = OrderedDict()
MAX_CRASH_CACHE = 200

# Multi-char IPA tokens ordered longest-first (keep 'r' separate so syllables like sa-fa-ri & straw-ber-ry split cleanly!)
IPA_MULTI = [
    'tʃ', 'dʒ', 'eɪ', 'aɪ', 'ʌɪ', 'ɔɪ', 'aʊ', 'oʊ', 'əʊ',
    'ɪə', 'eə', 'ʊə', 'iː', 'ɑː', 'ɔː', 'uː', 'ɜː'
]
IPA_VOWELS = set([
    'eɪ', 'aɪ', 'ʌɪ', 'ɔɪ', 'aʊ', 'oʊ', 'əʊ', 'ɪə', 'eə', 'ʊə',
    'iː', 'ɑː', 'ɔː', 'uː', 'ɜː',
    'i', 'ɪ', 'e', 'ɛ', 'æ', 'ɑ', 'ɒ', 'ɔ', 'ʊ', 'u', 'ʌ', 'ə', 'ɝ', 'ɚ', 'a'
])
CONTINUOUS_CONS = set(['s', 'z', 'f', 'v', 'ʃ', 'ʒ', 'θ', 'ð', 'm', 'n', 'ŋ', 'l', 'r'])

# Compatible IPA phonemes for English graphemes (used by whole-word DP aligner)
GRAPHEME_TO_IPA = {
    'sh': {'ʃ'}, 'ch': {'tʃ', 'k', 'ʃ'}, 'th': {'θ', 'ð'}, 'wh': {'w', 'h'},
    'ph': {'f'}, 'ck': {'k'}, 'ng': {'ŋ', 'n', 'ɡ'}, 'qu': {'k', 'w'},
    'dge': {'dʒ'}, 'ge': {'dʒ', 'ɡ'}, 'ce': {'s', 'ʃ'}, 'ti': {'t', 'ɪ', 'ʃ', 'aɪ'},
    'tion': {'ʃ', 'ə', 'n'}, 'sion': {'ʒ', 'ʃ', 'ə', 'n'}, 'ture': {'tʃ', 'ə', 'r'},
    'ay': {'eɪ', 'ɛ', 'aɪ'}, 'ai': {'eɪ', 'ɛ', 'ɪ'}, 'ey': {'eɪ', 'i', 'iː'},
    'ee': {'iː', 'i', 'ɪ'}, 'ea': {'iː', 'i', 'ɛ', 'eɪ'}, 'ie': {'iː', 'i', 'aɪ', 'ɪ'},
    'oa': {'oʊ', 'əʊ', 'ɔː'}, 'ow': {'oʊ', 'əʊ', 'aʊ'}, 'ou': {'aʊ', 'uː', 'ʌ', 'oʊ', 'ə'},
    'oo': {'uː', 'u', 'ʊ', 'ʌ'}, 'oi': {'ɔɪ'}, 'oy': {'ɔɪ'}, 'au': {'ɔː', 'ɔ', 'ɑ'}, 'aw': {'ɔː', 'ɔ', 'ɑ'},
    'ar': {'ɑ', 'ɑː', 'ə', 'r'}, 'er': {'ə', 'ɛ', 'ɜː', 'r'}, 'ir': {'ə', 'ɪ', 'ɜː', 'r'},
    'ur': {'ə', 'ʊ', 'ɜː', 'r'}, 'or': {'ɔ', 'ɔː', 'ə', 'r'}, 'igh': {'aɪ'},
    'a': {'æ', 'eɪ', 'ɑ', 'ɑː', 'ɔ', 'ɔː', 'ə', 'ɪ', 'ɛ'},
    'e': {'ɛ', 'iː', 'i', 'ɪ', 'ə', 'eɪ'},
    'i': {'ɪ', 'aɪ', 'i', 'iː', 'ə'},
    'o': {'ɑ', 'ɒ', 'oʊ', 'əʊ', 'ɔ', 'ɔː', 'ʌ', 'ə', 'uː', 'ʊ'},
    'u': {'ʌ', 'uː', 'u', 'ʊ', 'ə', 'j'},
    'y': {'j', 'i', 'iː', 'ɪ', 'aɪ'},
    'b': {'b'}, 'c': {'k', 's', 'ʃ', 'tʃ'}, 'd': {'d', 'dʒ', 't'}, 'f': {'f', 'v'},
    'g': {'ɡ', 'g', 'dʒ'}, 'h': {'h'}, 'j': {'dʒ'}, 'k': {'k'}, 'l': {'l', 'ə'},
    'm': {'m'}, 'n': {'n', 'ŋ'}, 'p': {'p'}, 'q': {'k'}, 'r': {'r', 'ər', 'ɑr', 'ɔr', 'ɛr'},
    's': {'s', 'z', 'ʃ', 'ʒ'}, 't': {'t', 'd', 'ʃ', 'tʃ'}, 'v': {'v'}, 'w': {'w'},
    'x': {'k', 's', 'ɡ', 'z'}, 'z': {'z', 's'}
}


def tokenize_ipa(ipa_str):
    s = (ipa_str or '').strip()
    # Remove stress marks, parentheses around optional schwas (keep the schwa), spaces
    s = s.replace('ˈ', '').replace('ˌ', '').replace('(', '').replace(')', '').replace(' ', '')
    s = s.replace('g', 'ɡ')
    tokens = []
    i = 0
    while i < len(s):
        matched = None
        for m in IPA_MULTI:
            if s.startswith(m, i):
                matched = m
                break
        if matched:
            tokens.append(matched)
            i += len(matched)
        else:
            ch = s[i]
            if ch not in {'/', '[', ']', '.', ',', ';', '-', 'ː'}:
                tokens.append(ch)
            i += 1
    return tokens


def oxford_lookup(word):
    w = re.sub(r'[^a-z]', '', (word or '').lower())
    if not w:
        return None
    if w in LOOKUP_CACHE:
        return LOOKUP_CACHE[w]
    if not os.path.exists(PHONICS_BIN):
        return None
    try:
        proc = subprocess.run([PHONICS_BIN, 'lookup', w], capture_output=True, text=True, timeout=5)
        if proc.returncode == 0 and proc.stdout.strip():
            data = json.loads(proc.stdout.strip())
            LOOKUP_CACHE[w] = data
            return data
    except Exception:
        pass
    return None


def normalize_oxford_ipa_to_us(raw_ipa, word='', ipa_br=''):
    """Normalize Oxford English-Chinese IPA quirks into clean US Apple-compatible IPA."""
    s = (raw_ipa or '').strip()
    if not s:
        return ''
    # Take first pronunciation variant before '/' or ' or '
    s = re.split(r'\s+or\s+|/', s)[0].strip()

    # Sanitize BrE-only IPA symbols that confuse US English AVSpeechSynthesizer (e.g., butterfly flʌɪ -> flaɪ!)
    s = s.replace('ʌɪ', 'aɪ')
    s = s.replace('əʊ', 'oʊ')
    s = s.replace('ɒ', 'ɑ')
    s = s.replace('ɛː', 'ɛr')

    # Oxford AmE writes stressed STRUT /ʌ/ as 'ə' (e.g., running ˈrənɪŋ, butterfly ˈbədərˌflaɪ, jump dʒəmp)
    # Restore stressed 'ə' -> 'ʌ' when NOT followed by 'r', so chunks sound like /bʌt/, /rʌn/, /sʌn/, /dʒʌmp/!
    if 'ˈ' in s or 'ˌ' in s:
        s = re.sub(r'([ˈˌ][^ˈˌaeiouæɛɪɑɔʊʌə]*)ə(?!r)', r'\1ʌ', s)
    elif 'ʌ' in (ipa_br or '') and 'ə' in s and 'ər' not in s:
        s = s.replace('ə', 'ʌ', 1)

    return s


def derive_whole_word_ipa(word):
    """Get exact IPA of the COMPLETE word (handling inflections like -s, -ing, -ed)."""
    w = re.sub(r'[^a-z]', '', (word or '').lower())
    info = oxford_lookup(w) or {}
    head = (info.get('headword') or '').lower().strip()
    ipa_am = (info.get('ipaAmE') or '').strip()
    ipa_br = (info.get('ipaBrE') or '').strip()
    zh = (info.get('zh') or '').strip()

    # Always prefer AmE (keeps rhotic 'r' and standard US diphthongs like /aɪ/ in butterfly!),
    # and simply de-flap tapped 'd' -> 't' when word spells 't' (and no 'd') and BrE has 't'!
    raw_ipa = ipa_am or ipa_br
    if ipa_am and ipa_br and 't' in w and 'd' not in w and 'd' in ipa_am and 't' in ipa_br:
        raw_ipa = re.sub(r'd(?!ʒ)', 't', ipa_am)

    raw_ipa = normalize_oxford_ipa_to_us(raw_ipa, word=w, ipa_br=ipa_br)
    if not raw_ipa:
        return '', zh

    # Apply exact inflection phonemes when Oxford returned the base lemma!
    if head and head != w:
        toks = tokenize_ipa(raw_ipa)
        last = toks[-1] if toks else ''
        if w.endswith('s') and not head.endswith('s'):
            if last in {'s', 'z', 'ʃ', 'ʒ', 'tʃ', 'dʒ'}:
                raw_ipa += 'ɪz'
            elif last in {'p', 't', 'k', 'f', 'θ'}:
                raw_ipa += 's'
            else:
                raw_ipa += 'z'
        elif w.endswith('ing') and not head.endswith('ing'):
            raw_ipa += 'ɪŋ'
        elif w.endswith('ed') and not head.endswith('ed'):
            if last in {'t', 'd'}:
                raw_ipa += 'ɪd'
            elif last in {'p', 'k', 'f', 's', 'ʃ', 'tʃ', 'θ'}:
                raw_ipa += 't'
            else:
                raw_ipa += 'd'

    return raw_ipa, zh


def expected_phonemes_for_chunk(chunk):
    """Build set of IPA phonemes compatible with this spelling chunk."""
    c = chunk.lower()
    allowed = set()
    i = 0
    while i < len(c):
        hit = None
        for ln in (4, 3, 2):
            sub = c[i:i + ln]
            if sub in GRAPHEME_TO_IPA:
                hit = sub
                break
        if hit:
            allowed |= GRAPHEME_TO_IPA[hit]
            i += len(hit)
        else:
            allowed |= GRAPHEME_TO_IPA.get(c[i], set())
            i += 1
    return allowed


def estimate_phoneme_count(chunk):
    c = chunk.lower()
    # Rough count of expected phonemes for a spelling chunk (silent e reduces by 1)
    c_adj = re.sub(r'(sh|ch|th|wh|ph|ck|ng|qu|ay|ai|ee|ea|oa|oo|ow|ou|oi|oy|au|aw|tion|sion)', 'X', c)
    c_adj = re.sub(r'([a-z])\1', r'\1', c_adj)
    if len(c_adj) >= 3 and c_adj.endswith('e') and not c_adj.endswith('le'):
        c_adj = c_adj[:-1]
    return max(1, len(c_adj))


def chunk_slice_cost(chunk, p_slice):
    if not p_slice:
        return 50.0
    allowed = expected_phonemes_for_chunk(chunk)
    chunk_has_vowel = bool(re.search(r'[aeiouy]', chunk.lower()))
    slice_has_vowel = any(p in IPA_VOWELS for p in p_slice)

    cost = 0.0
    for p in p_slice:
        if p in allowed:
            cost += 0.0
        elif p == 'ə' and chunk_has_vowel:
            cost += 0.5
        elif p == 'ɪ' and chunk_has_vowel:
            cost += 1.0
        else:
            cost += 4.5

    # Strong structural constraints:
    # - A consonant-only chunk (like 'pl', 'sh', 's') must NOT steal a vowel phoneme!
    if not chunk_has_vowel and slice_has_vowel:
        cost += 14.0
    # - A vowel-bearing chunk (like 'ay', 'ark', 'lage', 'ti') strongly wants a vowel phoneme
    #   (except syllabic -le/-les like 'ble', 'ple', 'gle' which may be ['b', 'l'])!
    is_syllabic_le = bool(re.match(r'^[bcdfghjklmnpqrstvwxz]+les?$', chunk.lower())) and ('l' in p_slice)
    if chunk_has_vowel and not slice_has_vowel and not is_syllabic_le:
        cost += 12.0

    # Length proximity penalty
    est = estimate_phoneme_count(chunk)
    cost += abs(len(p_slice) - est) * 0.9
    return cost


def make_speak_ipa(ipa_tokens, chunk_text=''):
    """Turn a chunk's aligned IPA tokens into crisp speakable IPA for Apple AVSpeechSynthesizer."""
    joined = ''.join(ipa_tokens)
    if not joined:
        return ''
    has_vowel = any(t in IPA_VOWELS for t in ipa_tokens)
    if has_vowel:
        return joined
    # Syllabic -le ending like ['b', 'l'] for 'ble' -> speak 'bəl'
    if re.match(r'^[bcdfghjklmnpqrstvwxz]+les?$', (chunk_text or '').lower()) and 'l' in ipa_tokens:
        idx_l = ipa_tokens.index('l')
        return ''.join(ipa_tokens[:idx_l]) + 'ə' + ''.join(ipa_tokens[idx_l:])
    # Voiced 'z' holds best with IPA length mark 'zː'
    if len(ipa_tokens) == 1 and ipa_tokens[0] == 'z':
        return 'zː'
    # Pure continuous consonant sound (sh, s, f, m, n, l, r): speak pure sound!
    if len(ipa_tokens) == 1 and ipa_tokens[0] in CONTINUOUS_CONS:
        return joined
    # Stop consonant or consonant blend (pl, tr, br, k, p, t, d, g): add tiny schwa ə so Apple neural voice articulates clearly!
    return joined + 'ə'


def align_chunks_to_whole_word(word, chunks):
    raw_ipa, zh = derive_whole_word_ipa(word)
    tokens = tokenize_ipa(raw_ipa)
    k = len(chunks)
    m = len(tokens)

    if not tokens or k == 0 or m < k:
        # Fallback if word isn't in dictionary
        return {
            'word': word,
            'full_ipa': raw_ipa,
            'zh': zh,
            'parts': [{'text': c, 'ipa': '', 'speak_ipa': ''} for c in chunks]
        }

    # Dynamic programming: partition m phonemes into k contiguous non-empty slices
    INF = 1e9
    dp = [[INF] * (m + 1) for _ in range(k + 1)]
    back = [[0] * (m + 1) for _ in range(k + 1)]
    dp[0][0] = 0.0

    for i in range(1, k + 1):
        chunk = chunks[i - 1]
        for j in range(i, m - (k - i) + 1):
            for prev_j in range(i - 1, j):
                if dp[i - 1][prev_j] >= INF:
                    continue
                c = dp[i - 1][prev_j] + chunk_slice_cost(chunk, tokens[prev_j:j])
                if c < dp[i][j]:
                    dp[i][j] = c
                    back[i][j] = prev_j

    # Reconstruct optimal phoneme slices
    slices = [[] for _ in range(k)]
    cur_j = m
    for i in range(k, 0, -1):
        prev_j = back[i][cur_j]
        slices[i - 1] = list(tokens[prev_j:cur_j])
        cur_j = prev_j

    # Double-consonant phonics polish (e.g., run+ning, gog+gles, let+tuce, but+ter, rab+bit, ber+ry):
    # Share the boundary consonant in BOTH directions so each syllable sounds complete when tapped alone!
    for i in range(k - 1):
        c_left = chunks[i].lower()
        c_right = chunks[i + 1].lower()
        if c_left and c_right and c_left[-1] == c_right[0] and c_left[-1] not in 'aeiouy':
            if slices[i + 1] and slices[i + 1][0] not in IPA_VOWELS:
                if not slices[i] or slices[i][-1] != slices[i + 1][0]:
                    slices[i].append(slices[i + 1][0])
            elif slices[i] and slices[i][-1] not in IPA_VOWELS:
                if not slices[i + 1] or slices[i + 1][0] != slices[i][-1]:
                    slices[i + 1].insert(0, slices[i][-1])

    parts_out = []
    for c, sl in zip(chunks, slices):
        disp = ''.join(sl)
        spk = make_speak_ipa(sl, chunk_text=c)
        parts_out.append({
            'text': c,
            'ipa': disp,
            'speak_ipa': spk
        })

    return {
        'word': word,
        'full_ipa': re.sub(r'[()]', '', raw_ipa),
        'zh': zh,
        'parts': parts_out
    }


def decode_wav_pcm(wav_bytes):
    with wave.open(io.BytesIO(wav_bytes), 'rb') as w:
        sr = w.getframerate()
        n = w.getnframes()
        samples = list(struct.unpack('<' + 'h' * n, w.readframes(n)))
    return samples, sr


def encode_wav_pcm(samples, sr=22050):
    buf = io.BytesIO()
    with wave.open(buf, 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(sr)
        clamped = [max(-32767, min(32767, int(s))) for s in samples]
        w.writeframes(struct.pack('<' + 'h' * len(clamped), *clamped))
    return buf.getvalue()


def classify_chunk_kind(ipa, kind):
    if kind == 'word' or not ipa:
        return 'word'
    tokens = tokenize_ipa(ipa)
    has_vowel = any(t in IPA_VOWELS for t in tokens)
    if not has_vowel:
        return 'fricative'
    # Schwa-assisted consonant onset/blend like 'plə', 'brə', 'kə' (starts with cons, ends with bare 'ə')
    if len(tokens) >= 2 and tokens[-1] == 'ə' and all(t not in IPA_VOWELS for t in tokens[:-1]):
        return 'schwa_assist'
    return 'syllable'


def pick_tts_rate(chunk_type):
    if chunk_type == 'word':
        return 0.46
    if chunk_type == 'schwa_assist':
        return 0.52
    if chunk_type == 'fricative':
        return 0.45
    return 0.49


def polish_pcm_samples(samples, sr=22050, chunk_type='syllable'):
    if not samples:
        return samples
    peak = max(abs(s) for s in samples) or 1
    # Gate leading & trailing dead air while keeping quiet fricatives intact
    gate = max(140, min(360, int(peak * 0.025)))
    non_sil = [i for i, s in enumerate(samples) if abs(s) > gate]
    if not non_sil:
        return samples

    pad_lead = int(sr * 0.008)
    pad_tail = int(sr * 0.014)
    start = max(0, non_sil[0] - pad_lead)
    end = min(len(samples), non_sil[-1] + pad_tail)
    trimmed = [float(s) for s in samples[start:end]]

    # Trim lingering "-uhhhh" tail on schwa-assisted consonant releases (e.g., plə, brə)
    if chunk_type == 'schwa_assist':
        max_len = int(sr * 0.25)
        if len(trimmed) > max_len:
            trimmed = trimmed[:max_len]

    # Normalize loudness cleanly so quiet fricatives (z/s/sh) balance with vowels
    active_sq = [s * s for s in trimmed if abs(s) > gate]
    rms = math.sqrt(sum(active_sq) / max(1, len(active_sq)))
    target_rms = 2800.0 if chunk_type == 'fricative' else 4100.0
    max_gain = 2.6 if chunk_type == 'fricative' else 1.55
    min_gain = 0.72
    gain = max(min_gain, min(max_gain, target_rms / max(120.0, rms)))
    trimmed = [s * gain for s in trimmed]

    # Soft ceiling limiter at 24500 to prevent harsh digital clipping
    cur_peak = max(abs(s) for s in trimmed) or 1.0
    if cur_peak > 24500.0:
        scale = 24500.0 / cur_peak
        trimmed = [s * scale for s in trimmed]

    # Smooth cosine fade-in (8ms) and fade-out (16ms, or 75ms for crisp schwa taper)
    fade_in = min(len(trimmed) // 3, int(sr * 0.008))
    fade_out_ms = 0.075 if chunk_type == 'schwa_assist' else 0.016
    fade_out = min(len(trimmed) // 2, int(sr * fade_out_ms))
    for i in range(fade_in):
        w = 0.5 * (1.0 - math.cos(math.pi * i / max(1, fade_in)))
        trimmed[i] *= w
    for i in range(fade_out):
        w = 0.5 * (1.0 + math.cos(math.pi * (i + 1) / max(1, fade_out)))
        trimmed[len(trimmed) - fade_out + i] *= w

    return [max(-32767, min(32767, int(round(s)))) for s in trimmed]


def get_polished_pcm(ipa, text, kind='chunk'):
    chunk_type = classify_chunk_kind(ipa, kind)
    eff_ipa = '' if chunk_type == 'word' else ipa
    rate = pick_tts_rate(chunk_type)
    cache_key = f'{eff_ipa}|{text}|{chunk_type}'
    if cache_key in AUDIO_CACHE:
        AUDIO_CACHE.move_to_end(cache_key)
        wav_bytes = AUDIO_CACHE[cache_key]
        return decode_wav_pcm(wav_bytes), wav_bytes

    if not os.path.exists(PHONICS_BIN):
        return ([], 22050), None

    tmp_wav = None
    try:
        with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as tf:
            tmp_wav = tf.name
        proc = subprocess.run(
            [PHONICS_BIN, 'speak', eff_ipa, text or 'a', tmp_wav, f'{rate:.2f}'],
            capture_output=True,
            text=True,
            timeout=10
        )
        if proc.returncode != 0 or not os.path.exists(tmp_wav):
            return ([], 22050), None
        with open(tmp_wav, 'rb') as f:
            raw_wav = f.read()
        if len(raw_wav) < 100:
            return ([], 22050), None
        samples, sr = decode_wav_pcm(raw_wav)
        polished = polish_pcm_samples(samples, sr=sr, chunk_type=chunk_type)
        wav_bytes = encode_wav_pcm(polished, sr=sr)
        AUDIO_CACHE[cache_key] = wav_bytes
        if len(AUDIO_CACHE) > MAX_AUDIO_CACHE:
            AUDIO_CACHE.popitem(last=False)
        return (polished, sr), wav_bytes
    except Exception:
        return ([], 22050), None
    finally:
        if tmp_wav and os.path.exists(tmp_wav):
            try:
                os.remove(tmp_wav)
            except OSError:
                pass


def synthesize_ipa_wav(ipa, text, kind='chunk'):
    _, wav_bytes = get_polished_pcm(ipa, text, kind=kind)
    return wav_bytes


def synthesize_crash_wav(word, chunks):
    cache_key = f"{word.lower()}|{','.join(chunks)}"
    if cache_key in CRASH_AUDIO_CACHE:
        CRASH_AUDIO_CACHE.move_to_end(cache_key)
        return CRASH_AUDIO_CACHE[cache_key]

    aligned = align_chunks_to_whole_word(word, chunks)
    parts = aligned.get('parts') or [{'text': c, 'speak_ipa': ''} for c in chunks]
    sr = 22050
    lead_sil = [0] * int(sr * 0.015)
    inter_gap = [0] * int(sr * 0.240)   # Clear, unhurried 240ms pause between Phonics parts
    pre_word_gap = [0] * int(sr * 0.340) # Comfortable 340ms beat before landing the full word!
    tail_sil = [0] * int(sr * 0.025)

    out_pcm = list(lead_sil)
    timings = []

    for idx, p in enumerate(parts):
        (pcm, psr), _ = get_polished_pcm(p.get('speak_ipa') or '', p.get('text') or '', kind='chunk')
        if not pcm:
            continue
        sr = psr
        start_ms = round(len(out_pcm) * 1000.0 / sr)
        out_pcm.extend(pcm)
        end_ms = round(len(out_pcm) * 1000.0 / sr)
        timings.append({'type': 'part', 'index': idx, 'startMs': start_ms, 'endMs': end_ms})
        if idx < len(parts) - 1:
            out_pcm.extend(inter_gap)

    out_pcm.extend(pre_word_gap)
    # Always speak full English words cleanly in natural voice mode (not forced diphone IPA)
    word_kind = 'word' if aligned.get('full_ipa') else 'chunk'
    (word_pcm, wsr), _ = get_polished_pcm('', word, kind=word_kind)
    if word_pcm:
        sr = wsr
        start_ms = round(len(out_pcm) * 1000.0 / sr)
        out_pcm.extend(word_pcm)
        end_ms = round(len(out_pcm) * 1000.0 / sr)
        timings.append({'type': 'word', 'index': -1, 'startMs': start_ms, 'endMs': end_ms})

    out_pcm.extend(tail_sil)
    if len(out_pcm) <= len(lead_sil) + len(pre_word_gap) + len(tail_sil):
        return None, None

    wav_bytes = encode_wav_pcm(out_pcm, sr=sr)
    result = (wav_bytes, timings)
    CRASH_AUDIO_CACHE[cache_key] = result
    if len(CRASH_AUDIO_CACHE) > MAX_CRASH_CACHE:
        CRASH_AUDIO_CACHE.popitem(last=False)
    return result


class StudioHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')
        super().end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)

        if parsed.path == '/api/phonics_analyze':
            qs = parse_qs(parsed.query)
            word = (qs.get('word', [''])[0] or '').strip().lower()
            parts_raw = (qs.get('parts', [''])[0] or '').strip()
            chunks = [p.strip() for p in parts_raw.split(',') if p.strip()]
            if not word or not chunks:
                self._send_json(400, {'ok': False, 'error': 'Missing word or parts'})
                return
            result = align_chunks_to_whole_word(word, chunks)
            self._send_json(200, {'ok': True, **result})
            return

        if parsed.path == '/api/ipa_tts':
            qs = parse_qs(parsed.query)
            ipa = (qs.get('ipa', [''])[0] or '').strip()
            text = (qs.get('text', [''])[0] or '').strip()
            kind = (qs.get('kind', ['chunk'])[0] or 'chunk').strip()
            if not ipa and not text:
                self.send_error(400, 'Missing ipa or text')
                return
            wav_bytes = synthesize_ipa_wav(ipa, text, kind=kind)
            if not wav_bytes:
                self.send_error(500, 'TTS synthesis failed')
                return
            self.send_response(200)
            self.send_header('Content-Type', 'audio/wav')
            self.send_header('Content-Length', str(len(wav_bytes)))
            self.end_headers()
            self.wfile.write(wav_bytes)
            return

        if parsed.path == '/api/crash_audio':
            qs = parse_qs(parsed.query)
            word = (qs.get('word', [''])[0] or '').strip().lower()
            parts_raw = (qs.get('parts', [''])[0] or '').strip()
            chunks = [p.strip() for p in parts_raw.split(',') if p.strip()]
            if not word or not chunks:
                self.send_error(400, 'Missing word or parts')
                return
            wav_bytes, timings = synthesize_crash_wav(word, chunks)
            if not wav_bytes:
                self.send_error(500, 'Crash audio synthesis failed')
                return
            self.send_response(200)
            self.send_header('Content-Type', 'audio/wav')
            self.send_header('Content-Length', str(len(wav_bytes)))
            self.send_header('X-Crash-Timings', json.dumps(timings))
            self.send_header('Access-Control-Expose-Headers', 'X-Crash-Timings')
            self.end_headers()
            self.wfile.write(wav_bytes)
            return

        super().do_GET()

    def do_POST(self):
        if self.path != '/api/ocr':
            self.send_error(404, 'Not Found')
            return

        length = int(self.headers.get('Content-Length', 0))
        if length <= 0 or length > 20 * 1024 * 1024:
            self._send_json(400, {'ok': False, 'error': 'Invalid image size'})
            return

        raw = self.rfile.read(length)
        content_type = self.headers.get('Content-Type', '')

        img_bytes = None
        if 'application/json' in content_type:
            try:
                payload = json.loads(raw.decode('utf-8'))
                data_url = payload.get('image', '')
                if ',' in data_url:
                    data_url = data_url.split(',', 1)[1]
                img_bytes = base64.b64decode(data_url)
            except Exception as exc:
                self._send_json(400, {'ok': False, 'error': f'Bad JSON image: {exc}'})
                return
        else:
            img_bytes = raw

        if not os.path.exists(OCR_BIN):
            self._send_json(500, {'ok': False, 'error': 'OCR engine not compiled'})
            return

        tmp_path = None
        try:
            with tempfile.NamedTemporaryFile(suffix='.png', delete=False) as tf:
                tf.write(img_bytes)
                tmp_path = tf.name

            proc = subprocess.run(
                [OCR_BIN, tmp_path],
                capture_output=True,
                text=True,
                timeout=20
            )
            if proc.returncode != 0:
                self._send_json(500, {'ok': False, 'error': proc.stderr.strip() or 'OCR failed'})
                return

            recognized = ' '.join(proc.stdout.strip().split())
            self._send_json(200, {'ok': True, 'text': recognized})
        except Exception as exc:
            self._send_json(500, {'ok': False, 'error': str(exc)})
        finally:
            if tmp_path and os.path.exists(tmp_path):
                try:
                    os.remove(tmp_path)
                except OSError:
                    pass

    def _send_json(self, status, data):
        body = json.dumps(data, ensure_ascii=False).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(body)))
        self.end_headers()
        self.wfile.write(body)


if __name__ == '__main__':
    port = int(os.environ.get('PORT', '8765'))
    server = ThreadingHTTPServer(('0.0.0.0', port), StudioHandler)
    print(f'StorySeed Studio running at http://localhost:{port}/ (Vision OCR + Whole-Word IPA Phonics)', flush=True)
    server.serve_forever()
