import { put } from "@vercel/blob";
import { json, requireUser } from "@/lib/api";
import { rateLimit } from "@/lib/rate-limit";

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "application/pdf",
  "application/json",
  "text/plain",
  "text/markdown",
  "text/csv",
  "text/javascript",
  "application/typescript",
  "text/css",
]);

export async function POST(req: Request) {
  const { user, res } = await requireUser();
  if (res) return res;

  const rl = await rateLimit(`upload:${user.id}`, 15, 60);
  if (!rl.ok) return json({ error: "Too many uploads. Try again shortly." }, 429);

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return json({ error: "No file uploaded" }, 400);
  if (file.size > MAX_BYTES) return json({ error: "File exceeds 10 MB limit" }, 400);

  const type = (file.type || "text/plain").split(";")[0].trim().toLowerCase();
  if (!ALLOWED_TYPES.has(type)) {
    return json({ error: `Unsupported file type: ${type}` }, 400);
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80) || "file";
  const blob = await put(`uploads/${user.id}/${Date.now()}-${safeName}`, file, {
    access: "public",
    contentType: type,
  });

  return json({
    attachment: { url: blob.url, name: safeName, contentType: type, size: file.size },
  });
}
