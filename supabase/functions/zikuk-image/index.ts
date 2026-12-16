// ZIKUK-DNA — makes the 1:1 image of a genome that has none (the image step of a distillation
// can fail on its own). Anyone may fill a missing image; replacing one needs an admin.
// Every failure is reported with its reason, so a broken image service is visible, not silent.
// The paid engine (fal.ai) ran out of balance on 2026-11-22; the free engines carry on after it.
import { decode, Image } from "https://deno.land/x/imagescript@1.3.0/mod.ts";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-user-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const SB_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const SB_HEADERS = { apikey: SERVICE, Authorization: `Bearer ${SERVICE}` };
const BUCKET = "zikuk-media";
const MANDATORY = "Documentary realism, Professional architecture photography, 1:1";

function falKey(): string | undefined {
  const direct = Deno.env.get("FAL_API_KEY")?.trim();
  if (direct) return direct;
  for (const name of Object.keys(Deno.env.toObject())) {
    if (!/fal/i.test(name) || /^SUPABASE_/i.test(name)) continue;
    const v = Deno.env.get(name)?.trim();
    if (v) return v;
  }
}

async function isAdmin(req: Request): Promise<boolean> {
  const token = req.headers.get("x-user-token");
  if (!token) return false;
  const u = await fetch(`${SB_URL}/auth/v1/user`, { headers: { apikey: SERVICE, Authorization: `Bearer ${token}` } });
  if (!u.ok) return false;
  const email = String((await u.json())?.email ?? "").toLowerCase();
  if (!email) return false;
  const r = await fetch(`${SB_URL}/rest/v1/zikuk_admins?select=email&email=ilike.${encodeURIComponent(email)}`, { headers: SB_HEADERS });
  return r.ok && (await r.json()).length > 0;
}

function geminiKey(): string | undefined {
  const direct = Deno.env.get("GEMINI_API_KEY")?.trim();
  if (direct) return direct;
  for (const name of Object.keys(Deno.env.toObject())) {
    if (!/gemini|google_ai|googleai/i.test(name) || /^SUPABASE_/i.test(name)) continue;
    const v = Deno.env.get(name)?.trim();
    if (v) return v;
  }
}

async function store(bytes: ArrayBuffer | Uint8Array, type: string, id: string): Promise<string | null> {
  const ext = type.includes("png") ? "png" : type.includes("webp") ? "webp" : "jpg";
  const path = `dna/${id}-${Date.now()}.${ext}`;
  const up = await fetch(`${SB_URL}/storage/v1/object/${BUCKET}/${path}`, {
    method: "POST",
    headers: { ...SB_HEADERS, "Content-Type": type, "Cache-Control": "31536000" },
    body: bytes,
  });
  return up.ok ? `${SB_URL}/storage/v1/object/public/${BUCKET}/${path}` : null;
}

