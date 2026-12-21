/** @type {import('next').NextConfig} */

// SSC paper PDFs are served by Cloudflare (free bandwidth) from the separate ssc-board-papers repo.
// Old links under /ssc-board-papers/pdf/ (WhatsApp shares, Google results) redirect there, which costs Vercel
// a few hundred bytes instead of the whole PDF.
const SSC_PAPERS_ORIGIN = process.env.SSC_PAPERS_ORIGIN ?? "https://ssc-board-papers.paperkitelabs.workers.dev";

// STATIC_EXPORT=1 builds the whole site as plain files (out/) for Cloudflare, so no server or Vercel is needed.
// Redirects then live in cloudflare/worker.js, because a static build can't run them.
const STATIC = process.env.STATIC_EXPORT === "1";

const nextConfig = {
  reactStrictMode: true,
  ...(STATIC ? { output: "export", trailingSlash: false, images: { unoptimized: true } } : {}),
  // Early name of the page; keep old links working.
  ...(STATIC ? {} : { redirects }),
};

async function redirects() {
  return [
    { source: "/ssc-boards-pyqs", destination: "/ssc-board-papers", permanent: true },
    { source: "/ssc-board-papers/pdf/:path*", destination: `${SSC_PAPERS_ORIGIN}/:path*`, permanent: true },
    { source: "/ssc-boards-pyqs/:path*", destination: "/ssc-board-papers/:path*", permanent: true },
  ];
}

module.exports = nextConfig;
