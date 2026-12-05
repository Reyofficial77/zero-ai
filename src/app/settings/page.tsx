import { SettingsClient } from "@/components/settings/settings-client";
import { getShellContext } from "@/lib/workspace";

export default async function SettingsPage() {
  const ctx = await getShellContext();
  return <SettingsClient user={ctx.user} quota={ctx.quota} threads={ctx.threads} />;
}
