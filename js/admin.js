const sessionKey = "ipec-admin-user";

const allUnitIds = ["santa-luzia", "lafaiete", "gw"];
const unitNames = {
    "santa-luzia": "IPEC Santa Luzia",
    lafaiete: "IPEC Conselheiro Lafaiete",
    gw: "IPEC GW"
};

const defaultBulletins = [{
        data: "Domingo",
        titulo: "Domingo de Celebração",
        descricao: "Adoração, palavra e comunhão para toda a família.",
        imagem: "img/boletim-01.png"
    },
    {
        data: "Inscrições abertas",
        titulo: "Novos voluntários",
        descricao: "Há um lugar para servir nos departamentos da igreja.",
        imagem: "img/boletim-02.png"
    },
    {
        data: "Conecte-se",
        titulo: "App IPEC",
        descricao: "Acompanhe cultos, programação e avisos em um só lugar.",
        imagem: "img/boletim-03.png"
    }
];

const defaultData = {
    boletins: Object.fromEntries(allUnitIds.map((unit) => [unit, structuredClone(defaultBulletins)])),
    programacoes: {
        "santa-luzia": [{
                dia: 0,
                hora: 18,
                minuto: 0,
                diaTexto: "Domingo",
                horarioTexto: "18h",
                titulo: "Culto de Celebração",
                descricao: "Adoração, palavra e comunhão para toda a família."
            },
            {
                dia: 3,
                hora: 20,
                minuto: 0,
                diaTexto: "Quarta",
                horarioTexto: "20h",
                titulo: "Ensino e Palavra",
                descricao: "Um tempo para crescer em fé, maturidade e propósito."
            }
        ],
        lafaiete: [{
                dia: 0,
                hora: 19,
                minuto: 0,
                diaTexto: "Domingo",
                horarioTexto: "19h",
                titulo: "Culto de Celebração",
                descricao: "Uma noite de adoração, palavra e família."
            },
            {
                dia: 4,
                hora: 20,
                minuto: 0,
                diaTexto: "Quinta",
                horarioTexto: "20h",
                titulo: "Ensino e Palavra",
                descricao: "Conteúdo bíblico para aprofundar a fé."
            }
        ],
        gw: [{
                dia: 0,
                hora: 18,
                minuto: 30,
                diaTexto: "Domingo",
                horarioTexto: "18h30",
                titulo: "Culto de Celebração",
                descricao: "Celebração, palavra e comunhão em família."
            },
            {
                dia: 3,
                hora: 19,
                minuto: 30,
                diaTexto: "Quarta",
                horarioTexto: "19h30",
                titulo: "Quarta Profética",
                descricao: "Um encontro de oração, palavra e direção."
            }
        ]
    }
};

const emptyData = () => ({
    boletins: Object.fromEntries(allUnitIds.map((unit) => [unit, []])),
    programacoes: Object.fromEntries(allUnitIds.map((unit) => [unit, []]))
});

const defaultDiarioObra = {
    id: "main",
    title: "Novo templo IPEC Santa Luzia.",
    subtitle: "Diario da Obra",
    main_text: "Acompanhe aqui os proximos passos da construcao do novo templo da IPEC Santa Luzia.",
    info_title: "Status da obra",
    info_text: "Este espaco mostra etapas, necessidades e novidades da construcao do novo templo.",
    message_title: "Mensagem da lideranca",
    message_text: "Caminhamos em unidade, fe e transparencia para viver este novo tempo.",
    financial_title: "Arrecadado ate agora",
    financial_text: "Assim que os valores oficiais forem definidos, esta area sera atualizada para a igreja acompanhar tudo com transparencia.",
    campaign_title: "Campanha da obra",
    campaign_text: "As informacoes oficiais da campanha serao publicadas aqui.",
    pix_key: "",
    pix_receiver: "",
    pix_bank: "",
    pix_qrcode_url: "",
    bi_title: "Arrecadado ate agora",
    bi_description: "Assim que os valores oficiais forem definidos, esta area sera atualizada para a igreja acompanhar tudo com transparencia.",
    bi_url: "",
    bi_enabled: false
};

const defaultDepartamentos = Array.from({
    length: 16
}, (_, index) => {
    const number = String(index + 1).padStart(2, "0");
    return {
        name: `Departamento ${number}`,
        description: "Adicione aqui o nome e uma breve descricao deste departamento.",
        cover_image_url: `img/dep${number}.png`,
        sort_order: index + 1,
        active: true
    };
});

let state = emptyData();
let users = [];
let diarioObra = {};
let obraMedia = [];
let departamentos = [];
let currentUser = normalizeUser(JSON.parse(localStorage.getItem(sessionKey) || "null"));
let supabaseMode = false;

const loginView = document.getElementById("loginView");
const dashboardView = document.getElementById("dashboardView");
const bulletinList = document.getElementById("bulletinList");
const scheduleList = document.getElementById("scheduleList");
const bulletinUnitSelect = document.getElementById("bulletinUnitSelect");
const adminUnitSelect = document.getElementById("adminUnitSelect");
const obraMediaList = document.getElementById("obraMediaList");
const departamentosList = document.getElementById("departamentosList");

