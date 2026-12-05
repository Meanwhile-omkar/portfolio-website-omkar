/** @type {import('next').NextConfig} */

// SSC paper PDFs are served by Cloudflare (free bandwidth) from the separate ssc-board-papers repo.
// Old links under /ssc-board-papers/pdf/ (WhatsApp shares, Google results) redirect there, which costs Vercel
// a few hundred bytes instead of the whole PDF.
const SSC_PAPERS_ORIGIN = process.env.SSC_PAPERS_ORIGIN ?? "https://ssc-board-papers.paperkitelabs.workers.dev";

const nextConfig = {
  reactStrictMode: true,
  // Early name of the page; keep old links working.
  async redirects() {
    return [
      { source: "/ssc-boards-pyqs", destination: "/ssc-board-papers", permanent: true },
      { source: "/ssc-board-papers/pdf/:path*", destination: `${SSC_PAPERS_ORIGIN}/:path*`, permanent: true },
      { source: "/ssc-boards-pyqs/:path*", destination: "/ssc-board-papers/:path*", permanent: true },
    ];
  },
};

module.exports = nextConfig;
