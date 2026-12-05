// ============================================================================
// Phonics Word Splitter Algorithm — Splits any English word into 2+ chunks
// following elementary Phonics rules (Compound, Prefix/Suffix, VC/CV, V/CV,
// Vowel Teams, Digraphs/Blends, and Onset + Rime!)
// ============================================================================

const CURATED_PHONICS = {
  shark: { parts: ['sh', 'ark'], rule: 'Digraph "sh" + R-controlled "ark"', zh: '字母组合 sh + 元音组合 ark' },
  plays: { parts: ['pl', 'ay', 's'], rule: 'Blend "pl" + Vowel Team "ay" + suffix "s"', zh: '辅音连缀 pl + 元音组合 ay + 词尾 s' },
  running: { parts: ['run', 'ning'], rule: 'Base word "run" + doubled suffix "ning"', zh: '词根 run + 双写尾字母 ning' },
  cartilage: { parts: ['car', 'ti', 'lage'], rule: '3-syllable science word: car + ti + lage', zh: '三音节科学词拆解：car + ti + lage' },
  snowboard: { parts: ['snow', 'board'], rule: 'Compound word: snow + board', zh: '复合词：snow（雪）+ board（板）' },
  acrobat: { parts: ['ac', 'ro', 'bat'], rule: '3 parts + little word "bat" inside!', zh: '三音节拆分，末尾藏着小词 bat！' },
  goggles: { parts: ['gog', 'gles'], rule: 'Double consonant split + "-gles"', zh: '双辅音拆分：gog + gles' },
  lettuce: { parts: ['let', 'tuce'], rule: 'Double consonant VC/CV split: let + tuce', zh: '双辅音拆分：let + tuce' },
  butterfly: { parts: ['but', 'ter', 'fly'], rule: 'Compound + VC/CV: but + ter + fly', zh: '复合词拆解：but + ter + fly' },
  rainbow: { parts: ['rain', 'bow'], rule: 'Compound word: rain + bow', zh: '复合词：rain（雨）+ bow（弓）' },
  playground: { parts: ['play', 'ground'], rule: 'Compound word: play + ground', zh: '复合词：play + ground' },
  cupcake: { parts: ['cup', 'cake'], rule: 'Compound word: cup + cake', zh: '复合词：cup + cake' },
  watermelon: { parts: ['wa', 'ter', 'mel', 'on'], rule: 'Compound word: wa-ter + mel-on', zh: '4音节复合词：wa + ter + mel + on' },
  dinosaur: { parts: ['di', 'no', 'saur'], rule: '3 syllables: di + no + saur', zh: '三音节词：di + no + saur' },
  elephant: { parts: ['el', 'e', 'phant'], rule: '3 syllables + "ph" digraph: el + e + phant', zh: '三音节 + ph 组合：el + e + phant' },
  mountain: { parts: ['moun', 'tain'], rule: 'Vowel teams "ou" & "ai": moun + tain', zh: '元音组合拆分：moun + tain' },
  vegetable: { parts: ['vege', 'ta', 'ble'], rule: '3 syllables ending in "-ble" (silent e in vege)', zh: '三音节词，结尾 -ble' },
  strawberry: { parts: ['straw', 'ber', 'ry'], rule: 'Compound + VC/CV: straw + ber + ry', zh: '复合词：straw + ber + ry' },
  chocolate: { parts: ['choc', 'o', 'late'], rule: '3 parts: choc + o + late', zh: '三部分拆解：choc + o + late' },
  people: { parts: ['peo', 'ple'], rule: 'Consonant-le ending: peo + ple', zh: '辅音+le 结尾：peo + ple' },
  beautiful: { parts: ['beau', 'ti', 'ful'], rule: '3 parts + suffix "-ful"', zh: '三音节 + 后缀 -ful' },
  together: { parts: ['to', 'geth', 'er'], rule: '3 parts + digraph "th" + "-er"', zh: '三音节：to + geth + er' },
  adventure: { parts: ['ad', 'ven', 'ture'], rule: '3 parts ending in "-ture"', zh: '三音节，结尾 -ture' },
  icecream: { parts: ['ice', 'cream'], rule: 'Compound word: ice + cream', zh: '复合词：ice + cream' },
  crunch: { parts: ['cr', 'unch'], rule: 'Blend "cr" + rime "unch" (like lunch!)', zh: '辅音连缀 cr + 韵脚 unch（像 lunch）' },
  fall: { parts: ['f', 'all'], rule: 'Onset "f" + little word "all" inside!', zh: '声母 f + 藏着的小词 all！' },
  rabbit: { parts: ['rab', 'bit'], rule: 'Double consonant VC/CV split: rab + bit', zh: '双辅音拆分：rab + bit' },
  happy: { parts: ['hap', 'py'], rule: 'Double consonant VC/CV split: hap + py', zh: '双辅音拆分：hap + py' },
  swimming: { parts: ['swim', 'ming'], rule: 'Base "swim" + doubled suffix "ming"', zh: '词根 swim + 双写尾字母 ming' },
  jumping: { parts: ['jump', 'ing'], rule: 'Base "jump" + suffix "ing"', zh: '词根 jump + 后缀 ing' },
  tiger: { parts: ['ti', 'ger'], rule: 'Open syllable V/CV: ti + ger', zh: '开音节拆分（V/CV）：ti + ger' },
  monster: { parts: ['mon', 'ster'], rule: 'Keep blend "st" together: mon + ster', zh: '保留辅音连缀 st：mon + ster' },
  unicorn: { parts: ['u', 'ni', 'corn'], rule: '3 syllables: u + ni + corn', zh: '三音节拆分：u + ni + corn' },
  flower: { parts: ['flow', 'er'], rule: 'Vowel team "ow" + "-er": flow + er', zh: '元音组合 ow + er：flow + er' },
  sunflower: { parts: ['sun', 'flow', 'er'], rule: 'Compound word: sun + flow + er', zh: '复合词拆解：sun + flow + er' },
  spider: { parts: ['spi', 'der'], rule: 'Blend "sp" + open syllable: spi + der', zh: '开音节拆分：spi + der' },
  paper: { parts: ['pa', 'per'], rule: 'Open syllable V/CV: pa + per', zh: '开音节拆分：pa + per' },
  water: { parts: ['wa', 'ter'], rule: 'Open syllable V/CV: wa + ter', zh: '开音节拆分：wa + ter' }
};

