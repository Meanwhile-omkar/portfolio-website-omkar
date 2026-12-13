// Reads a student's free-text request ("गणित भाग एक 2019 marathi", "semi english history prelims",
// "Marathi medium 2018 ते 2026 सर्व प्रश्नपत्रिका") and turns it into the site's filters.
//
// Used in two places, so it is plain JavaScript with no imports:
//   - the "Talk to me" form on the SSC papers page (shows matching papers while the student types)
//   - Omkar's private reply helper in the ssc-analytics dashboard (a copy of this file: dashboard/site/understand.js;
//     after changing this file, copy it there too)
//
// understand(text, papers) -> { view, lang, notes, understood }
//   view:  { kinds, mediums, subjects, years, q: "" }  same shape and values as the page's filters / URL
//   lang:  "mr" when the message is mostly in Devanagari, else "en"
//   notes: things to answer in words: answers, notes, howto, covid2021, old, send, all
// matchPapers(papers, view) -> the papers that view shows: board papers first, newest first

const DEVA_DIGITS = "०१२३४५६७८९";

// Devanagari words -> the Latin words handled below. Longer words first (बीजगणित before गणित).
const DEVA = [
  ["बीजगणित", " algebra "],
  ["भूमिती", " geometry "],
  ["गणित", " maths "],
  ["विज्ञान", " science "],
  ["इतिहास", " history "],
  ["राज्यशास्त्र", " history "],
  ["भूगोल", " geography "],
  ["मराठी", " marathi "],
  ["हिंदी", " hindi "],
  ["हिन्दी", " hindi "],
  ["इंग्रजी", " english "],
  ["इंग्लिश", " english "],
  ["संस्कृत", " sanskrit "],
  ["उर्दू", " urdu "],
  ["जर्मन", " german "],
  ["कन्नड", " kannada "],
  ["सेमी", " semi "],
  ["माध्यमाच्या", " medium "],
  ["माध्यमाचे", " medium "],
  ["माध्यम", " medium "],
  ["मध्ये", " medium "],
  ["भाग", " part "],
  ["पहिला", " 1 "],
  ["दुसरा", " 2 "],
  ["एक", " 1 "],
  ["दोन", " 2 "],
  ["सराव", " prelim "],
  ["प्रिलिम", " prelim "],
  ["प्रश्नपेढी", " qbank "],
  ["नमुना", " model "],
  ["पुरवणी", " supp "],
  ["उत्तरपत्रिका", " answers "],
  ["उत्तरे", " answers "],
  ["उत्तर", " answers "],
  ["सर्व विषय", " allsubjects "],
  ["सगळे विषय", " allsubjects "],
  ["पाच वर्ष", " last 5 years "],
  ["दहा वर्ष", " last 10 years "],
  [" ते ", " to "],
  ["पाठवा", " send "],
  ["पाठवणे", " send "],
];

// Latin spellings, Hinglish and typos -> one word each. Applied on whole words.
const WORDS = [
  [/\b(vigyan|vigyaan|vidnyan|vidnyaan|vidyan|vidhnyan|vidnan|sci|scince|sciense|sience)\b/g, "science"],
  [/\b(ganit|math|maths|mathematics|mths|mathas)\b/g, "maths"],
  [/\b(bhag|bhaag|part|pt|prt)\b/g, "part"],
  [/\b(bijganit|algebra|alzebra|algebara|aljebra)\b/g, "algebra"],
  [/\b(bhumiti|bhoomiti|geometry|geomentry|geomatry|jometry)\b/g, "geometry"],
  [/\b(itihas|itihaas|history|histroy|histery|civics|rajyashastra)\b/g, "history"],
  [/\bpol(itical)?\.?\s*sci(ence)?\b/g, "history"],
  [/\b(bhugol|bhoogol|geography|geograpy|geogrphy|geo)\b/g, "geography"],
  [/\b(social\s*science|sst|samajik\s*shastra)\b/g, "history geography"],
  [/\b(marathi|marthi|mrathi|marati)\b/g, "marathi"],
  [/\b(hindi|handi|hindee)\b/g, "hindi"],
  [/\b(english|eng|inglish|engish|englsih|englis)\b/g, "english"],
  [/\b(sanskrit|sanskrut|sanskrith)\b/g, "sanskrit"],
  [/\b(kannada|kanada|kanadda|kannad)\b/g, "kannada"],
  [/\b(sami|semi|seme)(?:\s*-?\s*english)?\b/g, "semi"],
  [/\b(medium|meduim|madium|midium|maledium|med|madhyam|madhyama|mdhe|madhe|madhye|mediam)\b/g, "medium"],
  [/\b(prelims?|prellims?|prilims?|premilis|premilies|premils?|prelium|preliminary|practice|practise|sarav|mock)\b/g, "prelim"],
  [/\b(question\s*bank|qbank|qb|prashnapedhi|prashnpedhi)\b/g, "qbank"],
  [/\b(model|predicted|prediction|sample|namuna)\b/g, "model"],
  [/\b(supplementary|supply|suppl?|july|re-?exam|purvani)\b/g, "supp"],
  [/\b(answers?|solutions?|solved|uttar|answer\s*key|ans)\b/g, "answers"],
  [/\b(notes?|guide|digest)\b/g, "notes"],
  [/\b(how\s+to\s+write|kaise\s+likhe|kase\s+lihaych?e|tips|pattern)\b/g, "howto"],
  [/\ball\s*(the\s*)?(subjects?|sub)\b|\bsab\s+subject\b/g, "allsubjects"],
  [/\b(whatsapp|send|pathwa|pathva|bhejo|mail\s+me)\b/g, "send"],
];

