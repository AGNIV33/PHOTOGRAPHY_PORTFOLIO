import { Suspense } from "react";
import { AdminGate } from "@/components/admin/admin-gate";
import { SettingsForm } from "@/components/admin/settings-form";
import { adminGetSettings, portraitUrl } from "@/lib/content";

async function About() {
  const initial = await adminGetSettings();
  return <SettingsForm initial={initial} portraitPreview={portraitUrl(initial.portrait)} />;
}

export default function AboutAdminPage() {
  return (
    <Suspense fallback={<p className="label">Loading…</p>}>
      <AdminGate next="/admin/about">
        <About />
      </AdminGate>
    </Suspense>
  );
}