const COMPOUND_PARTS = [
  'snow', 'rain', 'sun', 'star', 'fire', 'water', 'play', 'book', 'tooth', 'birth',
  'butter', 'dragon', 'super', 'class', 'home', 'foot', 'basket', 'base', 'cup', 'pan',
  'bed', 'bath', 'tree', 'hand', 'back', 'gold', 'moon', 'sea', 'air', 'grand', 'straw',
  'blue', 'black', 'green', 'lady', 'jelly', 'pop', 'note', 'lunch', 'school', 'skate', 'surf'
];

const PREFIXES = ['un', 're', 'pre', 'dis', 'mis', 'over', 'under'];
const SUFFIXES = ['tion', 'sion', 'ment', 'ness', 'less', 'ful', 'able', 'ible', 'ing', 'est', 'ly', 'ed'];

const ONSET_CLUSTERS = [
  'str', 'spr', 'spl', 'scr', 'shr', 'thr', 'squ', 'sch',
  'sh', 'ch', 'th', 'wh', 'ph', 'kn', 'wr', 'qu',
  'bl', 'br', 'cl', 'cr', 'dr', 'fl', 'fr', 'gl', 'gr',
  'pl', 'pr', 'sc', 'sk', 'sl', 'sm', 'sn', 'sp', 'st', 'sw', 'tr', 'tw'
];

const VOWELS = new Set(['a', 'e', 'i', 'o', 'u', 'y']);

function isVowel(ch, idx, word) {
  if (!ch) return false;
  if (ch === 'y') return idx > 0; // y acts as vowel in middle/end (e.g. happy, fly)
  return VOWELS.has(ch);
}

// Count vowel groups (ignoring silent final 'e' when another vowel group exists)
function findVowelGroups(w) {
  const groups = [];
  let i = 0;
  while (i < w.length) {
    if (isVowel(w[i], i, w)) {
      const start = i;
      // Treat 'qu' u as consonant glide, not vowel nucleus
      if (w[i] === 'u' && i > 0 && w[i - 1] === 'q') {
        i++;
        continue;
      }
      while (i < w.length && isVowel(w[i], i, w)) i++;
      groups.push({ start, end: i });
    } else {
      i++;
    }
  }
  // Ignore silent final 'e' if there is an earlier vowel group and not consonant-le
  if (
    groups.length > 1 &&
    w.endsWith('e') &&
    !w.endsWith('ee') &&
    !w.endsWith('le') &&
    groups[groups.length - 1].start === w.length - 1
  ) {
    groups.pop();
  }
  return groups;
}

