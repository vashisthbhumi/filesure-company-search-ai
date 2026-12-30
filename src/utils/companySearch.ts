import {
  Company,
  CompanyStatus,
  RelatedCompany,
  ScoredCompany,
  SearchResults,
} from '../types/company';

export const CSV_DATA_PATH = '/assets/aistudio/companies_fad7d590.csv';

const ABBREVIATION_MAP: Record<string, string> = {
  pvt: 'private',
  ltd: 'limited',
  ind: 'india',
  co: 'company',
  corp: 'corporation',
  intl: 'international',
  tech: 'technologies',
  elec: 'electricals',
  infra: 'infra',
};

const STOP_WORDS = new Set([
  'private',
  'limited',
  'india',
  'the',
  'and',
  'of',
  'company',
]);

const KNOWN_SECTORS = new Set([
  'textiles',
  'infra',
  'trading',
  'agro',
  'healthcare',
  'logistics',
  'chemicals',
  'software',
  'electricals',
  'foods',
  'steels',
  'packaging',
]);

const VALID_STATUSES = new Set<CompanyStatus>([
  'Active',
  'Amalgamated',
  'Strike Off',
  'Under Liquidation',
]);

/**
 * RFC-4180 CSV parser supporting quoted fields, escaped quotes, BOM, and CRLF.
 */
function parseCsvText(csvText: string): string[][] {
  const cleaned = csvText.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    const next = cleaned[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && next === '\n') {
        i++;
      }
      row.push(cell);
      if (row.some((value) => value.trim() !== '')) {
        rows.push(row);
      }
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }

  if (cell !== '' || row.length > 0) {
    row.push(cell);
    if (row.some((value) => value.trim() !== '')) {
      rows.push(row);
    }
  }

  return rows;
}

export function normalizeText(raw: string): string {
  const lowered = raw
    .toLowerCase()
    .replace(/[().,&\-_/]+/g, ' ')
    .replace(/[^a-z0-9\s]/g, '')
    .trim();

  if (!lowered) return '';

  return lowered
    .split(/\s+/)
    .map((tok) => ABBREVIATION_MAP[tok] ?? tok)
    .join(' ');
}

