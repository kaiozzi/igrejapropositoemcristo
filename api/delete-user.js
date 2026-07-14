const { supabase, requireGeneralAdmin, sendError } = require("./_supabase-admin");

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "Metodo nao permitido." });
  try {
    const caller = await requireGeneralAdmin(req);
    const { id } = req.body || {};
    if (!id || id === caller.id) throw new Error("Informe outro usuario para exclusao.");
    await supabase(`/auth/v1/admin/users/${encodeURIComponent(id)}`, { method: "DELETE" });
    res.status(200).json({ id });
  } catch (error) { sendError(res, error, /Sessao|Apenas/.test(error.message) ? 403 : 400); }
};