function splitSingleSyllableOnsetRime(word) {
  // Handle trailing plural/3rd-person 's' on 4+ letter words (like plays -> pl + ay + s, jumps -> j + ump + s)
  let tailS = '';
  let base = word;
  if (word.length >= 4 && word.endsWith('s') && !word.endsWith('ss') && !word.endsWith('us') && !word.endsWith('is')) {
    base = word.slice(0, -1);
    tailS = 's';
  }

  let onset = '';
  for (const cl of ONSET_CLUSTERS) {
    if (base.startsWith(cl) && base.length > cl.length) {
      onset = cl;
      break;
    }
  }
  if (!onset) {
    // Take leading consonants until first vowel
    let i = 0;
    while (i < base.length && !isVowel(base[i], i, base)) i++;
    if (i > 0 && i < base.length) {
      onset = base.slice(0, i);
    }
  }

  if (onset) {
    const rime = base.slice(onset.length);
    const parts = tailS ? [onset, rime, tailS] : [onset, rime];
    return {
      parts,
      rule: tailS
        ? `Blend/Onset "${onset}" + Rime "${rime}" + suffix "${tailS}"`
        : `Onset "${onset}" + Rime "${rime}" (just like sh + ark!)`,
      zh: tailS
        ? `首音 ${onset} + 韵脚 ${rime} + 词尾 ${tailS}`
        : `首音 ${onset} + 韵脚 ${rime}（就像课堂的 sh + ark！）`
    };
  }

  // Starts with vowel (e.g., "ant", "eat", "owl", "ice") -> split vowel nucleus + coda
  const vg = findVowelGroups(base);
  if (vg.length && vg[0].end < base.length) {
    const p1 = base.slice(0, vg[0].end);
    const p2 = base.slice(vg[0].end);
    return {
      parts: tailS ? [p1, p2, tailS] : [p1, p2],
      rule: `Vowel sound "${p1}" + ending "${p2}"`,
      zh: `元音开头 ${p1} + 尾音 ${p2}`
    };
  }

  const mid = Math.max(1, Math.floor(word.length / 2));
  return {
    parts: [word.slice(0, mid), word.slice(mid)],
    rule: 'Split into two sound parts',
    zh: '拆成两个发音部分'
  };
}

function splitSyllables(word) {
  const vg = findVowelGroups(word);
  if (vg.length <= 1) return [word];

  const cuts = [];
  for (let g = 0; g < vg.length - 1; g++) {
    const cStart = vg[g].end;
    const cEnd = vg[g + 1].start;
    const cons = word.slice(cStart, cEnd);

    if (cons.length === 0) {
      // Vowel-vowel hiatus (e.g., li-on, gi-ant)
      cuts.push(cStart);
    } else if (cons.length === 1) {
      // V/CV rule (e.g., ti-ger, ro-bot, mu-sic)
      // Exception: keep 'r' with preceding vowel if r-controlled or 'x' with first syllable
      if (cons === 'x') cuts.push(cEnd);
      else cuts.push(cStart);
    } else if (cons.length === 2) {
      // Keep digraphs/blends together before second vowel if valid onset (except double letters!)
      if (cons[0] === cons[1]) {
        // Double consonant VC/CV: rab-bit, hap-py, kit-ten
        cuts.push(cStart + 1);
      } else if (ONSET_CLUSTERS.includes(cons) && !['st', 'sp', 'sk', 'nt', 'nd', 'mp', 'lt', 'rt'].includes(cons)) {
        cuts.push(cStart);
      } else {
        // VC/CV split: bas-ket, pic-nic, pen-cil, mon-key
        cuts.push(cStart + 1);
      }
    } else {
      // 3+ consonants: keep last 2 together if valid onset cluster (e.g., mon-ster, ex-plore)
      const last2 = cons.slice(-2);
      if (ONSET_CLUSTERS.includes(last2)) {
        cuts.push(cEnd - 2);
      } else {
        cuts.push(cStart + 1);
      }
    }
  }

  // Special Consonant-le adjustment (e.g., ap-ple, ta-ble, lit-tle, bub-ble)
  if (word.length >= 4 && /[^aeiouy]le$/.test(word)) {
    const cleCut = word.length - 3;
    if (cuts.length && Math.abs(cuts[cuts.length - 1] - cleCut) <= 1) {
      cuts[cuts.length - 1] = cleCut;
    }
  }

  const out = [];
  let prev = 0;
  for (const cut of cuts) {
    if (cut > prev && cut < word.length) {
      out.push(word.slice(prev, cut));
      prev = cut;
    }
  }
  out.push(word.slice(prev));
  return out.filter(Boolean);
}