export function normalizeCin(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/**
 * Lightweight phonetic key tuned for Indian corporate names and common typos
 * (e.g., "bluepeak" / "blupik", "sahyadriya" / "sahyadria", "falconry" / "falkonry").
 */
export function phoneticKey(token: string): string {
  let s = token.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (!s) return '';
  s = s
    .replace(/ph/g, 'f')
    .replace(/gh/g, 'g')
    .replace(/kh/g, 'k')
    .replace(/dh/g, 'd')
    .replace(/th/g, 't')
    .replace(/bh/g, 'b')
    .replace(/sh/g, 's')
    .replace(/ch/g, 'c')
    .replace(/ck/g, 'k')
    .replace(/qu/g, 'k')
    .replace(/q/g, 'k')
    .replace(/x/g, 'ks')
    .replace(/z/g, 's')
    .replace(/v/g, 'w')
    .replace(/ee/g, 'i')
    .replace(/ea/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/aa/g, 'a')
    .replace(/y/g, 'i')
    .replace(/iya/g, 'ia')
    .replace(/eya/g, 'ia')
    .replace(/dra/g, 'dra')
    .replace(/dhra/g, 'dra')
    .replace(/(.)\1+/g, '$1');
  return s;
}

function getTokens(normalized: string): string[] {
  if (!normalized) return [];
  return normalized.split(/\s+/).filter(Boolean);
}

function extractRootAndSector(name: string): { rootBrand: string; sector: string } {
  const words = normalizeText(name).split(/\s+/).filter(Boolean);
  const rootBrand = words[0] ? capitalize(words[0]) : '';
  let sector = 'General';
  for (const word of words) {
    if (KNOWN_SECTORS.has(word)) {
      sector = capitalize(word);
      break;
    }
  }
  return { rootBrand, sector };
}

function capitalize(word: string): string {
  if (!word) return '';
  return word.charAt(0).toUpperCase() + word.slice(1);
}

export async function loadCompaniesFromCsv(): Promise<Company[]> {
  const response = await fetch(CSV_DATA_PATH, { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`Unable to load company dataset (${response.status}).`);
  }
  const csvText = await response.text();
  const rows = parseCsvText(csvText);
  if (rows.length < 2) {
    throw new Error('The company CSV file appears to be empty.');
  }

  const header = rows[0].map((h) => h.trim().toLowerCase());
  const idxCin = header.indexOf('company_number');
  const idxName = header.indexOf('name');
  const idxOldName = header.indexOf('old_name');
  const idxState = header.indexOf('state');
  const idxIncorporated = header.indexOf('incorporated');
  const idxStatus = header.indexOf('status');
  const idxCapital = header.indexOf('paid_up_capital_inr');

  if (idxCin === -1 || idxName === -1 || idxState === -1 || idxStatus === -1) {
    throw new Error('CSV header is missing required columns.');
  }

  const companies: Company[] = [];

  for (let i = 1; i < rows.length; i++) {
    const cols = rows[i];
    const companyNumber = (cols[idxCin] ?? '').trim();
    const name = (cols[idxName] ?? '').trim();
    if (!companyNumber || !name) continue;

    const oldName = idxOldName >= 0 ? (cols[idxOldName] ?? '').trim() : '';
    const state = (cols[idxState] ?? '').trim();
    const incorporated = idxIncorporated >= 0 ? (cols[idxIncorporated] ?? '').trim() : '';
    const rawStatus = (cols[idxStatus] ?? '').trim() as CompanyStatus;
    const status: CompanyStatus = VALID_STATUSES.has(rawStatus) ? rawStatus : 'Active';
    const capitalRaw = idxCapital >= 0 ? (cols[idxCapital] ?? '0').trim() : '0';
    const paidUpCapitalInr = Number(capitalRaw) || 0;

    const normalizedName = normalizeText(name);
    const normalizedOldName = normalizeText(oldName);
    const normalizedCin = normalizeCin(companyNumber);
    const nameTokens = getTokens(normalizedName);
    const oldNameTokens = getTokens(normalizedOldName);
    const { rootBrand, sector } = extractRootAndSector(name);

    companies.push({
      companyNumber,
      name,
      oldName,
      state,
      incorporated,
      status,
      paidUpCapitalInr,
      rootBrand,
      sector,
      normalizedName,
      normalizedOldName,
      normalizedCin,
      nameTokens,
      oldNameTokens,
      phoneticNameTokens: nameTokens.map(phoneticKey),
      phoneticOldNameTokens: oldNameTokens.map(phoneticKey),
    });
  }

  return companies;
}

/**
 * Optimal string alignment (Damerau-Levenshtein) distance with early exit threshold.
 */
export function damerauLevenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  if (a === b) return 0;

  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array<number>(n + 1).fill(0));
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let val = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        val = Math.min(val, dp[i - 2][j - 2] + 1);
      }
      dp[i][j] = val;
    }
  }
  return dp[m][n];
}

function tokenSimilarity(queryToken: string, candidateToken: string): number {
  if (!queryToken || !candidateToken) return 0;
  if (queryToken === candidateToken) return 1;

  if (candidateToken.startsWith(queryToken) && queryToken.length >= 3) {
    return 0.92 - (candidateToken.length - queryToken.length) * 0.015;
  }
  if (queryToken.startsWith(candidateToken) && candidateToken.length >= 4) {
    return 0.85;
  }

  const maxLen = Math.max(queryToken.length, candidateToken.length);
  if (maxLen <= 2) return 0;

  const dist = damerauLevenshtein(queryToken, candidateToken);
  const rawSim = 1 - dist / maxLen;

  const pq = phoneticKey(queryToken);
  const pc = phoneticKey(candidateToken);
  if (pq && pc && pq === pc) {
    return Math.max(rawSim, 0.88);
  }
  if (pq && pc && pq.length >= 3 && pc.length >= 3) {
    const pDist = damerauLevenshtein(pq, pc);
    const pSim = 1 - pDist / Math.max(pq.length, pc.length);
    return Math.max(rawSim, pSim * 0.93);
  }

  return rawSim;
}

function bestTokenScore(
  qToken: string,
  tokens: string[]
): { score: number; matchedToken: string; exact: boolean } {
  let best = 0;
  let matchedToken = '';
  let exact = false;

  for (const tok of tokens) {
    if (tok === qToken) {
      return { score: 1, matchedToken: tok, exact: true };
    }
    const sim = tokenSimilarity(qToken, tok);
    if (sim > best) {
      best = sim;
      matchedToken = tok;
    }
  }

  return { score: best, matchedToken, exact };
}

