import type { MetadataRoute } from "next";

// Made once at build time, so the site can also be served as plain files.
export const dynamic = "force-static";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
