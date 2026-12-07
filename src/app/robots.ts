import type { MetadataRoute } from "next";
import { site } from "@/config/site";

// /robots.txt: let search engines read the public pages, keep them out of the dashboard and
// the sign-in plumbing, and point them to the sitemap.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/auth/"],
    },
    sitemap: `${site.url}/sitemap.xml`,
    host: site.url,
  };
}