function evaluateTokenSet(
  queryTokens: string[],
  targetTokens: string[],
  normalizedTarget: string,
  normalizedQuery: string
): {
  coverage: number;
  allExact: boolean;
  hasSubstring: boolean;
  brandScore: number;
  fuzzyUsed: boolean;
} {
  if (!targetTokens.length || !queryTokens.length) {
    return {
      coverage: 0,
      allExact: false,
      hasSubstring: false,
      brandScore: 0,
      fuzzyUsed: false,
    };
  }

  const hasSubstring = normalizedQuery.length >= 2 && normalizedTarget.includes(normalizedQuery);
  const meaningfulQueryTokens = queryTokens.filter((t) => !STOP_WORDS.has(t));
  const tokensToCheck = meaningfulQueryTokens.length > 0 ? meaningfulQueryTokens : queryTokens;

  let weightedSum = 0;
  let totalWeight = 0;
  let allExact = true;
  let fuzzyUsed = false;

  for (let i = 0; i < tokensToCheck.length; i++) {
    const qTok = tokensToCheck[i];
    const weight = i === 0 ? 1.5 : 1;
    const { score, exact } = bestTokenScore(qTok, targetTokens);
    const minThreshold = qTok.length <= 3 ? 0.65 : 0.58;

    if (!exact) {
      allExact = false;
      if (score >= minThreshold) fuzzyUsed = true;
    }

    // Penalize weak partial token hits
    const effective = score >= minThreshold ? score : score * 0.2;
    weightedSum += effective * weight;
    totalWeight += weight;
  }

  const coverage = totalWeight > 0 ? weightedSum / totalWeight : 0;
  const brandScore = bestTokenScore(tokensToCheck[0], targetTokens).score;

  return { coverage, allExact, hasSubstring, brandScore, fuzzyUsed };
}

function looksLikeCinQuery(raw: string): boolean {
  const clean = normalizeCin(raw);
  if (clean.length < 4) return false;
  const digitCount = (clean.match(/\d/g) ?? []).length;
  return digitCount >= 3 || /^U\d{3,}/.test(clean);
}

