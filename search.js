/**
 * Zero-dependency weighted inverted + prefix + typo-tolerant search engine
 * tailored for products.json (Janaushadhi enriched catalog).
 */

const STOP_WORDS = new Set(['the', 'and', 'for', 'with', 'per', 'of', 'in', 'to', 'a', 'an', 'on', 'or', 'by']);

// Field weights aligned with metadata.searchFieldGuide
const FIELD_WEIGHTS = {
  code: 120,
  salt: 42,
  keyword: 24,
  name: 28,
  condition: 20,
  symptom: 20,
  tclass: 18,
  group: 16,
  form: 14,
  route: 10,
  strength: 6,
  desc: 4,
};

const FORM_HINT_WORDS = new Set([
  'tablet', 'tablets', 'tab', 'capsule', 'capsules', 'cap', 'syrup', 'suspension',
  'injection', 'inj', 'drops', 'drop', 'cream', 'ointment', 'gel', 'lotion',
  'inhaler', 'spray', 'powder', 'sachet', 'shampoo', 'solution', 'mouthwash',
]);

const FIELD_LABELS = {
  code: 'Code',
  salt: 'Salt',
  keyword: 'Keyword',
  name: 'Name',
  condition: 'Condition',
  symptom: 'Symptom',
  tclass: 'Class',
  group: 'Group',
  form: 'Form',
  route: 'Route',
  strength: 'Strength',
  desc: 'Description',
};

export function normalizeText(str) {
  if (!str) return '';
  return String(str)
    .toLowerCase()
    .replaceAll('α', 'alpha')
    .replaceAll('β', 'beta')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9.]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function tokenize(str) {
  const norm = normalizeText(str);
  if (!norm) return [];
  const raw = norm.split(' ').filter((t) => t.length > 0);
  // Keep single-letter/number tokens if user explicitly typed short meaningful tokens (e.g. d3, b12, 5)
  const filtered = raw.filter((t) => !STOP_WORDS.has(t));
  return filtered.length > 0 ? filtered : raw;
}

function damerauLevenshteinMax(a, b, maxDist) {
  const al = a.length;
  const bl = b.length;
  if (Math.abs(al - bl) > maxDist) return maxDist + 1;
  if (a === b) return 0;

  let prev2 = null;
  let prev = new Int32Array(bl + 1);
  let curr = new Int32Array(bl + 1);
  for (let j = 0; j <= bl; j++) prev[j] = j;

  for (let i = 1; i <= al; i++) {
    curr[0] = i;
    let rowMin = curr[0];
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= bl; j++) {
      const cb = b.charCodeAt(j - 1);
      const cost = ca === cb ? 0 : 1;
      let val = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && ca === b.charCodeAt(j - 2) && a.charCodeAt(i - 2) === cb) {
        val = Math.min(val, prev2[j - 2] + 1);
      }
      curr[j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDist) return maxDist + 1;
    prev2 = prev;
    prev = curr;
    curr = new Int32Array(bl + 1);
  }
  return prev[bl];
}

