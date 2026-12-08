import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AboutTabs } from "@/components/about-tabs";
import { PhotoGrid } from "@/components/photo-tile";
import { site } from "@/config/site";
import { getUser } from "@/lib/auth";
import { currentYear, getSettings, linesOf, listAchievements, listGear, listOf, paragraphs, portraitUrl, socialLinks, type Settings } from "@/lib/content";
import { isBackendReady } from "@/lib/env";
import { getHeroImages } from "@/lib/hero-images";
import { listPhotos } from "@/lib/photos";

// The About page doubles as his shareable portfolio page: everything on it is filled in from
// the dashboard (About & links, Achievements, Gear). Empty fields are simply not shown.

function intro(s: Settings) {
  return s.headline || `${site.role}${s.city ? `, ${s.city}` : ""}.`;
}

function shareText(s: Settings) {
  const text = s.headline || paragraphs(s.about)[0] || `${site.role}${s.city ? ` based in ${s.city}` : ""}.`;
  return text.length > 200 ? `${text.slice(0, 197).trimEnd()}…` : text;
}

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  const title = `About ${site.name}`;
  const description = shareText(s);
  const portrait = portraitUrl(s.portrait, "og");
  const fallback = getHeroImages()[0];
  const images = portrait
    ? [{ url: portrait, width: 1200, height: 630, alt: `Portrait of ${site.name}` }]
    : fallback
      ? [{ url: fallback, alt: `A photograph by ${site.name}` }]
      : undefined;
  return {
    title: "About",
    description,
    alternates: { canonical: "/about" },
    openGraph: {
      type: "profile",
      url: "/about",
      siteName: site.siteName,
      locale: "en_IN",
      title,
      description,
      images,
    },
    twitter: { card: images ? "summary_large_image" : "summary", title, description, images: images?.map((i) => i.url) },
  };
}