function normalizeUser(user) {
    if (!user) return null;
    const normalizedRole = user.role === "admin" || user.role === "Admin geral" ? "admin" : "unit";

    const units = Array.isArray(user.units) ?
        user.units :
        Array.isArray(user.unit_ids) ?
        user.unit_ids :
        user.unit === "all" || normalizedRole === "admin" ?
        allUnitIds :
        [user.unit].filter(Boolean);

    return {
        ...user,
        role: normalizedRole,
        unit: user.unit || (normalizedRole === "admin" ? "all" : units[0]),
        units: normalizedRole === "admin" || user.unit === "all" ? allUnitIds : units.filter((unit) => allUnitIds.includes(unit))
    };
}

function normalizeData(data) {
    const normalized = emptyData();

    if (Array.isArray(data?.boletins)) {
        allUnitIds.forEach((unit) => {
            normalized.boletins[unit] = data.boletins.map(normalizeBulletinItem).filter(Boolean);
        });
    } else if (data?.boletins) {
        allUnitIds.forEach((unit) => {
            normalized.boletins[unit] = Array.isArray(data.boletins[unit]) ?
                data.boletins[unit].map(normalizeBulletinItem).filter(Boolean) :
                [];
        });
    }

    if (data?.programacoes) {
        allUnitIds.forEach((unit) => {
            normalized.programacoes[unit] = Array.isArray(data.programacoes[unit]) ? data.programacoes[unit] : [];
        });
    }

    return normalized;
}

function normalizeBulletinItem(item) {
    if (!item || typeof item !== "object") return null;
    if (item.departments || item.workDiary) return null;
    if (item.name && !item.titulo && !item.title) return null;

    const normalized = {
        id: item.id,
        data: item.data || item.label || "",
        titulo: item.titulo || item.title || "",
        descricao: item.descricao || item.description || "",
        imagem: item.imagem || item.image_url || "",
        active: item.active !== false
    };
    const combined = `${normalized.data} ${normalized.titulo} ${normalized.descricao} ${normalized.imagem}`;

    if (/__IPEC_SITE_CONTENT__|SITE-CONTENT|"?departments"?|"?workDiary"?/i.test(combined)) {
        return null;
    }

    if (!normalized.titulo.trim() && !normalized.data.trim() && !normalized.imagem.trim()) {
        return null;
    }

    return normalized;
}

function isGeneralAdmin() {
    return currentUser?.role === "admin" || currentUser?.unit === "all";
}

function hasSupabaseSession() {
    return Boolean(window.IpecSupabase && currentUser?.token);
}

// O painel publicado nao persiste conteudo, usuarios ou senhas no navegador.
function isLocalPreview() { return false; }
function canUseLocalFallback() { return false; }
function loadExtraData() {}
function saveData() {}
function saveUsers() {}
function saveExtraData() {}

function allowedUnits() {
    return isGeneralAdmin() ? allUnitIds : currentUser?.units?.length ? currentUser.units : [];
}

function unitLabelList(units) {
    return units?.length ? units.map((unit) => unitNames[unit]).join(", ") : "Sem unidade";
}

function youtubeThumbnail(url) {
    const id = String(url || "").match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([^?&/]+)/)?.[1];
    return id ? `https://img.youtube.com/vi/${id}/hqdefault.jpg` : "";
}

function loginErrorMessage(error) {
    let detail = error?.message || "erro desconhecido";

    try {
        const parsed = JSON.parse(detail);
        detail = parsed.msg || parsed.message || parsed.error_description || parsed.error || detail;
    } catch {
        // A API do Supabase nem sempre devolve JSON.
    }

    const normalized = detail.toLowerCase();

    if (normalized.includes("invalid login") || normalized.includes("invalid_grant")) {
        return "Email ou senha recusados pelo Supabase. Confira a senha deste usuario em Authentication > Users.";
    }

    if (normalized.includes("email not confirmed")) {
        return "O usuario existe no Supabase, mas o email ainda nao esta confirmado.";
    }

    if (normalized.includes("jwt") || normalized.includes("permission") || normalized.includes("row-level security")) {
        return "Login aceito, mas o Supabase bloqueou o perfil. Confira a linha em public.profiles e as politicas RLS.";
    }

    return `Login Supabase falhou: ${detail}`;
}

