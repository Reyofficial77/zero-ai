import { NextResponse } from "next/server";
import { z } from "zod";
import { getUserId } from "@/lib/auth";
import { loadUser, type UserRow } from "@/lib/quota";

export const json = (data: unknown, status = 200) => NextResponse.json(data, { status });

const uuidSchema = z.string().uuid();

export function parseUuid(raw: string | null | undefined): string | null {
  const res = uuidSchema.safeParse(raw);
  return res.success ? res.data : null;
}

export async function requireUser(): Promise<
  { user: UserRow; res?: undefined } | { user?: undefined; res: NextResponse }
> {
  const id = await getUserId();
  if (!id) return { res: json({ error: "Unauthorized" }, 401) };
  const user = await loadUser(id);
  if (!user) return { res: json({ error: "Unauthorized" }, 401) };
  return { user };
}
