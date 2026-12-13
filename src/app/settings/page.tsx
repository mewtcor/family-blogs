import React from "react";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getSettings } from "@/lib/db";
import ProfileCustomizer from "@/components/ProfileCustomizer";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/");
  const settings = getSettings();

  return (
    <ProfileCustomizer
      user={user}
      siteName={settings.site_name || "Our Family Space"}
    />
  );
}