function mapSupabaseData(dados) {
    state = normalizeData({
        boletins: {},
        programacoes: {}
    });

    (dados.boletins || []).forEach((item) => {
        const unit = item.unit_id;
        const bulletin = normalizeBulletinItem(item);
        if (!state.boletins[unit]) return;
        if (!bulletin) return;

        state.boletins[unit].push(bulletin);
    });

    (dados.programacoes || []).forEach((item) => {
        if (!state.programacoes[item.unit_id]) return;

        state.programacoes[item.unit_id].push({
            id: item.id,
            dia: item.day,
            hora: item.hour,
            minuto: item.minute,
            diaTexto: item.day_text,
            horarioTexto: item.time_text,
            titulo: item.title,
            descricao: item.description,
            active: item.active !== false
        });
    });

    users = (dados.profiles || []).map((profile) => normalizeUser({
        id: profile.id,
        email: profile.email,
        password: "",
        role: profile.role === "admin" ? "admin" : "unit",
        unit: profile.unit_id,
        units: profile.role === "admin" ? allUnitIds : profile.unit_ids
    }));

    diarioObra = dados.diarioObraConfig || {};
    obraMedia = (dados.diarioObraMedia || []).map((item) => ({
        id: item.id,
        type: item.type || "photo",
        title: item.title || "",
        description: item.description || "",
        image_url: item.image_url || "",
        youtube_url: item.youtube_url || "",
        thumbnail_url: item.thumbnail_url || "",
        sort_order: item.sort_order || 0,
        active: item.active !== false
    }));
    departamentos = (dados.departamentos || []).map((item) => ({
            id: item.id,
            name: item.name || "",
            description: item.description || "",
            cover_image_url: item.cover_image_url || "",
            sort_order: item.sort_order || 0,
            active: item.active !== false
        }));
}

function bulletinRows(unitId = "") {
    const entries = unitId ?
        [
            [unitId, state.boletins[unitId] || []]
        ] :
        Object.entries(state.boletins);

    return entries.flatMap(([unit, list]) => list
        .map(normalizeBulletinItem)
        .filter(Boolean)
        .map((item, index) => ({
            unit_id: unit,
            label: item.data,
            title: item.titulo,
            description: item.descricao,
            image_url: item.imagem,
            sort_order: index + 1,
            active: item.active !== false
        })));
}

function scheduleRows(unitId = "") {
    const entries = unitId ?
        [
            [unitId, state.programacoes[unitId] || []]
        ] :
        Object.entries(state.programacoes);

    return entries.flatMap(([unit, list]) => list.map((item, index) => ({
        unit_id: unit,
        day: Number(item.dia),
        hour: Number(item.hora),
        minute: Number(item.minuto),
        day_text: item.diaTexto,
        time_text: item.horarioTexto,
        title: item.titulo,
        description: item.descricao,
        sort_order: index + 1,
        active: item.active !== false
    })));
}

function diarioObraRow() {
    return {
        ...diarioObra,
        id: "main",
        bi_enabled: diarioObra.bi_enabled === true || diarioObra.bi_enabled === "true"
    };
}

function obraMediaRows() {
    return obraMedia.map((item, index) => ({
        type: item.type || "photo",
        title: item.title || "",
        description: item.description || "",
        image_url: item.image_url || "",
        youtube_url: item.youtube_url || "",
        thumbnail_url: item.thumbnail_url || youtubeThumbnail(item.youtube_url),
        sort_order: index + 1,
        active: item.active !== false
    }));
}

function departamentoRows() {
    return departamentos.map((item, index) => ({
        name: item.name || "",
        description: item.description || "",
        cover_image_url: item.cover_image_url || "",
        sort_order: index + 1,
        active: item.active !== false
    }));
}

async function saveExtraContentToSupabase(token) {
    try {
        await window.IpecSupabase.upsertConfig("diario_obra_config", diarioObraRow(), token);
        await window.IpecSupabase.replaceGlobalTable("diario_obra_media", obraMediaRows(), token);
        await window.IpecSupabase.replaceGlobalTable("departamentos", departamentoRows(), token);
    } catch (error) {
        throw new Error(`Nao foi possivel salvar Diario da Obra/Departamentos: ${error.message}`);
    }
}

async function loadSupabaseAdminData() {
    if (!window.IpecSupabase || !currentUser?.token) return;

    const dados = await window.IpecSupabase.getAdminData(currentUser.token, isGeneralAdmin());
    mapSupabaseData(dados);
    supabaseMode = true;
}

function showDashboard() {
    loginView.classList.add("hidden");
    dashboardView.classList.remove("hidden");
    document.getElementById("userRole").textContent = isGeneralAdmin() ? "Admin geral" : unitLabelList(currentUser.units);
    document.querySelector('[data-panel="usuariosPanel"]')?.classList.toggle("hidden", !isGeneralAdmin());
    document.querySelector('[data-panel="diarioObraPanel"]')?.classList.toggle("hidden", !isGeneralAdmin());
    document.querySelector('[data-panel="departamentosPanel"]')?.classList.toggle("hidden", !isGeneralAdmin());
    renderUnits();
    renderBulletins();
    renderSchedule();
    renderDiarioObra();
    renderObraMedia();
    renderDepartamentos();
    if (isGeneralAdmin()) {
        renderUsers();
    }
}

function renderUnits() {
    const units = allowedUnits();
    const options = units
        .map((id) => `<option value="${id}">${unitNames[id]}</option>`)
        .join("");

    bulletinUnitSelect.innerHTML = options;
    adminUnitSelect.innerHTML = options;
}

