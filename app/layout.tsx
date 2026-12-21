import type { Metadata, Viewport } from "next";
import "./globals.css";
import { fontVars } from "./fonts";
import { profile } from "@/data/profile";
import CanvasGlow from "@/components/canvas/CanvasGlow";
import SmoothScroll from "@/components/canvas/SmoothScroll";
import { Analytics } from "@vercel/analytics/next";
import Script from "next/script";

const GTM_ID = "GTM-TJPMQ52V";
import { SITE_DESCRIPTION, SITE_URL } from "@/lib/site";

const TITLE = `${profile.name} · Data Science & Strategy`;

// Search and link-preview metadata only; none of this is rendered on the page.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: TITLE,
  description: SITE_DESCRIPTION,
  applicationName: profile.name,
  authors: [{ name: profile.name, url: SITE_URL }],
  creator: profile.name,
  alternates: { canonical: "/" },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 } },
  openGraph: {
    type: "profile",
    url: "/",
    siteName: profile.name,
    title: TITLE,
    description: SITE_DESCRIPTION,
    locale: "en_IN",
    firstName: profile.first,
    lastName: profile.name.split(" ").slice(1).join(" "),
  },
  twitter: { card: "summary_large_image", title: TITLE, description: SITE_DESCRIPTION },
  formatDetection: { telephone: false, address: false, email: false },
};

// Design direction contract (impeccable). Kept in the built HTML so the finish review can audit it.
const CONTRACT = `
THESIS: a portfolio drawn in a sketchbook. Two places to walk into (a club door, a library shelf) instead of the card grid of projects and timeline of jobs every portfolio ships.
OWN-WORLD: white canvas with a dotted grid (onlines.com.ar), ink #1d1d1f, Figma accents (#ffc700 #18a0fb #ee46d3 #1bc47d #ef5533 #6465ed) as hatched rough.js fills; marker caps (Just Another Hand), handwriting notes (Shantell Sans), Inter for reading; tape, polaroids, stickers, sticky notes.
STORY: visitor learns Omkar works in AI and data science with a product and business head, explores real internships, projects and case wins, then emails, opens LinkedIn, or asks for the résumé by email.
FIRST VIEWPORT: huge "Omkar Haryan." left, one-line intro, blue Email me + LinkedIn + Get my résumé; right, the character waving with a "that's me" arrow and tool stickers.
FORM: pinned by the user's brief (no concept roll).
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, and DESIGN.md
`;

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={fontVars}>
      <body>
        {/* Google Tag Manager (no-JS fallback) */}
        <noscript>
          <iframe src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`} height="0" width="0" style={{ display: "none", visibility: "hidden" }} />
        </noscript>
        <div hidden dangerouslySetInnerHTML={{ __html: `<!--${CONTRACT}-->` }} />
        <CanvasGlow />
        <SmoothScroll>{children}</SmoothScroll>
        {/* Vercel Web Analytics: page views, referrers, countries. No cookies. Only works when hosted on Vercel,
            so the Cloudflare build (STATIC_EXPORT=1) leaves it out. */}
        {process.env.STATIC_EXPORT !== "1" && <Analytics />}
        {/* Google Tag Manager: loads on every page. GA4 itself is configured inside the GTM container. */}
        <Script id="gtm" strategy="afterInteractive">{`
window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}
gtag('js',new Date());
(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${GTM_ID}');
        `}</Script>
      </body>
    </html>
  );
}
