(function () {
    const config = window.IPEC_SUPABASE;
    const validUnits = ["santa-luzia", "lafaiete", "gw"];

    if (!config?.url || !config?.anonKey) {
        console.warn("Supabase nao configurado.");
        return;
    }

    const restUrl = `${config.url}/rest/v1`;
    const authUrl = `${config.url}/auth/v1`;
    const storageUrl = `${config.url}/storage/v1`;

    function headers(token, extra = {}) {
        return { apikey: config.anonKey, Authorization: `Bearer ${token || config.anonKey}`, "Content-Type": "application/json", ...extra };
    }

    async function request(path, options = {}, token = "") {
        const response = await fetch(`${restUrl}/${path}`, { ...options, headers: headers(token, options.headers) });
        if (!response.ok) {
            const message = await response.text();
            throw new Error(message || `Erro ${response.status} ao consultar Supabase.`);
        }
        return response.status === 204 ? null : response.json();
    }

    function assertUnitId(unitId) {
        if (!validUnits.includes(unitId)) throw new Error("unit_id obrigatorio e invalido. Selecione uma unidade IPEC antes de publicar.");
    }

    function assertRowsUnit(rows, unitId) {
        assertUnitId(unitId);
        if (!Array.isArray(rows)) throw new Error("Dados invalidos para publicacao.");
        if (rows.some((row) => row.unit_id !== unitId)) {
            throw new Error("Todos os registros publicados devem pertencer exclusivamente a unidade selecionada.");
        }
    }

    async function signIn(email, password) {
        const response = await fetch(`${authUrl}/token?grant_type=password`, { method: "POST", headers: headers(), body: JSON.stringify({ email, password }) });
        if (!response.ok) throw new Error((await response.text()) || `Erro ${response.status} ao entrar no Supabase.`);
        return response.json();
    }

    async function getProfile(userId, token) {
        const profiles = await request(`profiles?id=eq.${encodeURIComponent(userId)}&select=*`, {}, token);
        return profiles[0] || null;
    }

    async function getPublicData() {
        const [boletins, programacoes, diarioObraConfig, diarioObraMedia, departamentos] = await Promise.all([
            request("boletins?active=eq.true&select=*&order=unit_id.asc,sort_order.asc,created_at.desc"),
            request("programacoes?active=eq.true&select=*&order=unit_id.asc,sort_order.asc,created_at.asc"),
            request("diario_obra_config?select=*&limit=1"),
            request("diario_obra_media?active=eq.true&select=*&order=sort_order.asc,created_at.desc"),
            request("departamentos?active=eq.true&select=*&order=sort_order.asc,created_at.asc")
        ]);
        return { boletins, programacoes, diarioObraConfig: diarioObraConfig[0] || null, diarioObraMedia, departamentos };
    }

    async function getAdminData(token, includeProfiles = false) {
        const requests = [
            request("boletins?select=*&order=unit_id.asc,sort_order.asc,created_at.desc", {}, token),
            request("programacoes?select=*&order=unit_id.asc,sort_order.asc,created_at.asc", {}, token),
            request("diario_obra_config?select=*&limit=1", {}, token),
            request("diario_obra_media?select=*&order=sort_order.asc,created_at.desc", {}, token),
            request("departamentos?select=*&order=sort_order.asc,created_at.asc", {}, token)
        ];
        if (includeProfiles) requests.push(request("profiles?select=*&order=email.asc", {}, token));
        const result = await Promise.all(requests);
        return { boletins: result[0], programacoes: result[1], diarioObraConfig: result[2][0] || null, diarioObraMedia: result[3], departamentos: result[4], profiles: includeProfiles ? result[5] : [] };
    }

    async function upsertConfig(table, row, token) {
        return request(table, { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=representation" }, body: JSON.stringify(row) }, token);
    }

    async function replaceUnitTable(table, rows, token, unitId) {
        if (!["boletins", "programacoes"].includes(table)) throw new Error("Tabela de unidade invalida.");
        assertRowsUnit(rows, unitId);
        await request(`${table}?unit_id=eq.${encodeURIComponent(unitId)}`, { method: "DELETE" }, token);
        if (!rows.length) return [];
        return request(table, { method: "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify(rows) }, token);
    }

    async function replaceGlobalTable(table, rows, token) {
        if (!["diario_obra_media", "departamentos"].includes(table)) throw new Error("Tabela global invalida.");
        if (!Array.isArray(rows)) throw new Error("Dados globais invalidos.");
        await request(`${table}?id=not.is.null`, { method: "DELETE" }, token);
        if (!rows.length) return [];
        return request(table, { method: "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify(rows) }, token);
    }

    function safeStorageName(name) { return (name || "arquivo").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9.-]+/g, "-").replace(/^-+|-+$/g, "").toLowerCase() || "arquivo"; }
    async function uploadImage(file, token, folder, bucket) {
        const selectedBucket = bucket || config.assetBucket || config.storageBucket || "boletins";
        const path = `${folder}/${Date.now()}-${safeStorageName(file.name)}`;
        const response = await fetch(`${storageUrl}/object/${selectedBucket}/${path}`, { method: "POST", headers: { apikey: config.anonKey, Authorization: `Bearer ${token}`, "Content-Type": file.type || "application/octet-stream", "x-upsert": "true" }, body: file });
        if (!response.ok) {
            const details = await response.text();
            throw new Error(details || `Nao foi possivel enviar a imagem (erro ${response.status}).`);
        }
        return `${storageUrl}/object/public/${selectedBucket}/${path}`;
    }
    const uploadBulletinImage = (file, token) => uploadImage(file, token, "cartazes", config.storageBucket || "boletins");
    const uploadSiteImage = (file, token, folder = "uploads") => uploadImage(file, token, folder);

    async function userEndpoint(endpoint, payload, token, failureMessage) {
        const response = await fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: JSON.stringify(payload) });
        if (!response.ok) throw new Error((await response.text()) || failureMessage);
        return response.json();
    }
    const createUser = (payload, token) => userEndpoint(config.createUserEndpoint || "/api/create-user", payload, token, "Nao foi possivel criar usuario.");
    const deleteUser = (payload, token) => userEndpoint(config.deleteUserEndpoint || "/api/delete-user", payload, token, "Nao foi possivel excluir usuario.");

    window.IpecSupabase = { signIn, getProfile, getPublicData, getAdminData, replaceUnitTable, replaceGlobalTable, upsertConfig, uploadBulletinImage, uploadSiteImage, createUser, deleteUser, request };
})();