function renderBulletins() {
    const unit = bulletinUnitSelect.value || allowedUnits()[0];
    const list = state.boletins[unit] || [];

    if (!list.length) {
        bulletinList.innerHTML = `
            <article class="empty-state">
                <i class="fa-solid fa-images"></i>
                <strong>Nenhum aviso cadastrado para ${unitNames[unit]}.</strong>
                <span>Use o botão "Adicionar evento" para criar o boletim desta igreja.</span>
            </article>
        `;
        return;
    }

    bulletinList.innerHTML = list.map((item, index) => `
        <article class="editor-card">
            <div class="poster-preview">
                <img src="${item.imagem || "img/boletim-01.png"}" alt="">
            </div>
            <div class="form-grid">
                <label>Chamada<input value="${item.data || ""}" data-bulletin="${index}" data-field="data"></label>
                <label>Caminho da imagem<input value="${item.imagem || ""}" data-bulletin="${index}" data-field="imagem"></label>
                <label>Enviar cartaz<input type="file" accept="image/*" data-bulletin-file="${index}"></label>
                <label class="wide">Nome do evento<input value="${item.titulo || ""}" data-bulletin="${index}" data-field="titulo"></label>
                <label class="wide">Descrição<textarea data-bulletin="${index}" data-field="descricao">${item.descricao || ""}</textarea></label>
            </div>
            <button class="danger-button" data-remove-bulletin="${index}" title="Remover">
                <i class="fa-solid fa-trash"></i>
            </button>
        </article>
    `).join("");
}

function renderSchedule() {
    const unit = adminUnitSelect.value || allowedUnits()[0];
    const list = state.programacoes[unit] || [];

    scheduleList.innerHTML = list.map((item, index) => `
        <article class="editor-card schedule-card-admin">
            <div class="form-grid">
                <label>Dia da semana
                    <select data-schedule="${index}" data-field="dia">
                        ${["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"].map((dia, value) => `<option value="${value}" ${Number(item.dia) === value ? "selected" : ""}>${dia}</option>`).join("")}
                    </select>
                </label>
                <label>Horário exibido<input value="${item.horarioTexto || ""}" data-schedule="${index}" data-field="horarioTexto"></label>
                <label>Hora<input type="number" min="0" max="23" value="${item.hora ?? 0}" data-schedule="${index}" data-field="hora"></label>
                <label>Minuto<input type="number" min="0" max="59" value="${item.minuto ?? 0}" data-schedule="${index}" data-field="minuto"></label>
                <label class="wide">Título<input value="${item.titulo || ""}" data-schedule="${index}" data-field="titulo"></label>
                <label class="wide">Descrição<textarea data-schedule="${index}" data-field="descricao">${item.descricao || ""}</textarea></label>
            </div>
            <button class="danger-button" data-remove-schedule="${index}" title="Remover">
                <i class="fa-solid fa-trash"></i>
            </button>
        </article>
    `).join("");
}

function renderDiarioObra() {
    document.querySelectorAll("[data-diario-field]").forEach((field) => {
        const key = field.dataset.diarioField;
        field.value = key === "bi_enabled" ? String(diarioObra[key] === true || diarioObra[key] === "true") : (diarioObra[key] || "");
    });
}

function renderObraMedia() {
    if (!obraMediaList) return;

    if (!obraMedia.length) {
        obraMediaList.innerHTML = `
            <article class="empty-state">
                <i class="fa-solid fa-photo-film"></i>
                <strong>Nenhum registro cadastrado.</strong>
                <span>Use o botÃ£o "Adicionar registro" para publicar fotos ou vÃ­deos da obra.</span>
            </article>
        `;
        return;
    }

    obraMediaList.innerHTML = obraMedia.map((item, index) => {
        const preview = item.type === "video" ?
            (item.thumbnail_url || youtubeThumbnail(item.youtube_url)) :
            item.image_url;

        return `
            <article class="editor-card media-editor-card">
                <div class="poster-preview landscape-preview">
                    ${preview ? `<img src="${preview}" alt="">` : `<i class="fa-solid fa-photo-film"></i>`}
                </div>
                <div class="form-grid">
                    <label>Tipo
                        <select data-obra-media="${index}" data-field="type">
                            <option value="photo" ${item.type !== "video" ? "selected" : ""}>Foto</option>
                            <option value="video" ${item.type === "video" ? "selected" : ""}>VÃ­deo YouTube</option>
                        </select>
                    </label>
                    <label>Ativo
                        <select data-obra-media="${index}" data-field="active">
                            <option value="true" ${item.active !== false ? "selected" : ""}>Sim</option>
                            <option value="false" ${item.active === false ? "selected" : ""}>NÃ£o</option>
                        </select>
                    </label>
                    <label class="wide">TÃ­tulo<input value="${item.title || ""}" data-obra-media="${index}" data-field="title"></label>
                    <label class="wide">DescriÃ§Ã£o<textarea data-obra-media="${index}" data-field="description">${item.description || ""}</textarea></label>
                    <label class="wide">URL da imagem<input value="${item.image_url || ""}" data-obra-media="${index}" data-field="image_url"></label>
                    <label>Enviar foto<input type="file" accept="image/*" data-obra-media-file="${index}"></label>
                    <label>URL do YouTube<input value="${item.youtube_url || ""}" data-obra-media="${index}" data-field="youtube_url"></label>
                    <label class="wide">Thumbnail<input value="${item.thumbnail_url || ""}" data-obra-media="${index}" data-field="thumbnail_url"></label>
                </div>
                <button class="danger-button" data-remove-obra-media="${index}" title="Remover">
                    <i class="fa-solid fa-trash"></i>
                </button>
            </article>
        `;
    }).join("");
}

