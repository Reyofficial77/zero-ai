import { SearchClient } from "@/components/search/search-client";
import { getShellContext } from "@/lib/workspace";

export default async function SearchPage() {
  const ctx = await getShellContext();
  return <SearchClient user={ctx.user} quota={ctx.quota} threads={ctx.threads} />;
}