export function createSearchEngine(products) {
  // token -> Map<docIdx, { weight, bestField }>
  const inverted = new Map();
  // Normalized phrase fields per doc for exact/phrase boosts
  const docs = new Array(products.length);
  const codeMap = new Map();
  const saltIndex = new Map(); // normalized salt -> Set<docIdx>
  let vocab = [];

  for (let idx = 0; idx < products.length; idx++) {
    const p = products[idx];
    codeMap.set(String(p.drugCode).toLowerCase(), idx);

    const normName = normalizeText(p.genericName);
    const normSalts = p.salts.map((s) => normalizeText(s));
    const normKeywords = p.keywords.map((k) => normalizeText(k));
    const normConditions = p.conditions.map((c) => normalizeText(c));
    const normSymptoms = p.symptoms.map((s) => normalizeText(s));
    const normClass = normalizeText(p.therapeuticClass);
    const normGroup = normalizeText(p.group + (p.groupRaw && p.groupRaw !== p.group ? ' ' + p.groupRaw : ''));
    const normForm = normalizeText(p.dosageForm);
    const normRoute = normalizeText(p.route);
    const normStrength = normalizeText(p.strength);
    const normDesc = normalizeText(p.description);

    for (const ns of normSalts) {
      if (!ns) continue;
      let set = saltIndex.get(ns);
      if (!set) {
        set = new Set();
        saltIndex.set(ns, set);
      }
      set.add(idx);
    }

    docs[idx] = {
      normName,
      normSalts,
      normKeywords,
      normConditions,
      normSymptoms,
      normClass,
      normGroup,
      normForm,
      normRoute,
      normStrength,
      normDesc,
      compactName: normName.replaceAll(' ', ''),
      compactKeywords: normKeywords.map((k) => k.replaceAll(' ', '')),
    };

    const addFieldTokens = (textOrArr, fieldKey) => {
      const weight = FIELD_WEIGHTS[fieldKey];
      const text = Array.isArray(textOrArr) ? textOrArr.join(' ') : textOrArr;
      if (!text) return;
      const seen = new Set();
      for (const tok of text.split(' ')) {
        if (!tok || seen.has(tok)) continue;
        seen.add(tok);
        let postings = inverted.get(tok);
        if (!postings) {
          postings = new Map();
          inverted.set(tok, postings);
        }
        const existing = postings.get(idx);
        if (!existing) {
          postings.set(idx, { weight, field: fieldKey, bonus: 0 });
        } else if (weight > existing.weight) {
          existing.bonus += existing.weight * 0.35;
          existing.weight = weight;
          existing.field = fieldKey;
        } else {
          existing.bonus += weight * 0.35;
        }
      }
    };

    addFieldTokens(normalizeText(p.drugCode), 'code');
    addFieldTokens(normSalts, 'salt');
    addFieldTokens(normKeywords, 'keyword');
    addFieldTokens(normName, 'name');
    addFieldTokens(normConditions, 'condition');
    addFieldTokens(normSymptoms, 'symptom');
    addFieldTokens(normClass, 'tclass');
    addFieldTokens(normGroup, 'group');
    addFieldTokens(normForm, 'form');
    addFieldTokens(normRoute, 'route');
    addFieldTokens(normStrength, 'strength');
    addFieldTokens(normDesc, 'desc');
  }

  // Vocabulary sorted by length buckets for fast fuzzy fallback
  vocab = Array.from(inverted.keys());
  const vocabByLen = new Map();
  for (const t of vocab) {
    if (t.length < 4) continue;
    let list = vocabByLen.get(t.length);
    if (!list) {
      list = [];
      vocabByLen.set(t.length, list);
    }
    list.push(t);
  }

  // Cache matched vocabulary tokens per query term (exact + prefix + optional fuzzy)
  function expandToken(token, allowFuzzy = false) {
    const matches = new Map(); // matchedTok -> multiplier

    // Exact match
    if (inverted.has(token)) {
      matches.set(token, 1.0);
    }

    // Prefix match (only for tokens >= 2 chars; avoid numeric chaos)
    if (token.length >= 2 && /[a-z]/.test(token)) {
      const minPrefLen = token.length <= 2 ? 2 : token.length;
      for (let i = 0; i < vocab.length; i++) {
        const vt = vocab[i];
        if (vt !== token && vt.length > minPrefLen && vt.startsWith(token)) {
          const ratio = token.length / vt.length;
          // Mildly prefer tighter prefix matches
          matches.set(vt, 0.55 + 0.3 * ratio);
        }
      }
    }

    // Typo tolerance only when requested (no/few exact hits) and token is alphabetic length >= 4
    if (allowFuzzy && token.length >= 4 && /^[a-z]+$/.test(token)) {
      const maxDist = token.length >= 7 ? 2 : 1;
      for (let len = token.length - maxDist; len <= token.length + maxDist; len++) {
        const bucket = vocabByLen.get(len);
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const vt = bucket[i];
          if (matches.has(vt) || !/^[a-z]+$/.test(vt)) continue;
          // Quick first-char/length guard isn't used so transposition of 1st two chars still works
          const dist = damerauLevenshteinMax(token, vt, maxDist);
          if (dist <= maxDist) {
            matches.set(vt, dist === 1 ? 0.52 : 0.34);
          }
        }
      }
    }

    return matches;
  }

  function scorePhraseAndCompact(docIdx, normQuery, compactQuery) {
    const d = docs[docIdx];
    let bonus = 0;
    const fields = [];
    if (d.normSalts.some((s) => s === normQuery)) {
      bonus += 200;
      fields.push('salt');
    } else if (d.normSalts.some((s) => ` ${s} `.includes(` ${normQuery} `))) {
      bonus += 90;
      fields.push('salt');
    }
    if (d.normKeywords.some((k) => k === normQuery) || d.compactKeywords.some((k) => k === compactQuery)) {
      bonus += 130;
      fields.push('keyword');
    } else if (d.normKeywords.some((k) => ` ${k} `.includes(` ${normQuery} `))) {
      bonus += 55;
      fields.push('keyword');
    }
    if (` ${d.normName} `.includes(` ${normQuery} `)) {
      bonus += 105;
      fields.push('name');
    } else if (compactQuery.length >= 4 && d.compactName.includes(compactQuery)) {
      bonus += 60;
      fields.push('name');
    }
    if (d.normSymptoms.some((s) => s === normQuery || ` ${s} `.includes(` ${normQuery} `))) {
      bonus += 65;
      fields.push('symptom');
    }
    if (d.normConditions.some((c) => c === normQuery || ` ${c} `.includes(` ${normQuery} `))) {
      bonus += 65;
      fields.push('condition');
    }
    return { bonus, fields };
  }

  function runQuery(rawQuery, { allowFuzzy = false } = {}) {
    const normQuery = normalizeText(rawQuery);
    const compactQuery = normQuery.replaceAll(' ', '');
    const tokens = tokenize(rawQuery);
    if (tokens.length === 0) {
      return { hits: [], tokens: [], usedFuzzy: false, isPartialFallback: false };
    }

    // Track per-doc total score, matched query token count, and field reasons
    const docStats = new Map(); // docIdx -> { score, tokenCount, fields: Set }
    const highlightTerms = new Set(tokens);

    for (const tok of tokens) {
      const expanded = expandToken(tok, allowFuzzy);
      const bestForDoc = new Map(); // docIdx -> { score, field, matchedTok }

      for (const [vt, mult] of expanded.entries()) {
        if (mult >= 0.5 && vt.length >= 3) highlightTerms.add(vt);
        const postings = inverted.get(vt);
        if (!postings) continue;
        for (const [docIdx, info] of postings.entries()) {
          const isFormHint = FORM_HINT_WORDS.has(tok) && docs[docIdx].normForm.includes(tok.replace(/s$/, ''));
          const s = (info.weight + info.bonus) * mult + (isFormHint ? 12 : 0);
          const prev = bestForDoc.get(docIdx);
          if (!prev || s > prev.score) {
            bestForDoc.set(docIdx, { score: s, field: isFormHint ? 'form' : info.field });
          }
        }
      }

      for (const [docIdx, hit] of bestForDoc.entries()) {
        let entry = docStats.get(docIdx);
        if (!entry) {
          entry = { score: 0, tokenCount: 0, fields: new Set() };
          docStats.set(docIdx, entry);
        }
        entry.score += hit.score;
        entry.tokenCount += 1;
        entry.fields.add(hit.field);
      }
    }

    // Exact drugCode shortcut boost
    const exactCodeIdx = codeMap.get(String(rawQuery).trim().toLowerCase());
    if (exactCodeIdx !== undefined) {
      let entry = docStats.get(exactCodeIdx);
      if (!entry) {
        entry = { score: 0, tokenCount: tokens.length, fields: new Set() };
        docStats.set(exactCodeIdx, entry);
      }
      entry.score += 1200;
      entry.tokenCount = tokens.length;
      entry.fields.add('code');
    }

    // Split into strict AND matches vs partial matches
    const strictHits = [];
    const partialHits = [];

    for (const [docIdx, entry] of docStats.entries()) {
      const phrase = scorePhraseAndCompact(docIdx, normQuery, compactQuery);
      const product = products[docIdx];
      // Favor single-ingredient products when matching a salt or typo-corrected salt
      const singleSaltBoost =
        product.salts.length === 1 && entry.fields.has('salt') ? 22 : 0;
      // Mild bonus if query matches the primary therapeutic group/class directly
      const isPrimaryGroup = entry.fields.has('group') || entry.fields.has('tclass') ? 10 : 0;
      const totalScore = entry.score + phrase.bonus + singleSaltBoost + isPrimaryGroup;
      for (const f of phrase.fields) entry.fields.add(f);

      const fieldOrder = ['code', 'salt', 'keyword', 'name', 'symptom', 'condition', 'tclass', 'group', 'form', 'route', 'strength', 'desc'];
      const reasons = fieldOrder.filter((f) => entry.fields.has(f)).slice(0, 3).map((f) => FIELD_LABELS[f]);

      const hit = {
        idx: docIdx,
        product,
        score: totalScore,
        tokenCount: entry.tokenCount,
        reasons,
      };
      if (entry.tokenCount >= tokens.length) {
        strictHits.push(hit);
      } else {
        partialHits.push(hit);
      }
    }

    const sortFn = (a, b) => {
      if (b.tokenCount !== a.tokenCount) return b.tokenCount - a.tokenCount;
      if (Math.abs(b.score - a.score) > 0.01) return b.score - a.score;
      return a.product.genericName.localeCompare(b.product.genericName);
    };

    strictHits.sort(sortFn);
    partialHits.sort(sortFn);

    return {
      strictHits,
      partialHits,
      tokens,
      highlightTerms: Array.from(highlightTerms).filter((t) => t.length >= 2),
    };
  }

  function search(rawQuery) {
    const trimmed = String(rawQuery || '').trim();
    if (!trimmed) {
      return {
        results: products.map((product, idx) => ({ idx, product, score: 0, reasons: [] })),
        tokens: [],
        highlightTerms: [],
        usedFuzzy: false,
        isPartialFallback: false,
      };
    }

    // Pass 1: exact + prefix
    let res = runQuery(trimmed, { allowFuzzy: false });
    if (res.strictHits.length > 0) {
      return {
        results: res.strictHits,
        tokens: res.tokens,
        highlightTerms: res.highlightTerms,
        usedFuzzy: false,
        isPartialFallback: false,
      };
    }

    // Pass 2: enable typo tolerance
    const fuzzyRes = runQuery(trimmed, { allowFuzzy: true });
    if (fuzzyRes.strictHits.length > 0) {
      return {
        results: fuzzyRes.strictHits,
        tokens: fuzzyRes.tokens,
        highlightTerms: fuzzyRes.highlightTerms,
        usedFuzzy: true,
        isPartialFallback: false,
      };
    }

    // Pass 3: partial multi-word fallback (prefer non-fuzzy partial hits first if any, else fuzzy)
    if (res.partialHits.length > 0) {
      return {
        results: res.partialHits,
        tokens: res.tokens,
        highlightTerms: res.highlightTerms,
        usedFuzzy: false,
        isPartialFallback: true,
      };
    }

    return {
      results: fuzzyRes.partialHits,
      tokens: fuzzyRes.tokens,
      highlightTerms: fuzzyRes.highlightTerms,
      usedFuzzy: fuzzyRes.partialHits.length > 0,
      isPartialFallback: fuzzyRes.partialHits.length > 0,
    };
  }

  function findRelated(product, limit = 8) {
    if (!product.salts || product.salts.length === 0) return [];
    const targetSalts = product.salts.map((s) => normalizeText(s)).filter(Boolean);
    const targetSet = new Set(targetSalts);
    const candidates = new Map(); // docIdx -> overlap count

    for (const s of targetSalts) {
      const set = saltIndex.get(s);
      if (!set) continue;
      for (const idx of set) {
        if (products[idx].drugCode === product.drugCode) continue;
        candidates.set(idx, (candidates.get(idx) || 0) + 1);
      }
    }

    return Array.from(candidates.entries())
      .map(([idx, overlap]) => {
        const other = products[idx];
        const exactSaltMatch = overlap === targetSet.size && other.salts.length === targetSet.size ? 1 : 0;
        return { product: other, exactSaltMatch, overlap };
      })
      .sort((a, b) => {
        if (b.exactSaltMatch !== a.exactSaltMatch) return b.exactSaltMatch - a.exactSaltMatch;
        if (b.overlap !== a.overlap) return b.overlap - a.overlap;
        // Single-ingredient/smaller combo first, then name
        if (a.product.salts.length !== b.product.salts.length) return a.product.salts.length - b.product.salts.length;
        return a.product.genericName.localeCompare(b.product.genericName);
      })
      .slice(0, limit)
      .map((x) => x.product);
  }

  return { search, findRelated };
}