function scoreCompany(
  company: Company,
  rawQuery: string,
  normalizedQuery: string,
  queryTokens: string[],
  normalizedCinQuery: string,
  isCinLike: boolean
): ScoredCompany | null {
  // 1. Exact CIN match
  if (normalizedCinQuery.length >= 4 && company.normalizedCin === normalizedCinQuery) {
    return {
      company,
      score: 1000,
      kind: 'exact_cin',
      matchLabel: 'Exact CIN match',
      matchedField: 'company_number',
    };
  }

  // 2. Partial CIN match (substrings like "100411", "MH2014", "U63241")
  if (isCinLike && normalizedCinQuery.length >= 4 && company.normalizedCin.includes(normalizedCinQuery)) {
    const ratio = normalizedCinQuery.length / company.normalizedCin.length;
    return {
      company,
      score: 900 + ratio * 50,
      kind: 'partial_cin',
      matchLabel: 'CIN match',
      matchedField: 'company_number',
    };
  }

  // 3. Fuzzy CIN match (handles 1–3 character typos inside a company number)
  if (isCinLike && normalizedCinQuery.length >= 8) {
    const dist = damerauLevenshtein(normalizedCinQuery, company.normalizedCin);
    const maxAllowed = normalizedCinQuery.length >= 16 ? 3 : 2;
    if (dist <= maxAllowed) {
      return {
        company,
        score: 760 - dist * 40,
        kind: 'fuzzy_cin',
        matchLabel: 'Possible CIN typo',
        matchedField: 'company_number',
      };
    }
    // Also check last 6 numeric digits with 1 typo
    if (normalizedCinQuery.length === 6 && /^\d{6}$/.test(normalizedCinQuery)) {
      const tail = company.normalizedCin.slice(-6);
      const tailDist = damerauLevenshtein(normalizedCinQuery, tail);
      if (tailDist === 1) {
        return {
          company,
          score: 700,
          kind: 'fuzzy_cin',
          matchLabel: 'Similar CIN number',
          matchedField: 'company_number',
        };
      }
    }
  }

  // 4. Exact name match
  if (company.normalizedName === normalizedQuery) {
    return {
      company,
      score: 980,
      kind: 'exact_name',
      matchLabel: 'Exact name match',
      matchedField: 'name',
    };
  }

  // 5. Evaluate current name & old name
  const nameEval = evaluateTokenSet(
    queryTokens,
    company.nameTokens,
    company.normalizedName,
    normalizedQuery
  );

  const oldEval = company.oldName
    ? evaluateTokenSet(
        queryTokens,
        company.oldNameTokens,
        company.normalizedOldName,
        normalizedQuery
      )
    : null;

  // Direct substring match on current name
  if (nameEval.hasSubstring) {
    const startsWithBoost = company.normalizedName.startsWith(normalizedQuery) ? 20 : 0;
    return {
      company,
      score: 880 + startsWithBoost + nameEval.coverage * 20,
      kind: 'name_match',
      matchLabel: 'Name match',
      matchedField: 'name',
    };
  }

  // Direct substring or exact token match on old name
  if (oldEval && (company.normalizedOldName === normalizedQuery || oldEval.hasSubstring)) {
    return {
      company,
      score: 860 + oldEval.coverage * 20,
      kind: 'old_name_match',
      matchLabel: 'Former name match',
      matchedField: 'old_name',
    };
  }

  // All meaningful query tokens matched exactly in name (e.g., "bluepeak software" matches "Bluepeak Software India Private Limited")
  if (nameEval.allExact && nameEval.coverage >= 0.95) {
    return {
      company,
      score: 840 + nameEval.brandScore * 20,
      kind: 'name_match',
      matchLabel: 'Name match',
      matchedField: 'name',
    };
  }

  if (oldEval && oldEval.allExact && oldEval.coverage >= 0.95) {
    return {
      company,
      score: 820 + oldEval.brandScore * 20,
      kind: 'old_name_match',
      matchLabel: 'Former name match',
      matchedField: 'old_name',
    };
  }

  // Fuzzy match on current name
  const nameThreshold = queryTokens.length === 1 ? 0.6 : 0.62;
  const oldThreshold = queryTokens.length === 1 ? 0.62 : 0.64;

  const bestIsOld =
    oldEval !== null && oldEval.coverage > nameEval.coverage + 0.03;

  if (!bestIsOld && nameEval.coverage >= nameThreshold) {
    const isStrongSpelling = nameEval.brandScore >= 0.72 && nameEval.coverage >= 0.72;
    return {
      company,
      score: 520 + nameEval.coverage * 180 + (isStrongSpelling ? 40 : 0),
      kind: 'fuzzy_name',
      matchLabel: nameEval.fuzzyUsed ? 'Possible spelling match' : 'Similar name',
      matchedField: 'name',
    };
  }

  if (oldEval && oldEval.coverage >= oldThreshold) {
    return {
      company,
      score: 480 + oldEval.coverage * 170,
      kind: 'fuzzy_old_name',
      matchLabel: oldEval.fuzzyUsed ? 'Possible former name match' : 'Similar former name',
      matchedField: 'old_name',
    };
  }

  // Whole-phrase similarity fallback for mashed queries like "bluepeaksoftware" or "chandikatextiles"
  const compactQuery = normalizedQuery.replace(/\s+/g, '');
  if (compactQuery.length >= 6) {
    const coreName = company.nameTokens
      .filter((t) => !STOP_WORDS.has(t))
      .join('');
    if (coreName.length >= 5) {
      const lenDiff = Math.abs(coreName.length - compactQuery.length);
      if (lenDiff <= Math.max(4, coreName.length * 0.35)) {
        const dist = damerauLevenshtein(compactQuery, coreName);
        const sim = 1 - dist / Math.max(compactQuery.length, coreName.length);
        if (sim >= 0.68) {
          return {
            company,
            score: 500 + sim * 160,
            kind: 'fuzzy_name',
            matchLabel: 'Possible spelling match',
            matchedField: 'name',
          };
        }
      }
    }
  }

  return null;
}