export function splitWordByPhonics(rawInput) {
  const clean = (rawInput || '').toLowerCase().replace(/[^a-z]/g, '');
  if (!clean) {
    return { word: '', parts: [], rule: '', zh: '' };
  }
  if (clean.length <= 2) {
    return {
      word: clean,
      parts: clean.split(''),
      rule: 'Short snap word — hear each letter sound!',
      zh: '短高频词，逐个听音！'
    };
  }

  // 1. Curated classroom dictionary exact match
  if (CURATED_PHONICS[clean]) {
    return { word: clean, ...CURATED_PHONICS[clean] };
  }

  // 2. Compound word check (e.g., sunflower, toothbrush, dragonfly, bedroom)
  for (const left of COMPOUND_PARTS) {
    if (clean.startsWith(left) && clean.length >= left.length + 3) {
      const right = clean.slice(left.length);
      if (findVowelGroups(right).length >= 1) {
        const rightParts = findVowelGroups(right).length > 1 ? splitSyllables(right) : [right];
        return {
          word: clean,
          parts: [left, ...rightParts],
          rule: `Compound word: "${left}" + "${right}"`,
          zh: `复合词拆分：${left} + ${rightParts.join(' + ')}`
        };
      }
    }
  }

  // 3. Prefix / Suffix peeling
  let working = clean;
  let prefix = '';
  let suffix = '';

  for (const pre of PREFIXES) {
    if (working.startsWith(pre) && working.length >= pre.length + 3 && findVowelGroups(working.slice(pre.length)).length >= 1) {
      prefix = pre;
      working = working.slice(pre.length);
      break;
    }
  }

  for (const suf of SUFFIXES) {
    if (working.endsWith(suf) && working.length >= suf.length + 3 && findVowelGroups(working.slice(0, -suf.length)).length >= 1) {
      const stem = working.slice(0, -suf.length);
      // Handle doubled consonant before -ing / -ed / -er / -est (e.g., hopping -> hop + ping)
      if (['ing', 'ed', 'er', 'est'].includes(suf) && stem.length >= 3 && stem[stem.length - 1] === stem[stem.length - 2]) {
        suffix = stem[stem.length - 1] + suf;
        working = stem.slice(0, -1);
      } else {
        suffix = suf;
        working = stem;
      }
      break;
    }
  }

  const coreSyllables = splitSyllables(working);
  const assembled = [prefix, ...coreSyllables, suffix].filter(Boolean);

  if (assembled.length >= 2) {
    let rule = `${assembled.length} phonics syllables (${assembled.join(' + ')})`;
    let zh = `自然拼读拆分为 ${assembled.length} 个音节块（${assembled.join(' + ')}）`;
    if (prefix && suffix) {
      rule = `Prefix "${prefix}-" + root + suffix "-${suffix}"`;
      zh = `前缀 ${prefix}- + 词根 + 后缀 -${suffix}`;
    } else if (prefix) {
      rule = `Prefix "${prefix}-" + "${coreSyllables.join('-')}"`;
      zh = `前缀 ${prefix}- + 词根拆解`;
    } else if (suffix) {
      rule = `Base word + suffix "-${suffix}"`;
      zh = `词根 + 常见后缀 -${suffix}`;
    } else if (/([a-z])\1/.test(clean)) {
      rule = 'Double-letter VC/CV syllable split!';
      zh = '双辅音音节切分（VC/CV 规则）！';
    }
    return { word: clean, parts: assembled, rule, zh };
  }

  // 4. Single-syllable word -> Onset + Rime split!
  const onsetRime = splitSingleSyllableOnsetRime(clean);
  return { word: clean, ...onsetRime };
}