const LANGS = ["marathi", "hindi", "english", "urdu"]; // a subject, or a medium when it says so
const CORE = ["maths", "science", "algebra", "geometry", "history", "geography", "science1", "science2"];
const SUBJECT_WORDS = ["algebra", "geometry", "history", "geography", "marathi", "hindi", "english", "sanskrit", "urdu", "german", "arabic"];
const MEDIUM_KEY = { english: "English", marathi: "Marathi", hindi: "Hindi", urdu: "Urdu", kannada: "Kannada", semi: "SemiEnglish" };

/** @param {any} p */
const fkindOf = (p) => (p.kind === "pyq" ? (p.session === "supplementary" ? "supp" : "board") : p.kind);

// Same rule as inMedium() in data.ts: language papers fit every medium; Semi-English = English maths/science
// and Marathi history/geography.
const SEMI_EN = new Set(["algebra", "geometry", "science1", "science2", "maths", "science"]);
const SEMI_MR = new Set(["history", "geography"]);
/** @param {any} p @param {string} m */
function inMedium(p, m) {
  if (!p.medium) return true;
  if (m === "SemiEnglish") return SEMI_EN.has(p.subject) ? p.medium === "English" : SEMI_MR.has(p.subject) ? p.medium === "Marathi" : false;
  return p.medium === m;
}
const BUNDLE = { algebra: "maths", geometry: "maths", science1: "science", science2: "science" };

/**
 * @param {any[]} papers
 * @param {{kinds:string[],mediums:string[],subjects:string[],years:string[]}} v
 * @returns {any[]}
 */
export function matchPapers(papers, v) {
  return papers
    .filter((p) => {
      if (v.kinds.length && !v.kinds.includes(fkindOf(p))) return false;
      if (v.mediums.length && !v.mediums.some((m) => inMedium(p, m))) return false;
      // @ts-ignore
      if (v.subjects.length && !v.subjects.includes(p.subject) && !v.subjects.some((s) => BUNDLE[s] === p.subject)) return false;
      if (v.years.length && !v.years.includes(String(p.year))) return false;
      return true;
    })
    .sort((a, b) => RANK[fkindOf(a)] - RANK[fkindOf(b)] || (b.year ?? 0) - (a.year ?? 0));
}
// Real board papers first, then supplementary, prelims, model papers, question banks.
/** @type {Record<string, number>} */
const RANK = { board: 0, supp: 1, prelim: 2, model: 3, qbank: 4 };

/**
 * @param {string} text
 * @param {any[]} papers  the catalog (data/sscPapers.json or catalog.json)
 * @returns {{ view: {kinds:string[],mediums:string[],subjects:string[],years:string[],q:string}, lang: "en"|"mr", notes: string[], understood: boolean }}
 */
