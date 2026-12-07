import type { MetadataRoute } from "next";
import { site } from "@/config/site";
import { listPosts } from "@/lib/content";

// /sitemap.xml: the public pages Google should know about, on the site's own domain.
// Albums and photos are reached from these pages by their links.
const PAGES: { path: string; priority: number }[] = [
  { path: "/", priority: 1 },
  { path: "/gallery", priority: 0.9 },
  { path: "/albums", priority: 0.9 },
  { path: "/about", priority: 0.8 },
  { path: "/blog", priority: 0.7 },
  { path: "/achievements", priority: 0.6 },
  { path: "/gear", priority: 0.5 },
  { path: "/contact", priority: 0.6 },
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pages: MetadataRoute.Sitemap = PAGES.map(({ path, priority }) => ({
    url: path === "/" ? site.url : `${site.url}${path}`,
    changeFrequency: "weekly",
    priority,
  }));
  // Journal posts. If the database can't be reached, the sitemap still lists the main pages.
  const posts = await listPosts().catch(() => []);
  return [
    ...pages,
    ...posts.map((p) => ({ url: `${site.url}/blog/${encodeURIComponent(p.slug)}`, changeFrequency: "monthly" as const, priority: 0.5 })),
  ];
}
