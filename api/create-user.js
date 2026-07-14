const { allowedUnits, supabase, requireGeneralAdmin, sendError } = require("./_supabase-admin");

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "Metodo nao permitido." });
  try {
    await requireGeneralAdmin(req);
    const { email, password, role, unit_id, unit_ids } = req.body || {};
    const educationRole = ["teacher", "student"].includes(role);
    const units = role === "admin" ? allowedUnits : Array.isArray(unit_ids) ? unit_ids : [];
    if (!/^\S+@\S+\.\S+$/.test(email || "") || typeof password !== "string" || password.length < 8) throw new Error("Informe email valido e senha com ao menos 8 caracteres.");
    if (!['admin', 'unit', 'teacher', 'student'].includes(role)) throw new Error("Perfil invalido.");
    if (!educationRole && (!units.length || units.some((unit) => !allowedUnits.includes(unit)))) throw new Error("Unidades invalidas.");
    const created = await supabase("/auth/v1/admin/users", { method: "POST", body: JSON.stringify({ email, password, email_confirm: true }) });
    const user = created.user || created;
    await supabase("/rest/v1/profiles", { method: "POST", headers: { Prefer: "resolution=merge-duplicates" }, body: JSON.stringify({ id: user.id, email, role, unit_id: educationRole ? null : (role === "admin" ? "all" : unit_id), unit_ids: educationRole ? [] : units }) });
    res.status(201).json({ id: user.id, email });
  } catch (error) { sendError(res, error, /Sessao|Apenas/.test(error.message) ? 403 : 400); }
};
