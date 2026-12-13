"use client";

import { useMemo } from "react";
import Doodle from "@/components/sketch/Doodle";
import Sketch from "@/components/sketch/Sketch";
import type { Shape } from "@/lib/rough";
import { MEDIUMS, T, type Lang } from "./i18n";
import type { View } from "./SscLibrary";
import { track } from "./track";

// What students see when the filters match nothing. Most of these dead ends were year 2021 (no board exam: COVID-19),
// so the screen says why, then offers the closest papers that do exist, so nobody leaves on an empty list.

type Why = "covid2021" | "covid2020geo" | "search" | "gap";
type Pick = { key: string; label: string; view: View; n: number };

const W = {
  en: {
    covid2021H: "There was no board exam in March 2021",
    covid2021: (n: number) =>
      `COVID-19 kept schools closed, so the Maharashtra Board cancelled the SSC exam of March 2021. Students got marks from their school's assessment instead. So there is no March 2021 paper, in any medium or subject. Only the September 2021 supplementary exam was held, and I have ${n} English-medium papers from it.`,
    covid2020H: "The March 2020 Geography paper was cancelled",
    covid2020:
      "It was due on 23 March 2020, just as the COVID-19 lockdown began, and the Board cancelled it. Every other 2020 paper was held, so those are all here.",
    gapH: "I don't have this paper yet",
    gap: "Not every year is online for every medium. These are the closest papers I have:",
    searchH: (q: string) => `Nothing matched “${q}”`,
    search: "Try fewer words, or one of these:",
    tryNext: "Practise with these instead:",
    stamp: "CANCELLED",
    sept2021: "September 2021 exam",
    allMediums: "All mediums",
    allSubjects: "All subjects",
    allTypes: "All paper types",
    qbank: "SCERT question bank",
    clearSearch: "Clear the search",
    ask: "Ask me to find this paper",
    askText: (what: string) => `Please add: ${what}`,
  },
  mr: {
    covid2021H: "मार्च २०२१ मध्ये बोर्ड परीक्षा झालीच नाही",
    covid2021: (n: number) =>
      `कोविड-१९ मुळे शाळा बंद होत्या, म्हणून महाराष्ट्र बोर्डाने मार्च २०२१ ची दहावीची परीक्षा रद्द केली. विद्यार्थ्यांना शाळेच्या मूल्यमापनावरून गुण दिले गेले. त्यामुळे मार्च २०२१ ची कोणत्याही माध्यमाची किंवा विषयाची प्रश्नपत्रिका अस्तित्वातच नाही. फक्त सप्टेंबर २०२१ ची पुरवणी परीक्षा झाली, आणि तिच्या इंग्रजी माध्यमाच्या ${mrDigits(n)} प्रश्नपत्रिका माझ्याकडे आहेत.`,
    covid2020H: "मार्च २०२० चा भूगोलाचा पेपर रद्द झाला होता",
    covid2020:
      "हा पेपर २३ मार्च २०२० ला होणार होता, नेमका कोविड-१९ लॉकडाउन सुरू होत असताना, आणि बोर्डाने तो रद्द केला. २०२० चे बाकी सर्व पेपर झाले, ते सगळे इथे आहेत.",
    gapH: "ही प्रश्नपत्रिका अजून माझ्याकडे नाही",
    gap: "प्रत्येक माध्यमाची प्रत्येक वर्षाची प्रश्नपत्रिका अजून ऑनलाइन नाही. सर्वात जवळच्या प्रश्नपत्रिका या आहेत:",
    searchH: (q: string) => `“${q}” शी जुळणारे काही सापडले नाही`,
    search: "कमी शब्द लिहून पहा, किंवा यापैकी एक निवडा:",
    tryNext: "त्याऐवजी यांचा सराव करा:",
    stamp: "रद्द",
    sept2021: "सप्टेंबर २०२१ परीक्षा",
    allMediums: "सर्व माध्यमे",
    allSubjects: "सर्व विषय",
    allTypes: "सर्व प्रकार",
    qbank: "SCERT प्रश्नपेढी",
    clearSearch: "शोध काढा",
    ask: "ही प्रश्नपत्रिका शोधून द्यायला सांगा",
    askText: (what: string) => `कृपया ही प्रश्नपत्रिका टाका: ${what}`,
  },
};

