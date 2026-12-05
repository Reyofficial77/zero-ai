import { put } from "@vercel/blob";
import { json, requireUser } from "@/lib/api";

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED_PREFIXES = ["image/", "text/", "application/pdf", "application/json", "application/typescript"];

export async function POST(req: Request) {
  const { user, res } = await requireUser();
  if (res) return res;

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return json({ error: "No file uploaded" }, 400);
  if (file.size > MAX_BYTES) return json({ error: "File exceeds 10 MB limit" }, 400);

  const type = file.type || "text/plain";
  const ok = ALLOWED_PREFIXES.some((p) => type === p || type.startsWith(p));
  if (!ok) return json({ error: `Unsupported file type: ${type}` }, 400);

  const blob = await put(`uploads/${user.id}/${Date.now()}-${file.name}`, file, {
    access: "public",
    contentType: type,
  });

  return json({
    attachment: { url: blob.url, name: file.name, contentType: type, size: file.size },
  });
}
