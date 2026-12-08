import "server-only";
import { createClient as createPlainClient } from "@supabase/supabase-js";
import { cacheLife, cacheTag } from "next/cache";
import { site } from "@/config/site";
import { imageUrl, previewImageUrl } from "@/lib/cloudinary";
import { isBackendReady, isSupabaseConfigured, supabaseAnonKey, supabaseUrl } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/server";

// Journal posts, achievements, gear and the About/contact details.
// They are the same for every visitor, so public reads are cached and the dashboard
// clears the cache (updateTag) whenever the photographer saves.

export const CONTENT_TAGS = {
  posts: "posts",
  achievements: "achievements",
  gear: "gear",
  settings: "settings",
} as const;

export type PostRow = {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  body: string;
  cover_public_id: string | null;
  cover_width: number | null;
  cover_height: number | null;
  published_on: string;
  status: "draft" | "published";
  created_at: string;
};

export type PostView = Omit<PostRow, "cover_public_id"> & {
  cover: { thumb: string; large: string; width: number; height: number } | null;
};

export type AchievementRow = {
  id: string;
  year: string;
  title: string;
  detail: string;
  link: string;
  link_site: string;
  link_title: string;
  link_description: string;
  // Cloudinary id of the picture on the link card ("" when there is none).
  link_image: string;
  position: number;
};

export type AchievementView = Omit<AchievementRow, "link_image"> & { link_image_url: string | null };

export type GearRow = {
  id: string;
  kind: string;
  name: string;
  note: string;
  position: number;
};

export type Settings = {
  about: string;
  city: string;
  email: string;
  instagram: string;
  facebook: string;
  whatsapp: string;
  // About page profile. All optional; an empty field is simply not shown.
  // One line under his name, e.g. "Street photographer".
  headline: string;
  // Cloudinary id of his portrait, in the public previews folder ("" when there is none).
  portrait: string;
  // The year he started photographing, e.g. "1998".
  started_year: string;
  // Comma separated, e.g. "Street, Documentary, Portraits".
  genres: string;
  languages: string;
  // A short quote about how he works.
  statement: string;
  // Comma separated, e.g. "Photo walks, Workshops, Exhibitions".
  available_for: string;
  youtube: string;
  // Résumé details. Lists marked "one per line" become one row each on the page.
  current_work: string;
  work_history: string; // one per line
  education: string; // one per line
  training: string; // one per line
  memberships: string; // one per line
  skills: string; // comma separated
  born: string;
  hometown: string;
  nationality: string;
  marital_status: string;
  family: string;
  hobbies: string; // comma separated
};

const SETTINGS_TEXT_FIELDS = [
  "about", "city", "email", "instagram", "facebook", "whatsapp",
  "headline", "portrait", "started_year", "genres", "languages", "statement", "available_for", "youtube",
  "current_work", "work_history", "education", "training", "memberships", "skills",
  "born", "hometown", "nationality", "marital_status", "family", "hobbies",
] as const satisfies readonly (keyof Settings)[];

// "Street, Documentary" → ["Street", "Documentary"]
export function listOf(text: string) {
  return text
    .split(/[,\n]/)
    .map((s) => s.trim())
    .filter(Boolean);
}

// One entry per line, blank lines skipped.
export function linesOf(text: string) {
  return text
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);
}

// The portrait as a public web link. "og" is the 1200×630 picture shown when the page is shared.
export function portraitUrl(publicId: string, size: "page" | "og" = "page") {
  if (!publicId || !isBackendReady) return null;
  return size === "og" ? previewImageUrl(publicId, { width: 1200, height: 630, crop: "fill", gravity: "face" }) : previewImageUrl(publicId);
}

const POST_FIELDS =
  "id, slug, title, excerpt, body, cover_public_id, cover_width, cover_height, published_on, status, created_at";

// Anonymous reads without cookies, so the results can be cached for everyone.
function publicClient() {
  return createPlainClient(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export function toPostView(row: PostRow): PostView {
  const { cover_public_id, ...rest } = row;
  return {
    ...rest,
    cover:
      cover_public_id && isBackendReady
        ? {
            thumb: imageUrl(cover_public_id, "thumb"),
            large: imageUrl(cover_public_id, "large"),
            width: row.cover_width ?? 3,
            height: row.cover_height ?? 2,
          }
        : null,
  };
}

// "2026-10-26" → "26 October 2026", without time zones getting in the way.
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export function formatDay(day: string) {
  const [y, m, d] = day.split("-").map(Number);
  return y && m && d ? `${d} ${MONTHS[m - 1]} ${y}` : day;
}

// A blank line starts a new paragraph.
export function paragraphs(text: string) {
  return text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}

// ---------- Public (cached) ----------

export async function listPosts(): Promise<PostView[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CONTENT_TAGS.posts);
  if (!isSupabaseConfigured) return [];
  const { data } = await publicClient()
    .from("posts")
    .select(POST_FIELDS)
    .eq("status", "published")
    .order("published_on", { ascending: false })
    .order("created_at", { ascending: false });
  return ((data ?? []) as PostRow[]).map(toPostView);
}

export async function getPost(slug: string): Promise<PostView | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(CONTENT_TAGS.posts);
  if (!isSupabaseConfigured) return null;
  const { data } = await publicClient()
    .from("posts")
    .select(POST_FIELDS)
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();
  return data ? toPostView(data as PostRow) : null;
}