// An exam paper with worried eyes and a face mask, and a small virus floating by. 130 x 116 box.
const MASKED_PAPER: Shape[] = [
  { t: "poly", pts: [[22, 10], [94, 5], [99, 108], [27, 113]], o: { fill: "#ffffff", fillStyle: "solid" } },
  { t: "line", x1: 34, y1: 22, x2: 82, y2: 19 },
  { t: "line", x1: 35, y1: 31, x2: 66, y2: 29, o: { strokeWidth: 1.6 } },
  // worried eyebrows and eyes
  { t: "line", x1: 40, y1: 48, x2: 50, y2: 43, o: { strokeWidth: 2.4 } },
  { t: "line", x1: 80, y1: 47, x2: 70, y2: 42, o: { strokeWidth: 2.4 } },
  { t: "ellipse", cx: 46, cy: 55, w: 7, h: 8, o: { fill: "#1d1d1f", fillStyle: "solid" } },
  { t: "ellipse", cx: 74, cy: 54, w: 7, h: 8, o: { fill: "#1d1d1f", fillStyle: "solid" } },
  // mask, pleats and ear loops
  { t: "path", d: "M33 64 Q60 58 88 63 L85 88 Q60 98 36 89 Z", o: { fill: "#18a0fb", hachureGap: 4.5, fillWeight: 1.6 } },
  { t: "line", x1: 39, y1: 71, x2: 83, y2: 70, o: { strokeWidth: 1.6 } },
  { t: "line", x1: 39, y1: 79, x2: 82, y2: 78, o: { strokeWidth: 1.6 } },
  { t: "line", x1: 33, y1: 66, x2: 24, y2: 58 },
  { t: "line", x1: 88, y1: 65, x2: 97, y2: 56 },
  // virus
  { t: "ellipse", cx: 116, cy: 18, w: 16, h: 16, o: { fill: "#1bc47d", hachureGap: 3.5 } },
  // spikes with round tips, all the way round
  ...[0, 45, 90, 135, 180, 225, 270, 315].flatMap((deg): Shape[] => {
    const a = (deg * Math.PI) / 180;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    return [
      { t: "line", x1: 116 + 8 * c, y1: 18 + 8 * s, x2: 116 + 13 * c, y2: 18 + 13 * s, o: { strokeWidth: 1.8 } },
      { t: "ellipse", cx: 116 + 14.5 * c, cy: 18 + 14.5 * s, w: 3.5, h: 3.5, o: { fill: "#1d1d1f", fillStyle: "solid", strokeWidth: 1 } },
    ];
  }),
];
const mrDigits = (n: number) => String(n).replace(/\d/g, (d) => "०१२३४५६७८९"[Number(d)]);

const key = (v: View) => [v.kinds, v.mediums, v.subjects, v.years].map((x) => [...x].sort().join(",")).join("|") + "|" + v.q.trim();