function renderDepartamentos() {
    if (!departamentosList) return;

    departamentosList.innerHTML = departamentos.map((item, index) => `
        <article class="editor-card department-editor-card" draggable="true" data-department-card="${index}">
            <button class="drag-handle" type="button" title="Arrastar">
                <i class="fa-solid fa-grip-vertical"></i>
            </button>
            <div class="poster-preview square-preview">
                ${item.cover_image_url ? `<img src="${item.cover_image_url}" alt="">` : `<i class="fa-solid fa-layer-group"></i>`}
            </div>
            <div class="form-grid">
                <label>Nome<input value="${item.name || ""}" data-department="${index}" data-field="name"></label>
                <label>Ativo
                    <select data-department="${index}" data-field="active">
                        <option value="true" ${item.active !== false ? "selected" : ""}>Sim</option>
                        <option value="false" ${item.active === false ? "selected" : ""}>NÃ£o</option>
                    </select>
                </label>
                <label class="wide">DescriÃ§Ã£o<textarea data-department="${index}" data-field="description">${item.description || ""}</textarea></label>
                <label class="wide">Imagem de capa<input value="${item.cover_image_url || ""}" data-department="${index}" data-field="cover_image_url"></label>
                <label>Enviar imagem<input type="file" accept="image/*" data-department-file="${index}"></label>
            </div>
            <button class="danger-button" data-remove-department="${index}" title="Remover">
                <i class="fa-solid fa-trash"></i>
            </button>
        </article>
    `).join("");
}

function renderUsers() {
    document.getElementById("usersGrid").innerHTML = users.map((user) => `
        <article class="user-card">
            <strong>${user.email}</strong>
            <span>${user.role === "admin" ? "Admin geral" : "Acesso por igreja"}</span>
            <span>${user.role === "admin" ? "Acesso total" : unitLabelList(user.units)}</span>
            ${user.email === currentUser?.email ? "" : `
                <button type="button" data-remove-user="${user.email}" data-remove-user-id="${user.id || ""}">
                    <i class="fa-solid fa-trash"></i>
                    Remover
                </button>
            `}
        </article>
    `).join("");
}

function switchPanel(panelId) {
    if (panelId === "usuariosPanel" && !isGeneralAdmin()) return;
    if (["diarioObraPanel", "departamentosPanel"].includes(panelId) && !isGeneralAdmin()) return;

    document.querySelectorAll(".panel").forEach((panel) => panel.classList.add("hidden"));
    document.getElementById(panelId).classList.remove("hidden");
    document.querySelectorAll(".nav-button").forEach((button) => {
        button.classList.toggle("active", button.dataset.panel === panelId);
    });
    document.getElementById("workspaceTitle").textContent =
        panelId === "boletimPanel" ? "Boletim" : panelId === "programacaoPanel" ? "Programação" : "Usuários";
}

document.getElementById("loginForm").addEventListener("submit", async (event) => {
    event.preventDefault();
    const email = document.getElementById("loginEmail").value.trim().toLowerCase();
    const password = document.getElementById("loginPassword").value;
    const loginMessage = document.getElementById("loginMessage");
    loginMessage.textContent = "Entrando...";

    try {
        if (window.IpecSupabase) {
            const session = await window.IpecSupabase.signIn(email, password);
            const profile = await window.IpecSupabase.getProfile(session.user.id, session.access_token);

            if (!profile) {
                loginMessage.textContent = "Login aceito, mas este usuario ainda nao tem perfil em public.profiles.";
                return;
            }

            currentUser = normalizeUser({
                email: profile.email,
                role: profile.role,
                unit: profile.unit_id,
                units: profile.unit_ids,
                token: session.access_token
            });

            localStorage.setItem(sessionKey, JSON.stringify(currentUser));
            await loadSupabaseAdminData();
            showDashboard();
            loginMessage.textContent = "";
            return;
        }
    } catch (erro) {
        console.error(erro);
        if (!canUseLocalFallback()) {
            loginMessage.textContent = loginErrorMessage(erro);
            return;
        }

        loginMessage.textContent = loginErrorMessage(erro);
    }

    if (!canUseLocalFallback()) {
        loginMessage.textContent = "Entre com um usuario do Supabase para publicar alteracoes no site.";
        return;
    }

    const user = users.find((item) => item.email === email && item.password === password);

    if (!user) {
        loginMessage.textContent = isLocalPreview() ?
            "Email ou senha inválidos para o teste local." :
            "Email ou senha inválidos.";
        return;
    }

    currentUser = normalizeUser(user);
    localStorage.setItem(sessionKey, JSON.stringify(currentUser));
    showDashboard();
});

