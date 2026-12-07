// Behaviour tracking for the SSC page, sent to Microsoft Clarity (session recordings, heatmaps, funnels)
// and to Google Analytics 4 (daily counts that the nightly backup can save).
// Events become funnel steps in Clarity; tags let you filter recordings (e.g. "medium = Marathi").

type Clarity = ((cmd: string, ...args: unknown[]) => void) & { q?: unknown[] };
declare global {
  interface Window {
    clarity?: Clarity;
    dataLayer?: unknown[];
  }
}

// GA4, through the Google tag that Tag Manager loads. The detail of an event goes into content_id (and
// search_term for searches): both are built-in GA4 dimensions, so nothing has to be registered in GA4.
// GA4 counts its own page views, so ours is not sent.
const GA_SKIP = new Set(["page_view"]);
function ga(event: string, tags?: Record<string, string | number | undefined>) {
  if (typeof window === "undefined" || GA_SKIP.has(event)) return;
  const detail = Object.entries(tags ?? {})
    .filter(([, v]) => v !== undefined && v !== "")
    .map(([k, v]) => (Object.keys(tags ?? {}).length === 1 ? String(v) : `${k}=${v}`))
    .join("; ")
    .slice(0, 100);
  const params: Record<string, string> = { content_type: event };
  if (detail) params.content_id = detail;
  if (tags?.search_text) params.search_term = String(tags.search_text).slice(0, 100);
  window.dataLayer = window.dataLayer || [];
  // gtag only understands the `arguments` object, not an array.
  (function (..._a: unknown[]) {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  })("event", event, params);
}

// Sessions with these events are always kept as recordings (Clarity otherwise samples).
const KEEP = new Set(["paper_download", "paper_view", "no_results", "form_sent", "form_contact_missing", "zip_download", "show_papers"]);

// Events can fire before Clarity's script has loaded (e.g. the jump to the papers on a shared link).
// Create the same queue Clarity's own snippet creates, so those early events are kept and sent once it loads.
function clarity(): Clarity | undefined {
  if (typeof window === "undefined") return undefined;
  if (!window.clarity) {
    const stub = function (...args: unknown[]) {
      (stub.q = stub.q || []).push(args);
    } as Clarity;
    window.clarity = stub;
  }
  return window.clarity;
}

export function track(event: string, tags?: Record<string, string | number | undefined>) {
  try {
    ga(event, tags);
  } catch {}
  const c = clarity();
  if (!c) return;
  try {
    if (tags) for (const [k, v] of Object.entries(tags)) if (v !== undefined && v !== "") c("set", k, String(v));
    c("event", event);
    if (KEEP.has(event)) c("upgrade", event);
  } catch {}
}

export function tag(key: string, value: string | number | undefined) {
  const c = clarity();
  if (!c || value === undefined || value === "") return;
  try {
    c("set", key, String(value));
  } catch {}
}