// Work, education and personal details, like a résumé. Rows without text are left out.
function Resume({ s }: { s: Settings }) {
  type Row = { label: string; value: React.ReactNode };
  const work: Row[] = [];
  const personal: Row[] = [];
  let rows = work;
  const add = (label: string, value: React.ReactNode, show: boolean) => show && rows.push({ label, value });
  const list = (text: string) => (
    <ul className="about-lines">
      {linesOf(text).map((l, i) => (
        <li key={i}>{l}</li>
      ))}
    </ul>
  );
  const tags = (text: string) => (
    <span className="about-tags">
      {listOf(text).map((t) => (
        <span key={t} className="about-tag">{t}</span>
      ))}
    </span>
  );
  add("Current work", s.current_work, !!s.current_work);
  add("Work history", list(s.work_history), linesOf(s.work_history).length > 0);
  add("Education", list(s.education), linesOf(s.education).length > 0);
  add("Courses and workshops", list(s.training), linesOf(s.training).length > 0);
  add("Clubs and memberships", list(s.memberships), linesOf(s.memberships).length > 0);
  add("Skills", tags(s.skills), listOf(s.skills).length > 0);
  rows = personal;
  add("Born", s.born, !!s.born);
  add("Hometown", s.hometown, !!s.hometown);
  add("Nationality", s.nationality, !!s.nationality);
  add("Marital status", s.marital_status, !!s.marital_status);
  add("Family", s.family, !!s.family);
  add("Hobbies and interests", tags(s.hobbies), listOf(s.hobbies).length > 0);
  if (work.length + personal.length === 0) return null;

  const group = (title: string, items: Row[]) =>
    items.length > 0 && (
      <div className="grid gap-3 content-start">
        <h3 className="label">{title}</h3>
        <dl className="contact-facts about-facts">
          {items.map((r) => (
            <div key={r.label}>
              <dt className="label">{r.label}</dt>
              <dd>{r.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    );

  return (
    <section className="about-section" aria-labelledby="about-resume">
      <div className="about-section-head">
        <h2 id="about-resume" className="kicker">Profile</h2>
      </div>
      <div className="about-resume">
        {group("Work and education", work)}
        {group("Personal", personal)}
      </div>
    </section>
  );
}

// Six open photographs, newest first. Needs the visitor's sign-in state, so it streams in.
async function SelectedWork() {
  if (!isBackendReady) return null;
  const user = await getUser();
  const open = (await listPhotos(user, { limit: 24 })).filter((p) => !p.locked).slice(0, 6);
  if (open.length === 0) return null;
  return (
    <section className="about-section" aria-labelledby="about-work">
      <div className="about-section-head">
        <h2 id="about-work" className="kicker">Selected work</h2>
        <Link href="/gallery" className="arrow-link">All photographs</Link>
      </div>
      <PhotoGrid photos={open} />
    </section>
  );
}

export default async function AboutPage() {
  const [s, achievements, gear, year] = await Promise.all([getSettings(), listAchievements(), listGear(), currentYear()]);
  const [lead, ...rest] = paragraphs(s.about);
  const portrait = portraitUrl(s.portrait) ?? getHeroImages()[0];
  const genres = listOf(s.genres);
  const availableFor = listOf(s.available_for);
  const years = s.started_year ? year - Number(s.started_year) : 0;
  const cameras = gear.filter((g) => /camera/i.test(g.kind)).map((g) => g.name);
  const links = [...socialLinks(s), { label: "YouTube", href: s.youtube }].filter((l) => l.href);

  const personJsonLd = {
    "@context": "https://schema.org",
    "@type": "Person",
    name: site.name,
    jobTitle: site.role,
    description: shareText(s),
    url: `${site.url}/about`,
    ...(portraitUrl(s.portrait) ? { image: portraitUrl(s.portrait) } : {}),
    ...(s.city ? { address: { "@type": "PostalAddress", addressLocality: s.city, addressCountry: "IN" } } : {}),
    ...(genres.length ? { knowsAbout: genres } : {}),
    ...(links.length ? { sameAs: links.filter((l) => l.label !== "WhatsApp").map((l) => l.href) } : {}),
  };

  return (
    <div className="wrap">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personJsonLd).replace(/</g, "\\u003c") }}
      />
      {/* The profile comes first (no big "About" heading), so the shared link opens on him. */}
      <div className="about-top">
        <AboutTabs current="/about" />
      </div>

      <div className="about">
        {portrait && (
          <figure className="about-portrait">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={portrait} alt={s.portrait ? `Portrait of ${site.name}` : `A photograph by ${site.name}`} draggable={false} />
          </figure>
        )}

        <div className="grid gap-10">
          <div className="grid gap-3">
            <span className="kicker">{site.role}</span>
            <h1 className="display about-name">{site.name}</h1>
            <p className="about-headline">{intro(s)}</p>
          </div>

          <dl className="contact-facts about-facts">
            {s.city && (
              <div>
                <dt className="label">Based in</dt>
                <dd>{s.city}, India</dd>
              </div>
            )}
            {years > 0 && (
              <div>
                <dt className="label">Experience</dt>
                <dd>
                  {years}+ years, photographing since {s.started_year}
                </dd>
              </div>
            )}
            {genres.length > 0 && (
              <div>
                <dt className="label">Photographs</dt>
                <dd className="about-tags">
                  {genres.map((g) => (
                    <span key={g} className="about-tag">{g}</span>
                  ))}
                </dd>
              </div>
            )}
            {cameras.length > 0 && (
              <div>
                <dt className="label">Shoots with</dt>
                <dd>{cameras.join(", ")}</dd>
              </div>
            )}
            {s.languages && (
              <div>
                <dt className="label">Languages</dt>
                <dd>{s.languages}</dd>
              </div>
            )}
            {availableFor.length > 0 && (
              <div>
                <dt className="label">Available for</dt>
                <dd className="about-tags">
                  {availableFor.map((a) => (
                    <span key={a} className="about-tag">{a}</span>
                  ))}
                </dd>
              </div>
            )}
          </dl>

          <div className="post-body">
            {lead ? (
              <>
                <p className="post-lead serif">{lead}</p>
                {rest.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </>
            ) : (
              <p className="text-[var(--ink-2)]">The photographer&apos;s story will appear here soon.</p>
            )}
          </div>

          {s.statement && (
            <blockquote className="about-quote serif">
              <p>“{s.statement}”</p>
              <footer className="label">{site.name}</footer>
            </blockquote>
          )}

          <div className="flex flex-wrap gap-3">
            <Link href="/gallery" className="btn btn-primary">See the work</Link>
            <Link href="/contact" className="btn btn-ghost">Get in touch</Link>
          </div>
        </div>
      </div>

      <Resume s={s} />

      <Suspense fallback={null}>
        <SelectedWork />
      </Suspense>

      {achievements.length > 0 && (
        <section className="about-section" aria-labelledby="about-highlights">
          <div className="about-section-head">
            <h2 id="about-highlights" className="kicker">Awards and exhibitions</h2>
            <Link href="/achievements" className="arrow-link">All achievements</Link>
          </div>
          <ol className="ledger">
            {achievements.slice(0, 5).map((a) => (
              <li key={a.id} className="ledger-row ledger-row-2">
                <span className="frame-no ledger-year">{a.year || "—"}</span>
                <div className="grid gap-2">
                  <p className="serif ledger-title">{a.title}</p>
                  {a.detail && <p className="text-[var(--ink-2)] max-w-[62ch] whitespace-pre-line">{a.detail}</p>}
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section className="about-section" aria-labelledby="about-contact">
        <div className="about-section-head">
          <h2 id="about-contact" className="kicker">Contact</h2>
          <Link href="/contact" className="arrow-link">Send a message</Link>
        </div>
        <dl className="contact-facts about-facts">
          {s.email && (
            <div>
              <dt className="label">Email</dt>
              <dd>
                <a href={`mailto:${s.email}`} className="arrow-link">{s.email}</a>
              </dd>
            </div>
          )}
          {links.length > 0 && (
            <div>
              <dt className="label">Find me on</dt>
              <dd className="contact-links">
                {links.map((l) => (
                  <a key={l.label} href={l.href} target="_blank" rel="noopener noreferrer" className="arrow-link">
                    {l.label}
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                ))}
              </dd>
            </div>
          )}
        </dl>
      </section>
    </div>
  );
}