// A chain of engines, paid first while it has balance, then free ones:
// fal.ai, Gemini image (shared key, free tier when it allows), Pollinations (free, no key).
// Returns the stored image address, or the reason each engine gave.
async function makeImage(prompt: string, id: string): Promise<{ url?: string; engine?: string; reasons: string[] }> {
  const reasons: string[] = [];
  const full = `${prompt}. ${MANDATORY}, natural light, no text, no words, no writing, no frame divisions.`;

  const fal = falKey();
  if (!fal) reasons.push("fal: no key");
  else {
    for (const [endpoint, body] of [
      ["https://fal.run/fal-ai/nano-banana-2", { prompt: full, aspect_ratio: "1:1" }],
      ["https://fal.run/fal-ai/flux/schnell", { prompt: full, image_size: "square_hd", num_inference_steps: 4, num_images: 1 }],
    ] as const) {
      try {
        const r = await fetch(endpoint, { method: "POST", headers: { Authorization: `Key ${fal}`, "Content-Type": "application/json" }, body: JSON.stringify(body) });
        if (!r.ok) { reasons.push(`fal ${endpoint.split("/").pop()}: ${r.status} ${(await r.text()).slice(0, 160)}`); if (r.status === 403) break; continue; }
        const url = (await r.json())?.images?.[0]?.url;
        if (!url) { reasons.push(`fal ${endpoint.split("/").pop()}: no image`); continue; }
        const img = await fetch(url);
        if (!img.ok) return { url, engine: "fal", reasons };
        const stored = await store(await img.arrayBuffer(), img.headers.get("content-type") ?? "image/jpeg", id);
        return { url: stored ?? url, engine: "fal", reasons };
      } catch (e) { reasons.push(`fal: ${e}`); }
    }
  }

  const gem = geminiKey();
  if (!gem) reasons.push("gemini: no key");
  else {
    for (const model of ["gemini-2.5-flash-image", "gemini-2.0-flash-preview-image-generation"]) {
      try {
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${gem}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contents: [{ parts: [{ text: full }] }], generationConfig: { responseModalities: ["TEXT", "IMAGE"] } }),
        });
        if (!r.ok) { reasons.push(`gemini ${model}: ${r.status} ${(await r.text()).slice(0, 160)}`); continue; }
        const parts = (await r.json())?.candidates?.[0]?.content?.parts ?? [];
        const inline = parts.find((p: { inlineData?: { data: string } }) => p.inlineData?.data)?.inlineData;
        if (!inline) { reasons.push(`gemini ${model}: no image`); continue; }
        const bytes = Uint8Array.from(atob(inline.data), (c) => c.charCodeAt(0));
        const stored = await store(bytes.buffer, inline.mimeType ?? "image/png", id);
        if (stored) return { url: stored, engine: "gemini", reasons };
        reasons.push("gemini: storing failed");
      } catch (e) { reasons.push(`gemini: ${e}`); }
    }
  }

  // Pollinations: free, no key, one image every 45 seconds per network. It stamps its name in the
  // bottom corner, so the image is asked taller than square and cut to a square from the top.
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const seed = Math.floor(Math.random() * 1e6);
      const r = await fetch(`https://image.pollinations.ai/prompt/${encodeURIComponent(full.slice(0, 1500))}?width=1024&height=1216&nologo=true&model=flux&seed=${seed}`);
      const type = r.headers.get("content-type") ?? "";
      if (r.status === 402 || r.status === 429) {
        const wait = Math.min(50, Number(r.headers.get("retry-after")) || 45);
        reasons.push(`pollinations: busy, waited ${wait}s`);
        if (attempt === 0) { await new Promise((ok) => setTimeout(ok, wait * 1000)); continue; }
        break;
      }
      if (!r.ok || !type.startsWith("image/")) { reasons.push(`pollinations: ${r.status} ${type}`); break; }
      const img = await decode(new Uint8Array(await r.arrayBuffer()));
      if (!(img instanceof Image)) { reasons.push("pollinations: not a still image"); break; }
      const side = Math.min(img.width, img.height);
      const square = img.crop(Math.round((img.width - side) / 2), 0, side, side);
      const stored = await store(await square.encodeJPEG(90), "image/jpeg", id);
      if (stored) return { url: stored, engine: "pollinations", reasons };
      reasons.push("pollinations: storing failed");
      break;
    } catch (e) { reasons.push(`pollinations: ${e}`); break; }
  }

  for (const r of reasons) console.error(`image: ${r}`);
  return { reasons };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);
  let body: { dnaId?: string; replace?: boolean };
  try { body = await req.json(); } catch { return json({ error: "בקשה לא תקינה" }, 400); }
  const id = String(body.dnaId ?? "");
  if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: "גנום לא תקין" }, 400);

  const q = await fetch(`${SB_URL}/rest/v1/zikuk_dnas?select=id,title,prompt_en,image_url,published&id=eq.${id}`, { headers: SB_HEADERS });
  const [dna] = q.ok ? await q.json() : [];
  if (!dna) return json({ error: "הגנום לא נמצא" }, 404);
  const internal = req.headers.get("authorization") === `Bearer ${SERVICE}`;
  const admin = internal || (await isAdmin(req));
  if (dna.image_url && !(admin && body.replace)) return json({ error: "לגנום כבר יש תמונה. החלפה שמורה לעורכת." }, 409);
  if (!dna.published && !admin) return json({ error: "הגנום לא נמצא" }, 404);

  const { url, engine, reasons } = await makeImage(String(dna.prompt_en || dna.title), id);
  if (!url) return json({ error: "מנוע התמונות לא החזיר תמונה. אפשר לנסות שוב בעוד רגע, או להעלות תמונה ממידג'רני.", reasons }, 502);
  const r = await fetch(`${SB_URL}/rest/v1/zikuk_dnas?id=eq.${id}`, {
    method: "PATCH",
    headers: { ...SB_HEADERS, "Content-Type": "application/json", Prefer: "return=representation" },
    body: JSON.stringify({ image_url: url }),
  });
  if (!r.ok) return json({ error: `שמירה נכשלה: ${await r.text()}` }, 500);
  return json({ dna: (await r.json())[0], engine, reasons });
});