document.getElementById("logoutButton").addEventListener("click", () => {
    localStorage.removeItem(sessionKey);
    location.reload();
});

document.querySelectorAll(".nav-button").forEach((button) => {
    button.addEventListener("click", () => switchPanel(button.dataset.panel));
});

document.querySelectorAll(".nav-button").forEach((button) => {
    button.addEventListener("click", () => {
        const title = {
            boletimPanel: "Boletim",
            programacaoPanel: "Programacao",
            diarioObraPanel: "Diario da Obra",
            departamentosPanel: "Departamentos",
            usuariosPanel: "Usuarios"
        }[button.dataset.panel];

        if (title) document.getElementById("workspaceTitle").textContent = title;
    });
});

document.getElementById("addBulletin").addEventListener("click", () => {
    const unit = bulletinUnitSelect.value;
    state.boletins[unit].push({
        data: "Novo aviso",
        titulo: "Novo evento",
        descricao: "",
        imagem: "img/boletim-01.png"
    });
    renderBulletins();
});

document.getElementById("addSchedule").addEventListener("click", () => {
    const unit = adminUnitSelect.value;
    state.programacoes[unit].push({
        dia: 0,
        hora: 18,
        minuto: 0,
        diaTexto: "Domingo",
        horarioTexto: "18h",
        titulo: "Novo encontro",
        descricao: ""
    });
    renderSchedule();
});

document.getElementById("addObraMedia")?.addEventListener("click", () => {
    obraMedia.push({
        type: "photo",
        title: "Novo registro",
        description: "",
        image_url: "",
        youtube_url: "",
        thumbnail_url: "",
        active: true
    });
    renderObraMedia();
});

document.getElementById("addDepartamento")?.addEventListener("click", () => {
    departamentos.push({
        name: "Novo departamento",
        description: "",
        cover_image_url: "",
        active: true
    });
    renderDepartamentos();
});

document.getElementById("saveButton").addEventListener("click", async () => {
    if (window.IpecSupabase && !hasSupabaseSession()) {
        alert("Este painel esta configurado para Supabase. Saia e entre novamente com o usuario do Supabase antes de publicar.");
        return;
    }

    if (supabaseMode && hasSupabaseSession()) {
        try {
            if (isGeneralAdmin()) {
                for (const unit of allUnitIds) {
                    await window.IpecSupabase.replaceUnitTable("boletins", bulletinRows(unit), currentUser.token, unit);
                    await window.IpecSupabase.replaceUnitTable("programacoes", scheduleRows(unit), currentUser.token, unit);
                }
                await saveExtraContentToSupabase(currentUser.token);
            } else {
                for (const unit of allowedUnits()) {
                    await window.IpecSupabase.replaceUnitTable("boletins", bulletinRows(unit), currentUser.token, unit);
                    await window.IpecSupabase.replaceUnitTable("programacoes", scheduleRows(unit), currentUser.token, unit);
                }
            }

            alert("Alterações publicadas no Supabase.");
            return;
        } catch (erro) {
            console.error(erro);
            alert("Nao foi possivel publicar no Supabase. Confira se o SQL novo foi executado e se voce esta logado.");
            return;
        }
    }

    if (!canUseLocalFallback()) {
        alert("Nao foi possivel publicar: o painel nao esta conectado ao Supabase. Saia e entre novamente.");
        return;
    }

    saveData();
    saveUsers();
    saveExtraData();
    alert("Alterações publicadas localmente neste navegador.");
});

bulletinUnitSelect.addEventListener("change", renderBulletins);
adminUnitSelect.addEventListener("change", renderSchedule);

document.addEventListener("input", (event) => {
    const bulletinIndex = event.target.dataset.bulletin;
    const scheduleIndex = event.target.dataset.schedule;
    const obraMediaIndex = event.target.dataset.obraMedia;
    const departmentIndex = event.target.dataset.department;
    const diarioField = event.target.dataset.diarioField;
    const field = event.target.dataset.field;

    if (diarioField) {
        diarioObra[diarioField] = diarioField === "bi_enabled" ? event.target.value === "true" : event.target.value;
    }

    if (bulletinIndex !== undefined) {
        const unit = bulletinUnitSelect.value;
        state.boletins[unit][bulletinIndex][field] = event.target.value;
    }

    if (scheduleIndex !== undefined) {
        const unit = adminUnitSelect.value;
        const value = ["dia", "hora", "minuto"].includes(field) ? Number(event.target.value) : event.target.value;
        state.programacoes[unit][scheduleIndex][field] = value;
        if (field === "dia") {
            state.programacoes[unit][scheduleIndex].diaTexto = event.target.options[event.target.selectedIndex].text;
        }
    }

    if (obraMediaIndex !== undefined) {
        const value = field === "active" ? event.target.value === "true" : event.target.value;
        obraMedia[obraMediaIndex][field] = value;

        if (field === "youtube_url" && !obraMedia[obraMediaIndex].thumbnail_url) {
            obraMedia[obraMediaIndex].thumbnail_url = youtubeThumbnail(value);
        }
    }

    if (departmentIndex !== undefined) {
        const value = field === "active" ? event.target.value === "true" : event.target.value;
        departamentos[departmentIndex][field] = value;
    }
});