export function toAchievementView(row: AchievementRow): AchievementView {
  const { link_image, ...rest } = row;
  return { ...rest, link_image_url: link_image && isBackendReady ? previewImageUrl(link_image) : null };
}

export async function listAchievements(): Promise<AchievementView[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CONTENT_TAGS.achievements);
  if (!isSupabaseConfigured) return [];
  const { data } = await publicClient().from("achievements").select("*").order("position").order("created_at");
  return ((data ?? []) as AchievementRow[]).map(toAchievementView);
}

export async function listGear(): Promise<GearRow[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CONTENT_TAGS.gear);
  if (!isSupabaseConfigured) return [];
  const { data } = await publicClient().from("gear").select("*").order("position").order("created_at");
  return (data ?? []) as GearRow[];
}

const EMPTY_SETTINGS = Object.fromEntries(SETTINGS_TEXT_FIELDS.map((k) => [k, ""])) as Settings;

const DEFAULT_SETTINGS: Settings = {
  ...EMPTY_SETTINGS,
  city: site.city,
  email: "",
  instagram: site.social.find((s) => s.label === "Instagram")?.href ?? "",
  facebook: site.social.find((s) => s.label === "Facebook")?.href ?? "",
  whatsapp: site.social.find((s) => s.label === "WhatsApp")?.href ?? "",
};

export async function getSettings(): Promise<Settings> {
  "use cache";
  cacheLife("hours");
  cacheTag(CONTENT_TAGS.settings);
  if (!isSupabaseConfigured) return DEFAULT_SETTINGS;
  const { data } = await publicClient()
    .from("site_settings")
    .select("*")
    .eq("id", 1)
    .maybeSingle();
  if (!data) return DEFAULT_SETTINGS;
  // Empty boxes in the dashboard fall back to the defaults.
  const s = { ...DEFAULT_SETTINGS, ...(data as Partial<Settings>) };
  return Object.fromEntries(
    SETTINGS_TEXT_FIELDS.map((k) => [k, (typeof s[k] === "string" && s[k]) || DEFAULT_SETTINGS[k]]),
  ) as Settings;
}

export function socialLinks(s: Settings) {
  return [
    { label: "Instagram", href: s.instagram },
    { label: "WhatsApp", href: s.whatsapp },
    { label: "Facebook", href: s.facebook },
  ];
}

// ---------- Admin (secret key; callers must have checked requireAdmin) ----------

export async function adminListPosts() {
  const { data } = await createAdminClient()
    .from("posts")
    .select(POST_FIELDS)
    .order("published_on", { ascending: false })
    .order("created_at", { ascending: false });
  return (data ?? []) as PostRow[];
}

export async function adminGetPost(id: string) {
  const { data } = await createAdminClient().from("posts").select(POST_FIELDS).eq("id", id).maybeSingle();
  return (data as PostRow | null) ?? null;
}

export async function adminListAchievements() {
  const { data } = await createAdminClient().from("achievements").select("*").order("position").order("created_at");
  return (data ?? []) as AchievementRow[];
}

export async function adminListGear() {
  const { data } = await createAdminClient().from("gear").select("*").order("position").order("created_at");
  return (data ?? []) as GearRow[];
}

export async function adminGetSettings(): Promise<Settings> {
  const { data } = await createAdminClient().from("site_settings").select("*").eq("id", 1).maybeSingle();
  const saved = (data as Partial<Settings> | null) ?? {};
  const row = Object.fromEntries(
    SETTINGS_TEXT_FIELDS.map((k) => [k, typeof saved[k] === "string" ? saved[k] : ""]),
  ) as Settings;
  // Show the number that is already live, so the dashboard form is never confusingly empty.
  return { ...row, whatsapp: row.whatsapp || DEFAULT_SETTINGS.whatsapp };
}

// The year for the footer. Cached for a day so the page can still be prerendered.
export async function currentYear(): Promise<number> {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}