function buildDidYouMeanSuggestions(
  queryTokens: string[],
  vocabulary: Map<string, string>,
  hasExactMatches: boolean
): string[] {
  if (hasExactMatches || queryTokens.length === 0) return [];

  const meaningful = queryTokens.filter((t) => !STOP_WORDS.has(t) && t.length >= 3);
  if (meaningful.length === 0) return [];

  const primary = meaningful[0];
  const scored: { word: string; sim: number }[] = [];

  vocabulary.forEach((display, key) => {
    if (key === primary) return;
    const sim = tokenSimilarity(primary, key);
    if (sim >= 0.6 && sim < 1) {
      scored.push({ word: display, sim });
    }
  });

  scored.sort((a, b) => b.sim - a.sim);

  const suggestions: string[] = [];
  const restTokens = meaningful.slice(1).map((t) => {
    let bestWord = t;
    let bestSim = 0;
    vocabulary.forEach((display, key) => {
      const sim = tokenSimilarity(t, key);
      if (sim > bestSim && sim >= 0.66) {
        bestSim = sim;
        bestWord = display.toLowerCase();
      }
    });
    return bestSim >= 0.66 ? capitalize(bestWord) : capitalize(t);
  });

  for (const item of scored.slice(0, 3)) {
    const phrase = restTokens.length > 0 ? `${item.word} ${restTokens.join(' ')}` : item.word;
    if (!suggestions.includes(phrase)) {
      suggestions.push(phrase);
    }
  }

  return suggestions;
}

export function buildSearchVocabulary(companies: Company[]): Map<string, string> {
  const vocab = new Map<string, string>();
  for (const c of companies) {
    if (c.rootBrand) {
      vocab.set(c.rootBrand.toLowerCase(), c.rootBrand);
    }
    if (c.sector && c.sector !== 'General') {
      vocab.set(c.sector.toLowerCase(), c.sector);
    }
    for (const tok of c.oldNameTokens) {
      if (tok.length >= 4 && !STOP_WORDS.has(tok) && !vocab.has(tok)) {
        vocab.set(tok, capitalize(tok));
      }
    }
  }
  return vocab;
}

export function searchCompanies(
  companies: Company[],
  vocabulary: Map<string, string>,
  query: string,
  stateFilter: string,
  statusFilter: string
): SearchResults {
  const trimmed = query.trim();

  const matchesFilters = (c: Company): boolean => {
    if (stateFilter !== 'All' && c.state !== stateFilter) return false;
    if (statusFilter !== 'All' && c.status !== statusFilter) return false;
    return true;
  };

  if (!trimmed) {
    const filtered = companies.filter(matchesFilters).map<ScoredCompany>((company) => ({
      company,
      score: 1,
      kind: 'name_match',
      matchLabel: '',
      matchedField: 'name',
    }));

    return {
      exactMatches: filtered,
      similarMatches: [],
      didYouMean: [],
      hiddenByFiltersCount: 0,
      isTypoRecovery: false,
    };
  }

  const normalizedQuery = normalizeText(trimmed);
  const queryTokens = getTokens(normalizedQuery);
  const normalizedCinQuery = normalizeCin(trimmed);
  const isCinLike = looksLikeCinQuery(trimmed);

  const allScored: ScoredCompany[] = [];
  for (const company of companies) {
    const res = scoreCompany(
      company,
      trimmed,
      normalizedQuery,
      queryTokens,
      normalizedCinQuery,
      isCinLike
    );
    if (res) {
      allScored.push(res);
    }
  }

  allScored.sort((a, b) => b.score - a.score);

  const visibleScored = allScored.filter((s) => matchesFilters(s.company));
  const hiddenByFiltersCount = allScored.length - visibleScored.length;

  const isDirectKind = (kind: ScoredCompany['kind']) =>
    kind === 'exact_cin' ||
    kind === 'partial_cin' ||
    kind === 'exact_name' ||
    kind === 'name_match' ||
    kind === 'old_name_match';

  const exactMatches = visibleScored.filter((s) => isDirectKind(s.kind));
  const fuzzyMatches = visibleScored.filter((s) => !isDirectKind(s.kind));

  const seenIds = new Set(exactMatches.map((m) => m.company.companyNumber));
  const similarMatches: ScoredCompany[] = [];

  // Add fuzzy spelling matches first
  for (const item of fuzzyMatches) {
    if (!seenIds.has(item.company.companyNumber)) {
      seenIds.add(item.company.companyNumber);
      similarMatches.push(item);
    }
  }

  // If we have direct matches, also surface closely related companies (same brand prefix or old-name linkage)
  if (exactMatches.length > 0 && exactMatches.length <= 40) {
    const directBrands = new Set(exactMatches.slice(0, 6).map((m) => m.company.rootBrand));
    const directNames = new Set(exactMatches.slice(0, 6).map((m) => m.company.normalizedName));

    for (const c of companies) {
      if (seenIds.has(c.companyNumber) || !matchesFilters(c)) continue;

      if (c.normalizedOldName && directNames.has(c.normalizedOldName)) {
        seenIds.add(c.companyNumber);
        similarMatches.push({
          company: c,
          score: 460,
          kind: 'old_name_link',
          matchLabel: 'Former name link',
          matchedField: 'old_name',
        });
      } else if (directBrands.has(c.rootBrand)) {
        seenIds.add(c.companyNumber);
        similarMatches.push({
          company: c,
          score: 360,
          kind: 'same_brand',
          matchLabel: `Same group (${c.rootBrand})`,
          matchedField: 'name',
        });
      }
    }
  }

  // Keep similarMatches sorted cleanly (fuzzy higher than broad brand group)
  similarMatches.sort((a, b) => b.score - a.score);

  const hasExactInWholeDataset = allScored.some((s) => isDirectKind(s.kind));
  const didYouMean = buildDidYouMeanSuggestions(
    queryTokens,
    vocabulary,
    hasExactInWholeDataset && exactMatches.length > 0
  );

  return {
    exactMatches,
    similarMatches: similarMatches.slice(0, 48),
    didYouMean,
    hiddenByFiltersCount,
    isTypoRecovery: exactMatches.length === 0 && similarMatches.length > 0,
  };
}