document.addEventListener("change", (event) => {
    const bulletinFileIndex = event.target.dataset.bulletinFile;
    const obraMediaFileIndex = event.target.dataset.obraMediaFile;
    const departmentFileIndex = event.target.dataset.departmentFile;

    if (event.target.id === "pixQrFile" && event.target.files?.[0]) {
        const file = event.target.files[0];
        const upload = supabaseMode && window.IpecSupabase?.uploadSiteImage && currentUser?.token ?
            window.IpecSupabase.uploadSiteImage(file, currentUser.token, "diario-obra/qr-codes") :
            carregarImagemOtimizada(file);

        upload
            .then((imagem) => {
                diarioObra.pix_qrcode_url = imagem;
                renderDiarioObra();
            })
            .catch(() => alert("Nao foi possivel enviar o QR Code."));
        return;
    }

    if (obraMediaFileIndex !== undefined && event.target.files?.[0]) {
        const file = event.target.files[0];
        const upload = supabaseMode && window.IpecSupabase?.uploadSiteImage && currentUser?.token ?
            window.IpecSupabase.uploadSiteImage(file, currentUser.token, "diario-obra/fotos") :
            carregarImagemOtimizada(file);

        upload
            .then((imagem) => {
                obraMedia[obraMediaFileIndex].image_url = imagem;
                obraMedia[obraMediaFileIndex].type = "photo";
                renderObraMedia();
            })
            .catch(() => alert("Nao foi possivel enviar esta foto da obra."));
        return;
    }

    if (departmentFileIndex !== undefined && event.target.files?.[0]) {
        const file = event.target.files[0];
        const upload = supabaseMode && window.IpecSupabase?.uploadSiteImage && currentUser?.token ?
            window.IpecSupabase.uploadSiteImage(file, currentUser.token, "departamentos") :
            carregarImagemOtimizada(file);

        upload
            .then((imagem) => {
                departamentos[departmentFileIndex].cover_image_url = imagem;
                renderDepartamentos();
            })
            .catch(() => alert("Nao foi possivel enviar a imagem do departamento."));
        return;
    }

    if (bulletinFileIndex === undefined || !event.target.files?.[0]) return;

    const file = event.target.files[0];
    const upload = supabaseMode && window.IpecSupabase?.uploadBulletinImage && currentUser?.token ?
        window.IpecSupabase.uploadBulletinImage(file, currentUser.token) :
        carregarImagemOtimizada(file);

    upload
        .then((imagem) => {
            state.boletins[bulletinUnitSelect.value][bulletinFileIndex].imagem = imagem;
            renderBulletins();
        })
        .catch(() => {
            alert("Nao foi possivel enviar esta imagem. Confira o bucket boletins no Supabase ou tente outro arquivo.");
        });
});

function carregarImagemOtimizada(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = () => {
            const image = new Image();

            image.onload = () => {
                const maxWidth = 1200;
                const scale = Math.min(1, maxWidth / image.width);
                const canvas = document.createElement("canvas");
                canvas.width = Math.round(image.width * scale);
                canvas.height = Math.round(image.height * scale);

                const context = canvas.getContext("2d");
                context.drawImage(image, 0, 0, canvas.width, canvas.height);
                resolve(canvas.toDataURL("image/jpeg", 0.82));
            };

            image.onerror = reject;
            image.src = reader.result;
        };

        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}

document.addEventListener("click", (event) => {
    const removeBulletin = event.target.closest("[data-remove-bulletin]");
    const removeSchedule = event.target.closest("[data-remove-schedule]");
    const removeUser = event.target.closest("[data-remove-user]");
    const removeObraMedia = event.target.closest("[data-remove-obra-media]");
    const removeDepartment = event.target.closest("[data-remove-department]");

    if (removeBulletin) {
        state.boletins[bulletinUnitSelect.value].splice(Number(removeBulletin.dataset.removeBulletin), 1);
        renderBulletins();
    }

    if (removeSchedule) {
        state.programacoes[adminUnitSelect.value].splice(Number(removeSchedule.dataset.removeSchedule), 1);
        renderSchedule();
    }

    if (removeObraMedia) {
        obraMedia.splice(Number(removeObraMedia.dataset.removeObraMedia), 1);
        renderObraMedia();
    }

    if (removeDepartment) {
        if (!confirm("Excluir este departamento?")) return;
        departamentos.splice(Number(removeDepartment.dataset.removeDepartment), 1);
        renderDepartamentos();
    }

    if (removeUser && isGeneralAdmin()) {
        const email = removeUser.dataset.removeUser;
        const id = removeUser.dataset.removeUserId;

        if (!confirm(`Excluir o acesso de ${email}?`)) return;

        if (supabaseMode && window.IpecSupabase?.deleteUser && currentUser?.token) {
            window.IpecSupabase.deleteUser({
                    id,
                    email
                }, currentUser.token)
                .then(() => loadSupabaseAdminData())
                .then(renderUsers)
                .catch((erro) => {
                    console.error(erro);
                    alert("Nao foi possivel excluir usuario no Supabase. Confira a funcao Vercel e tente novamente.");
                });
            return;
        }

        users = users.filter((user) => user.email !== email);
        saveUsers();
        renderUsers();
    }
});