export function understand(text, papers) {
  const raw = String(text || "");
  const deva = (raw.match(/[ऀ-ॿ]/g) || []).length;
  const latin = (raw.match(/[a-z]/gi) || []).length;
  const lang = deva > latin * 0.5 ? "mr" : "en";

  let s = raw.toLowerCase().replace(/[०-९]/g, (d) => String(DEVA_DIGITS.indexOf(d)));
  for (const [from, to] of DEVA) s = s.split(from).join(to);
  // "e.g." / "उदा." copied from the form's example text
  s = s.replace(/\b(e\.?g\.?|eg|उदा\.?)\s/g, " ");
  s = s.replace(/[|/\\;:,.()&+"'!?*_]+/g, " , ");
  for (const [re, to] of WORDS) s = s.replace(re, /** @type {string} */ (to));
  s = s.replace(/\s+/g, " ").trim();
  const toks = s.split(" ");

  const notes = new Set();
  const kinds = new Set();
  const mediums = new Set();
  const subjects = new Set();
  const years = new Set();
  const boardYears = [...new Set(papers.filter((p) => p.kind === "pyq").map((p) => p.year))].sort((a, b) => b - a);

  // ---- years ----
  // ranges: "2018 to 2026", "2018-2026", "2023 - 2025"
  for (const m of s.matchAll(/\b(20[12]\d)\s*(?:to|-|–|till|upto|up to)\s*(20[12]\d)\b/g)) {
    const [a, b] = [+m[1], +m[2]].sort();
    for (let y = a; y <= b; y++) years.add(y);
  }
  // "2024-25" (a prelim session) -> 2024 and 2025
  for (const m of s.matchAll(/\b(20[12]\d)\s*-\s*(\d{2})\b/g)) {
    years.add(+m[1]);
    years.add(2000 + +m[2]);
  }
  for (const m of s.matchAll(/\b(20[12]\d)\b/g)) years.add(+m[1]);
  const named = new Set(years); // years the student wrote, not "last N years"
  // "march 22", "year 24"
  for (const m of s.matchAll(/\b(?:march|mar|feb|february|year|sal|saal)\s+(1[89]|2[0-7])\b/g)) years.add(2000 + +m[1]);
  // "last 5 years", "5 years", "last 10 yrs"
  const lastN = s.match(/\b(?:last|previous|past|magil|mage)?\s*(\d{1,2})\s*(?:years?|yrs?|वर्ष\S*|sal|saal)\b/);
  if (lastN && !years.size) boardYears.slice(0, Math.min(+lastN[1], boardYears.length)).forEach((y) => years.add(y));
  if (named.has(2021)) notes.add("covid2021");
  if ([...named].some((y) => y < 2019)) notes.add("old");
  if (years.has(2027)) kinds.add("model"); // 2027 has only model papers so far

  // ---- paper types ----
  for (const k of ["prelim", "qbank", "model", "supp"]) if (toks.includes(k)) kinds.add(k);
  for (const k of ["answers", "notes", "howto", "send"]) if (toks.includes(k)) notes.add(k);
  if (toks.includes("allsubjects")) notes.add("all");

  // ---- subjects: maths/science with their part numbers ----
  const isNum = (/** @type {string} */ t) => /^(1|2|i|ii|one|two|1st|2nd|first|second)$/.test(t);
  const partOf = (/** @type {string} */ t) => (/^(1|i|one|1st|first)$/.test(t) ? 1 : 2);
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (t !== "maths" && t !== "science") continue;
    // look ahead past "part", ",", "and" for 1 / 2
    const parts = new Set();
    for (let j = i + 1; j < Math.min(toks.length, i + 6); j++) {
      const u = toks[j];
      if (u === "part" || u === "," || u === "and" || u === "va" || u === "व" || u === "-") continue;
      if (/^(1|2)(?:,?(1|2))?$/.test(u) && u.length > 1) {
        for (const c of u.replace(",", "")) parts.add(+c);
        continue;
      }
      if (isNum(u)) {
        parts.add(partOf(u));
        continue;
      }
      if (/^m?[12]$/.test(u)) continue;
      break;
    }
    const [a, b] = t === "maths" ? ["algebra", "geometry"] : ["science1", "science2"];
    if (!parts.size || parts.has(1)) subjects.add(a);
    if (!parts.size || parts.has(2)) subjects.add(b);
  }
  if (/\bm1\b/.test(s)) subjects.add("algebra");
  if (/\bm2\b/.test(s)) subjects.add("geometry");
  if (/\b(physics|chemistry)\b/.test(s)) subjects.add("science1");
  if (/\b(biology|bio)\b/.test(s)) subjects.add("science2");
  for (const w of ["algebra", "geometry", "history", "geography", "sanskrit", "german", "arabic"]) if (toks.includes(w)) subjects.add(w);

  // ---- mediums, and language words that are subjects ----
  if (toks.includes("semi")) mediums.add("SemiEnglish");
  if (toks.includes("kannada")) mediums.add("Kannada");
  const near = (/** @type {number} */ i) => toks.slice(i + 1, i + 3).includes("medium");
  const langHits = toks.map((t, i) => (LANGS.includes(t) ? i : -1)).filter((i) => i >= 0);
  const hasCore = [...subjects].some((x) => CORE.includes(x));
  for (const i of langHits) {
    const w = toks[i];
    if (near(i)) mediums.add(MEDIUM_KEY[/** @type {"english"} */ (w)]);
    // "english maths 2024": with a maths/science/history/geography subject and no medium named yet, a lone
    // language word is the medium. Otherwise it is the language paper.
    else if (hasCore && !mediums.size && !toks.slice(i + 1, i + 3).some((u) => /^(1st|2nd|3rd|first|second|third|lang|language)$/.test(u)))
      mediums.add(MEDIUM_KEY[/** @type {"english"} */ (w)]);
    else subjects.add(w);
  }
  // "semi english" was folded into "semi", so a following "english" is not an English paper request
  if (mediums.has("SemiEnglish")) mediums.delete("English");
  // Kannada and Semi-English have no language papers of their own; "all subjects" means no subject filter.
  if (notes.has("all")) subjects.clear();

  const view = {
    kinds: [...kinds].filter((k) => papers.some((p) => fkindOf(p) === k)),
    mediums: [...mediums],
    subjects: [...subjects].filter((x) => SUBJECT_WORDS.includes(x) || ["science1", "science2"].includes(x)),
    years: [...years].sort((a, b) => b - a).map(String),
    q: "",
  };
  const understood = Boolean(view.kinds.length || view.mediums.length || view.subjects.length || view.years.length);
  return { view, lang, notes: [...notes], understood };
}