export default function NoPapers({
  view,
  qYears,
  lang,
  yearOptions,
  find,
  title,
  apply,
  reset,
}: {
  view: View;
  /** Years typed in the search box ("2021 maths" counts as 2021). */
  qYears: number[];
  lang: Lang;
  /** Years that have board papers, newest first. */
  yearOptions: number[];
  /** The papers a view would show. */
  find: (v: View) => { path: string }[];
  /** Heading for a view, e.g. "SSC Geography Board Papers 2023 · English medium". */
  title: (v: View) => string;
  apply: (v: View) => void;
  reset: () => void;
}) {
  const w = W[lang];
  const t = T[lang];
  const q = view.q.trim();
  const years = [...view.years.map(Number), ...qYears];
  const why: Why = years.includes(2021)
    ? "covid2021"
    : years.includes(2020) && view.subjects.includes("geography")
      ? "covid2020geo"
      : q && !view.kinds.length && !view.mediums.length && !view.subjects.length && !view.years.length
        ? "search"
        : "gap";
  const sept2021 = useMemo(() => find({ kinds: ["supp"], mediums: [], subjects: [], years: ["2021"], q: "" }).length, [find]);

  const picks = useMemo(() => {
    const out: Pick[] = [];
    // Each suggestion must lead somewhere new: not the same filters, and not the same papers as one already offered.
    const seen = new Set([key(view)]);
    const add = (k: string, label: string, v: View) => {
      if (seen.has(key(v))) return false;
      const ps = find(v);
      const sig = ps.map((p) => p.path).sort().join("|");
      if (!ps.length || seen.has(sig)) return false;
      seen.add(key(v)).add(sig);
      out.push({ key: k, label, view: v, n: ps.length });
      return true;
    };
    // The year the student wanted (or the searched one), to find the nearest years that exist.
    const target = years.length ? Math.min(...years) : null;
    const base = qYears.length ? { ...view, q: "" } : view; // a typed year would override the year chips

    if (why === "covid2021") {
      add("sept2021", w.sept2021, { ...base, kinds: ["supp"], mediums: [], years: ["2021"] }) ||
        add("sept2021", w.sept2021, { kinds: ["supp"], mediums: [], subjects: [], years: ["2021"], q: "" });
    }
    if (target) {
      const near = yearOptions
        .filter((y) => y !== 2021 && !years.includes(y))
        .sort((a, b) => Math.abs(a - target) - Math.abs(b - target) || b - a);
      let shownYears = 0;
      for (const y of near) {
        if (shownYears >= 2) break;
        if (add(`year_${y}`, String(y), { ...base, years: [String(y)] })) shownYears++;
      }
    }
    if (view.mediums.length) {
      let shownMeds = 0;
      for (const m of MEDIUMS) {
        if (shownMeds >= 2 || view.mediums.includes(m.key)) continue;
        if (add(`medium_${m.key}`, m[lang], { ...base, mediums: [m.key] })) shownMeds++;
      }
    }
    if (view.subjects.length) add("all_subjects", w.allSubjects, { ...base, subjects: [] });
    if (view.kinds.length) add("all_types", w.allTypes, { ...base, kinds: [] });
    if (view.subjects.length) {
      add("qbank", w.qbank, { kinds: ["qbank"], mediums: view.mediums, subjects: view.subjects, years: [], q: "" }) ||
        add("qbank", w.qbank, { kinds: ["qbank"], mediums: [], subjects: view.subjects, years: [], q: "" });
    }
    if (q) add("clear_search", w.clearSearch, { ...view, q: "" });
    if (view.mediums.length && out.length < 3) add("all_mediums", w.allMediums, { ...base, mediums: [] });
    return out.slice(0, 6);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key(view), qYears.join(), lang, find, why]);

  const covid = why === "covid2021" || why === "covid2020geo";
  const heading = why === "covid2021" ? w.covid2021H : why === "covid2020geo" ? w.covid2020H : why === "search" ? w.searchH(q) : w.gapH;
  const body = why === "covid2021" ? w.covid2021(sept2021) : why === "covid2020geo" ? w.covid2020 : why === "search" ? w.search : w.gap;

  function go(p: Pick) {
    track("empty_pick", { pick: p.key, why });
    apply(p.view);
  }
  function ask() {
    track("empty_ask", { why });
    const box = document.getElementById("talk-message") as HTMLTextAreaElement | null;
    // The form owns its text (React state), so it fills itself in from this event.
    window.dispatchEvent(new CustomEvent("ssc-ask", { detail: w.askText(title(view)) }));
    document.getElementById("talk")?.scrollIntoView({ behavior: "smooth", block: "start" });
    setTimeout(() => box?.focus({ preventScroll: true }), 700);
  }

  return (
    <div className="mx-auto grid max-w-xl justify-items-center gap-4 py-8 text-center md:py-12" data-why={why}>
      {covid ? (
        <div className="relative">
          <Sketch w={130} h={116} shapes={MASKED_PAPER} seed={7} style={{ width: 150, height: 134 }} />
          <span
            aria-hidden
            className="font-marker absolute -right-12 bottom-1 -rotate-[12deg] whitespace-nowrap rounded-md border-[3px] border-orange bg-white/90 px-2 text-[19px] leading-tight tracking-wide text-orange"
          >
            {w.stamp} {why === "covid2021" ? 2021 : 2020}
          </span>
        </div>
      ) : (
        <Doodle name="magnifier" size={84} seed={5} />
      )}
      <h3 className="font-marker text-[28px] leading-tight text-ink md:text-[34px]">{heading}</h3>
      <p className="text-[15px] leading-relaxed text-ink-soft md:text-[16px]">{body}</p>

      {picks.length > 0 && (
        <div className="grid justify-items-center gap-2">
          {covid && <p className="font-note text-[19px] text-ink">{w.tryNext}</p>}
          <div className="flex flex-wrap justify-center gap-2">
            {picks.map((p) => (
              <button
                key={p.key}
                type="button"
                onClick={() => go(p)}
                className="rounded-full border-2 border-ink bg-white px-3.5 py-1.5 text-[14px] font-semibold text-ink shadow-[2px_2px_0_#1d1d1f] transition-transform hover:-translate-y-0.5 active:translate-y-0"
              >
                {p.label} <span className="font-normal text-ink-faint">· {t.count(p.n)}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 pt-1">
        {!covid && (
          <button type="button" onClick={ask} className="btn-blue !px-4 !py-2 !text-[14px]">
            {w.ask}
          </button>
        )}
        <button type="button" onClick={reset} className="btn-ghost">
          {t.reset}
        </button>
      </div>
    </div>
  );
}
