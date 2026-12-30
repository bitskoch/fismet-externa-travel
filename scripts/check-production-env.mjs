const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
let validUrl = false;
try {
  const parsed = new URL(url || "");
  validUrl = parsed.protocol === "https:" && !["localhost", "127.0.0.1"].includes(parsed.hostname)
    && !parsed.hostname.includes("your-project");
} catch {}

let privileged = Boolean(key?.startsWith("sb_secret_"));
if (key?.split(".").length === 3) {
  try {
    const payload = JSON.parse(Buffer.from(key.split(".")[1], "base64url").toString("utf8"));
    privileged ||= payload.role === "service_role";
  } catch {}
}
if (!validUrl || !key || key.includes("your_supabase") || privileged) {
  console.error("Configura la URL HTTPS y la clave pública de Supabase antes de publicar. Nunca uses una clave service_role.");
  process.exit(1);
}
