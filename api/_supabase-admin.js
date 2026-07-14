const allowedUnits = ["santa-luzia", "lafaiete", "gw"];

function env() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) throw new Error("SUPABASE_URL e SUPABASE_SECRET_KEY devem estar configuradas na Vercel.");
  return { url, key };
}

async function supabase(path, options = {}) {
  const { url, key } = env();
  const response = await fetch(`${url}${path}`, {
    ...options,
    headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", ...(options.headers || {}) }
  });
  if (!response.ok) throw new Error((await response.text()) || `Supabase retornou ${response.status}.`);
  return response.status === 204 ? null : response.json();
}

async function requireGeneralAdmin(req) {
  const token = String(req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (!token) throw new Error("Sessao ausente.");
  const { url, key } = env();
  const userResponse = await fetch(`${url}/auth/v1/user`, { headers: { apikey: key, Authorization: `Bearer ${token}` } });
  if (!userResponse.ok) throw new Error("Sessao invalida.");
  const user = await userResponse.json();
  const profiles = await supabase(`/rest/v1/profiles?id=eq.${encodeURIComponent(user.id)}&role=eq.admin&select=id`);
  if (!profiles.length) throw new Error("Apenas admin geral pode administrar usuarios.");
  return user;
}

function sendError(res, error, status = 400) { res.status(status).json({ error: error.message || "Erro inesperado." }); }
module.exports = { allowedUnits, supabase, requireGeneralAdmin, sendError };
