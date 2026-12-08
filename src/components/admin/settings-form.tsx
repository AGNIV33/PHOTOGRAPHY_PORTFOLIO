"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { discardPortrait, getPreviewUploadSignature, saveSettings } from "@/app/admin/content-actions";
import type { Settings } from "@/lib/content";
import { uploadToCloudinary } from "@/lib/upload-client";

type TextField = Exclude<keyof Settings, "portrait">;

export function SettingsForm({ initial, portraitPreview }: { initial: Settings; portraitPreview: string | null }) {
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [preview, setPreview] = useState(portraitPreview);
  const [progress, setProgress] = useState<number | null>(null);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);
  // Portraits uploaded in this visit; any that end up unused are deleted again.
  const uploaded = useRef<string[]>([]);

  const field = (name: TextField) => ({
    value: values[name],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setValues({ ...values, [name]: e.target.value }),
  });

  async function pickPortrait(file: File | undefined) {
    if (!file) return;
    setError("");
    setProgress(0);
    try {
      const sig = await getPreviewUploadSignature();
      const up = await uploadToCloudinary(file, sig, setProgress);
      uploaded.current.push(up.public_id);
      setValues((v) => ({ ...v, portrait: up.public_id }));
      setPreview(URL.createObjectURL(file));
      setMsg("Portrait uploaded. Press Save to show it on the website.");
    } catch (e) {
      setError(e instanceof Error ? e.message : "The picture could not be uploaded.");
    } finally {
      setProgress(null);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <form
      className="grid gap-8 max-w-3xl"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          try {
            await saveSettings(values);
            const unused = uploaded.current.filter((p) => p !== values.portrait);
            uploaded.current = [];
            await Promise.all(unused.map((p) => discardPortrait(p)));
            setError("");
            setMsg("Saved. The website shows the new details now.");
            router.refresh();
          } catch (err) {
            setMsg("");
            setError(err instanceof Error ? err.message : "Something went wrong");
          }
        });
      }}
    >
      <p className="text-[var(--ink-2)]">
        Everything here appears on the About page (suvrajitphotography.com/about), which you can share as your portfolio. Leave a box empty to
        hide it.
      </p>

      <section className="admin-panel grid gap-4">
        <span className="kicker">Profile</span>
        <div className="grid gap-3">
          <span className="label">Your portrait</span>
          {preview ? (
            <div className="post-cover-edit portrait-edit">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={preview} alt="" />
              <div className="flex flex-wrap gap-3">
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => fileRef.current?.click()} disabled={progress !== null}>
                  {progress === null ? "Change portrait" : `Uploading… ${Math.round(progress * 100)}%`}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    setValues({ ...values, portrait: "" });
                    setPreview(null);
                  }}
                >
                  Remove portrait
                </button>
              </div>
            </div>
          ) : (
            <div>
              <button type="button" className="btn btn-ghost" onClick={() => fileRef.current?.click()} disabled={progress !== null}>
                {progress === null ? "Choose a portrait" : `Uploading… ${Math.round(progress * 100)}%`}
              </button>
            </div>
          )}
          <span className="text-[14px] text-[var(--ink-2)]">
            A photo of you, ideally upright. It is also the picture people see when the About link is shared on WhatsApp or Facebook.
          </span>
          <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => pickPortrait(e.target.files?.[0])} />
        </div>
        <label className="grid gap-1.5">
          <span className="label">One line about you</span>
          <input className="field" {...field("headline")} placeholder="Street photographer documenting everyday life in Kolkata" />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1.5">
            <span className="label">City</span>
            <input className="field" {...field("city")} placeholder="Kolkata" />
          </label>
          <label className="grid gap-1.5">
            <span className="label">Photographing since (year)</span>
            <input className="field" inputMode="numeric" maxLength={4} {...field("started_year")} placeholder="1998" />
          </label>
        </div>
        <label className="grid gap-1.5">
          <span className="label">What you photograph</span>
          <input className="field" {...field("genres")} placeholder="Street, Documentary, Portraits, Travel" />
          <span className="text-[14px] text-[var(--ink-2)]">Separate with commas.</span>
        </label>
        <label className="grid gap-1.5">
          <span className="label">Languages you speak</span>
          <input className="field" {...field("languages")} placeholder="Bengali, English, Hindi" />
        </label>
        <label className="grid gap-1.5">
          <span className="label">Available for</span>
          <input className="field" {...field("available_for")} placeholder="Photo walks, Workshops, Exhibitions, Commissions" />
          <span className="text-[14px] text-[var(--ink-2)]">Separate with commas.</span>
        </label>
      </section>

      <section className="admin-panel grid gap-4">
        <span className="kicker">Your story</span>
        <label className="grid gap-1.5">
          <span className="label">About you</span>
          <textarea className="field post-body-field" rows={12} {...field("about")} placeholder="I started photographing the streets of Kolkata in…" />
          <span className="text-[14px] text-[var(--ink-2)]">Leave an empty line between paragraphs. The first paragraph is shown larger.</span>
        </label>
        <label className="grid gap-1.5">
          <span className="label">A short quote about how you work</span>
          <textarea className="field" rows={3} {...field("statement")} placeholder="I wait for the moment the street forgets I am there." />
        </label>
        <span className="text-[14px] text-[var(--ink-2)]">
          Awards, exhibitions and cameras are added on the Achievements and Gear pages. The About page shows them automatically.
        </span>
      </section>

      <section className="admin-panel grid gap-4">
        <span className="kicker">Work and education</span>
        <label className="grid gap-1.5">
          <span className="label">Current work</span>
          <input className="field" {...field("current_work")} placeholder="Freelance photographer / Retired from …" />
        </label>
        <label className="grid gap-1.5">
          <span className="label">Work history</span>
          <textarea className="field" rows={4} {...field("work_history")} placeholder={"1990 – 2020 · Job title, Company, City\n2020 – now · Freelance photographer"} />
          <span className="text-[14px] text-[var(--ink-2)]">One job per line.</span>
        </label>
        <label className="grid gap-1.5">
          <span className="label">Education</span>
          <textarea className="field" rows={4} {...field("education")} placeholder={"1985 · B.Com, University of Calcutta\n1982 · Higher Secondary, School name"} />
          <span className="text-[14px] text-[var(--ink-2)]">One per line.</span>
        </label>
        <label className="grid gap-1.5">
          <span className="label">Photography courses and workshops</span>
          <textarea className="field" rows={3} {...field("training")} placeholder="2015 · Street photography workshop, Name of organiser" />
          <span className="text-[14px] text-[var(--ink-2)]">One per line.</span>
        </label>
        <label className="grid gap-1.5">
          <span className="label">Clubs and memberships</span>
          <textarea className="field" rows={3} {...field("memberships")} placeholder="Member, Name of photography club (since 2010)" />
          <span className="text-[14px] text-[var(--ink-2)]">One per line.</span>
        </label>
        <label className="grid gap-1.5">
          <span className="label">Skills</span>
          <input className="field" {...field("skills")} placeholder="Black and white, Low light, Lightroom, Darkroom printing" />
          <span className="text-[14px] text-[var(--ink-2)]">Separate with commas.</span>
        </label>
      </section>

      <section className="admin-panel grid gap-4">
        <span className="kicker">Personal details</span>
        <span className="text-[14px] text-[var(--ink-2)]">These are shown publicly on the About page. Fill only what you are happy for anyone to see.</span>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="grid gap-1.5">
            <span className="label">Born</span>
            <input className="field" {...field("born")} placeholder="1965, Kolkata" />
          </label>
          <label className="grid gap-1.5">
            <span className="label">Hometown</span>
            <input className="field" {...field("hometown")} placeholder="Kolkata, West Bengal" />
          </label>
          <label className="grid gap-1.5">
            <span className="label">Nationality</span>
            <input className="field" {...field("nationality")} placeholder="Indian" />
          </label>
          <label className="grid gap-1.5">
            <span className="label">Marital status</span>
            <input className="field" {...field("marital_status")} placeholder="Married" />
          </label>
        </div>
        <label className="grid gap-1.5">
          <span className="label">Family</span>
          <input className="field" {...field("family")} placeholder="Married, one son" />
        </label>
        <label className="grid gap-1.5">
          <span className="label">Hobbies and interests</span>
          <input className="field" {...field("hobbies")} placeholder="Music, Travel, Reading" />
          <span className="text-[14px] text-[var(--ink-2)]">Separate with commas.</span>
        </label>
      </section>

      <section className="admin-panel grid gap-4">
        <span className="kicker">Contact and links</span>
        <label className="grid gap-1.5">
          <span className="label">Email shown on the Contact and About pages</span>
          <input className="field" type="email" {...field("email")} placeholder="name@example.com" />
        </label>
        <label className="grid gap-1.5">
          <span className="label">Instagram link</span>
          <input className="field" {...field("instagram")} placeholder="https://www.instagram.com/yourname" />
        </label>
        <label className="grid gap-1.5">
          <span className="label">WhatsApp</span>
          <input className="field" {...field("whatsapp")} placeholder="https://wa.me/919876543210 or just the number: +91 98765 43210" />
        </label>
        <label className="grid gap-1.5">
          <span className="label">Facebook link</span>
          <input className="field" {...field("facebook")} placeholder="https://www.facebook.com/yourname" />
        </label>
        <label className="grid gap-1.5">
          <span className="label">YouTube link</span>
          <input className="field" {...field("youtube")} placeholder="https://www.youtube.com/@yourname" />
        </label>
        <span className="text-[14px] text-[var(--ink-2)]">Until a link is added, its icon in the website footer stays greyed out. WhatsApp is already filled in; change it here any time.</span>
      </section>

      <div className="publish-bar">
        <span className="text-[14px] mr-auto" role="status">
          {error ? <span className="text-[var(--safelight)]">{error}</span> : msg}
        </span>
        <button type="submit" className="btn btn-primary" disabled={pending || progress !== null}>
          {pending ? "Saving…" : "Save"}
        </button>
      </div>
    </form>
  );
}
