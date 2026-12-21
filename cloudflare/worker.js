// Cloudflare Worker in front of the static site (out/). Cloudflare serves the pages and files itself, free and
// without a request limit; this script runs only for the old links below (see run_worker_first in wrangler.jsonc),
// doing what the redirects in next.config.js did on Vercel.
const PDF_ORIGIN = "https://ssc-board-papers.paperkitelabs.workers.dev";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname;

    // Old PDF links (WhatsApp shares, Google results) now live on the PDF Worker.
    if (path.startsWith("/ssc-board-papers/pdf/")) {
      return Response.redirect(PDF_ORIGIN + path.slice("/ssc-board-papers/pdf".length) + url.search, 308);
    }
    // Early name of the page.
    if (path === "/ssc-boards-pyqs" || path.startsWith("/ssc-boards-pyqs/")) {
      return Response.redirect(url.origin + "/ssc-board-papers" + path.slice("/ssc-boards-pyqs".length) + url.search, 308);
    }
    // Search Console ownership file: must answer 200 at exactly this address. Cloudflare's static handling
    // would otherwise redirect "x.html" to "x" (copy of public/googlea3c35fb1852a34fc.html).
    if (path === "/googlea3c35fb1852a34fc.html") {
      return new Response("google-site-verification: googlea3c35fb1852a34fc.html", {
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
    // Link-preview image (WhatsApp, Google): the built file has no extension, so name its type.
    if (path === "/ssc-board-papers/opengraph-image") {
      const res = await env.ASSETS.fetch(request);
      const headers = new Headers(res.headers);
      if (res.ok) headers.set("content-type", "image/png");
      return new Response(res.body, { status: res.status, headers });
    }
    return env.ASSETS.fetch(request);
  },
};