let draggedDepartmentIndex = null;

async function autoSaveDepartmentOrder() {
    if (supabaseMode && window.IpecSupabase && currentUser?.token && isGeneralAdmin()) {
        try {
            await saveExtraContentToSupabase(currentUser.token);
        } catch (erro) {
            console.error(erro);
            alert("A ordem foi alterada no painel, mas nao foi possivel salvar automaticamente no Supabase.");
        }
        return;
    }

    saveExtraData();
}

departamentosList?.addEventListener("dragstart", (event) => {
    const card = event.target.closest("[data-department-card]");
    if (!card) return;
    draggedDepartmentIndex = Number(card.dataset.departmentCard);
    card.classList.add("dragging");
    event.dataTransfer.effectAllowed = "move";
});

departamentosList?.addEventListener("dragend", (event) => {
    event.target.closest("[data-department-card]")?.classList.remove("dragging");
    draggedDepartmentIndex = null;
});

departamentosList?.addEventListener("dragover", (event) => {
    if (draggedDepartmentIndex === null) return;
    event.preventDefault();
});

departamentosList?.addEventListener("drop", (event) => {
    const target = event.target.closest("[data-department-card]");
    if (!target || draggedDepartmentIndex === null) return;

    const targetIndex = Number(target.dataset.departmentCard);
    if (targetIndex === draggedDepartmentIndex) return;

    const [moved] = departamentos.splice(draggedDepartmentIndex, 1);
    departamentos.splice(targetIndex, 0, moved);
    renderDepartamentos();
    autoSaveDepartmentOrder();
});

document.getElementById("newUserAdmin").addEventListener("change", (event) => {
    document.querySelectorAll('[name="newUserUnits"]').forEach((input) => {
        input.checked = event.target.checked;
        input.disabled = event.target.checked;
    });
});

document.getElementById("userForm").addEventListener("submit", (event) => {
    event.preventDefault();

    if (!isGeneralAdmin()) return;

    const email = document.getElementById("newUserEmail").value.trim().toLowerCase();
    const password = document.getElementById("newUserPassword").value.trim();
    const adminAccess = document.getElementById("newUserAdmin").checked;
    const selectedUnits = adminAccess ?
        allUnitIds :
        [...document.querySelectorAll('[name="newUserUnits"]:checked')].map((input) => input.value);
    const role = adminAccess ? "admin" : "unit";
    const unit = adminAccess ? "all" : selectedUnits[0];

    if (!selectedUnits.length) {
        alert("Selecione pelo menos uma igreja para este usuário.");
        return;
    }

    if (users.some((user) => user.email === email)) {
        alert("Este email ja existe.");
        return;
    }

    if (supabaseMode && window.IpecSupabase && currentUser?.token) {
        window.IpecSupabase.createUser({
                email,
                password,
                role,
                unit_id: unit,
                unit_ids: selectedUnits
            }, currentUser.token)
            .then(() => loadSupabaseAdminData())
            .then(() => {
                renderUsers();
                event.target.reset();
                document.querySelectorAll('[name="newUserUnits"]').forEach((input) => {
                    input.disabled = false;
                });
            })
            .catch((erro) => {
                console.error(erro);
                alert(`Nao foi possivel criar usuario no Supabase: ${erro.message}`);
            });
        return;
    }

    users.push(normalizeUser({
        email,
        password,
        role,
        unit,
        units: selectedUnits
    }));

    saveUsers();
    renderUsers();
    event.target.reset();
    document.querySelectorAll('[name="newUserUnits"]').forEach((input) => {
        input.disabled = false;
    });
});

loadExtraData();
if (canUseLocalFallback()) {
    saveData();
    saveUsers();
    saveExtraData();
}

if (currentUser) {
    if (window.IpecSupabase && !currentUser.token) {
        localStorage.removeItem(sessionKey);
        currentUser = null;
    } else {
        loadSupabaseAdminData()
            .then(showDashboard)
            .catch((erro) => {
                console.error(erro);

                if (!canUseLocalFallback()) {
                    localStorage.removeItem(sessionKey);
                    currentUser = null;
                    loginView.classList.remove("hidden");
                    dashboardView.classList.add("hidden");
                    document.getElementById("loginMessage").textContent = "Sessao Supabase expirada ou invalida. Entre novamente.";
                    return;
                }

                showDashboard();
            });
    }
}
