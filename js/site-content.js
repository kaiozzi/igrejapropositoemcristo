(function() {
    const defaultDiary = {
        title: "Novo templo IPEC Santa Luzia.",
        subtitle: "Diario da Obra",
        main_text: "Acompanhe aqui os proximos passos da construcao do novo templo da IPEC Santa Luzia.",
        financial_title: "Arrecadado ate agora",
        financial_text: "Assim que os valores oficiais forem definidos, esta area sera atualizada para a igreja acompanhar tudo com transparencia.",
        pix_key: "",
        pix_receiver: "",
        pix_bank: "",
        pix_qrcode_url: "",
        bi_title: "Arrecadado ate agora",
        bi_description: "Assim que os valores oficiais forem definidos, esta area sera atualizada para a igreja acompanhar tudo com transparencia.",
        bi_url: "",
        bi_enabled: false,
        info_title: "Status da obra",
        info_text: "Este espaco vai mostrar etapas, necessidades e novidades da construcao do novo templo.",
        message_title: "Mensagem da lideranca",
        message_text: "Caminhamos em unidade, fe e transparencia para viver este novo tempo.",
        campaign_title: "Campanha da obra",
        campaign_text: "As informacoes oficiais da campanha serao publicadas aqui."
    };

    function escapeHtml(value) {
        return String(value || "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    function youtubeEmbed(url) {
        const id = String(url || "").match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([^?&/]+)/)?.[1];
        return id ? `https://www.youtube.com/embed/${id}` : "";
    }

    function renderHomeExtras(data = {}) {
        const diary = { ...defaultDiary,
            ...(data.diarioObraConfig || {})
        };
        const diarySection = document.querySelector(".work-diary-section");
        const ministriesGrid = document.querySelector(".ministries-grid");

        if (diarySection) {
            const biVisible = (diary.bi_enabled === true || diary.bi_enabled === "true") && diary.bi_url;
            diarySection.innerHTML = `
                <div class="work-diary-hero">
                    <div>
                        <p class="eyebrow">${escapeHtml(diary.subtitle)}</p>
                        <h2>${escapeHtml(diary.title)}</h2>
                        <p>${escapeHtml(diary.main_text)}</p>
                    </div>
                    <a class="btn btn-primary" href="diario-obra.html">
                        <i class="fa-solid fa-arrow-up-right-from-square"></i>
                        Ver detalhes da obra
                    </a>
                </div>
                <div class="work-diary-grid">
                    <article class="work-diary-card featured">
                        <span>${escapeHtml(diary.bi_title || diary.financial_title)}</span>
                        <strong>${biVisible ? "Painel BI" : "Em breve"}</strong>
                        <p>${escapeHtml(diary.bi_description || diary.financial_text)}</p>
                        ${biVisible ? `<a class="work-diary-link" href="${escapeHtml(diary.bi_url)}" target="_blank" rel="noopener">Abrir BI</a>` : ""}
                    </article>
                    <article class="work-diary-card">
                        <i class="fa-solid fa-qrcode"></i>
                        <span>Pix para doacao</span>
                        <strong>${escapeHtml(diary.pix_key ? diary.pix_receiver || "Chave disponivel" : "Aguardando chave oficial")}</strong>
                        <p>${escapeHtml(diary.pix_key || "O Pix sera publicado aqui somente quando a chave de doacao estiver confirmada pela lideranca.")}</p>
                    </article>
                    <article class="work-diary-card">
                        <i class="fa-solid fa-helmet-safety"></i>
                        <span>${escapeHtml(diary.info_title)}</span>
                        <strong>${escapeHtml(diary.campaign_title)}</strong>
                        <p>${escapeHtml(diary.info_text || diary.campaign_text)}</p>
                        <a class="work-diary-link" href="diario-obra.html">
                            <i class="fa-solid fa-arrow-up-right-from-square"></i>
                            Ver detalhes da obra
                        </a>
                    </article>
                </div>
            `;
        }

        if (ministriesGrid && Array.isArray(data.departamentos) && data.departamentos.length) {
            ministriesGrid.innerHTML = data.departamentos.map((item, index) => `
                <article>
                    ${item.cover_image_url ? `<img class="ministry-logo" src="${escapeHtml(item.cover_image_url)}" alt="${escapeHtml(item.name)}">` : ""}
                    <div class="ministry-placeholder">${String(index + 1).padStart(2, "0")}</div>
                    <h3>${escapeHtml(item.name)}</h3>
                    <p>${escapeHtml(item.description)}</p>
                </article>
            `).join("");
        }
    }

    function renderDiaryPage(data = {}) {
        const diary = { ...defaultDiary,
            ...(data.diarioObraConfig || {})
        };
        const media = Array.isArray(data.diarioObraMedia) ? data.diarioObraMedia : [];
        const heroTitle = document.querySelector(".detail-hero h1");
        const heroText = document.querySelector(".detail-hero .hero-text");
        const status = document.getElementById("status");
        const midias = document.getElementById("midias");
        const doacoes = document.getElementById("doacoes");

        if (heroTitle) heroTitle.textContent = diary.title;
        if (heroText) heroText.textContent = diary.main_text;

        if (status) {
            const biVisible = (diary.bi_enabled === true || diary.bi_enabled === "true") && diary.bi_url;
            status.innerHTML = `
                <div class="section-heading">
                    <p class="eyebrow">${escapeHtml(diary.info_title)}</p>
                    <h2>${escapeHtml(diary.campaign_title)}</h2>
                </div>
                <div class="work-detail-grid">
                    <article class="work-diary-card featured">
                        <span>${escapeHtml(diary.bi_title || diary.financial_title)}</span>
                        <strong>${biVisible ? "Painel BI" : "Em breve"}</strong>
                        <p>${escapeHtml(diary.bi_description || diary.financial_text)}</p>
                        ${biVisible ? `<a class="work-diary-link" href="${escapeHtml(diary.bi_url)}" target="_blank" rel="noopener">Abrir BI</a>` : ""}
                    </article>
                    <article class="work-diary-card">
                        <i class="fa-solid fa-list-check"></i>
                        <span>Informacoes gerais</span>
                        <strong>${escapeHtml(diary.info_title)}</strong>
                        <p>${escapeHtml(diary.info_text)}</p>
                    </article>
                    <article class="work-diary-card">
                        <i class="fa-solid fa-comments"></i>
                        <span>Mensagens</span>
                        <strong>${escapeHtml(diary.message_title)}</strong>
                        <p>${escapeHtml(diary.message_text)}</p>
                    </article>
                </div>
            `;
        }

        if (midias) {
            midias.innerHTML = `
                <div class="section-heading">
                    <p class="eyebrow">Fotos e videos</p>
                    <h2>Registros da construcao.</h2>
                </div>
                <div class="media-placeholder-grid media-gallery-grid">
                    ${media.length ? media.map((item) => {
                        const embed = item.type === "video" ? youtubeEmbed(item.youtube_url) : "";
                        return `
                            <article>
                                ${embed ? `<iframe src="${escapeHtml(embed)}" title="${escapeHtml(item.title)}" allowfullscreen></iframe>` : `<img src="${escapeHtml(item.image_url || item.thumbnail_url)}" alt="${escapeHtml(item.title)}">`}
                                <strong>${escapeHtml(item.title)}</strong>
                                <p>${escapeHtml(item.description)}</p>
                            </article>
                        `;
                    }).join("") : ` <
                article >
                <
                i class = "fa-solid fa-image" > < /i> <
                strong > Galeria em preparacao < /strong> <
                p > Os registros da obra serao publicados aqui. < /p> <
                /article>
            `}
                </div>
            `;
        }

        if (doacoes) {
            doacoes.innerHTML = `
                <div>
                    <p class="eyebrow">Doacoes</p>
                    <h2>${escapeHtml(diary.pix_key ? "Pix disponivel." : "Pix em breve.")}</h2>
                    <p>${escapeHtml(diary.pix_key ? `${diary.pix_receiver || "Favorecido"}${diary.pix_bank ? ` - ${diary.pix_bank}` : ""}: ${diary.pix_key}` : "A chave oficial de doacao sera publicada somente depois da confirmacao da lideranca.")}</p>
                </div>
                ${diary.pix_qrcode_url ? `<img class="pix-qr-code" src="${escapeHtml(diary.pix_qrcode_url)}" alt="QR Code Pix">` : `<a class="btn btn-primary" href="index.html#contato"><i class="fa-brands fa-whatsapp"></i>Falar com a IPEC</a>`}
            `;
        }
    }

    window.IpecSiteContent = {
        renderHomeExtras,
        renderDiaryPage
    };
})();