/**
 * Finds related companies for a selected company record (used in the Detail Drawer).
 */
export function getRelatedCompanies(
  target: Company,
  allCompanies: Company[],
  limit = 12
): RelatedCompany[] {
  const related: RelatedCompany[] = [];
  const targetOldNorm = target.normalizedOldName;
  const targetOldRoot = target.oldNameTokens[0] ? capitalize(target.oldNameTokens[0]) : '';

  for (const c of allCompanies) {
    if (c.companyNumber === target.companyNumber) continue;

    // 1. Exact same registered name (different state/CIN)
    if (c.normalizedName === target.normalizedName) {
      related.push({
        company: c,
        reason: 'Same registered name',
        priority: 100,
      });
      continue;
    }

    // 2. Direct former-name cross-reference
    if (
      (targetOldNorm && c.normalizedName === targetOldNorm) ||
      (c.normalizedOldName && c.normalizedOldName === target.normalizedName)
    ) {
      related.push({
        company: c,
        reason: 'Linked via former name',
        priority: 95,
      });
      continue;
    }

    // 3. Same brand group + same sector
    if (c.rootBrand === target.rootBrand && c.sector === target.sector) {
      related.push({
        company: c,
        reason: `Same group & ${target.sector.toLowerCase()} sector`,
        priority: 85,
      });
      continue;
    }

    // 4. Shares old name brand root
    if (targetOldRoot && (c.rootBrand === targetOldRoot || c.normalizedOldName.startsWith(targetOldRoot.toLowerCase()))) {
      related.push({
        company: c,
        reason: `Related to former name (${targetOldRoot})`,
        priority: 75,
      });
      continue;
    }

    // 5. Same brand group + same state
    if (c.rootBrand === target.rootBrand && c.state === target.state) {
      related.push({
        company: c,
        reason: `Same group in ${target.state}`,
        priority: 70,
      });
      continue;
    }

    // 6. Same brand group (other sector/state)
    if (c.rootBrand === target.rootBrand) {
      related.push({
        company: c,
        reason: `Same group (${target.rootBrand})`,
        priority: 60,
      });
      continue;
    }
  }

  related.sort((a, b) => {
    if (b.priority !== a.priority) return b.priority - a.priority;
    if (a.company.status === 'Active' && b.company.status !== 'Active') return -1;
    if (b.company.status === 'Active' && a.company.status !== 'Active') return 1;
    return b.company.paidUpCapitalInr - a.company.paidUpCapitalInr;
  });

  return related.slice(0, limit);
}
