(() => {
  const key = "ipec-ensino-session";
  const $ = (id) => document.getElementById(id);
  const esc = (value = "") => String(value).replace(/[&<>\"']/g, (char) => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#039;" }[char]));
  let session = null, profile = null;

  function show(message = "") { $("message").textContent = message; }
  function logout() { localStorage.removeItem(key); location.reload(); }
  function courseCard(course) {
    return `<article class="course-card"><h3>${esc(course.titulo)}</h3><p>${esc(course.descricao || "Conteúdo e encontros do curso.")}</p><div class="course-meta"><span>${esc(course.dia_semana || "Dia a definir")} ${course.horario ? "• " + esc(course.horario) : ""}</span><span>${course.data_inicio ? "Início: " + esc(course.data_inicio) : ""}</span></div></article>`;
  }
  async function loadCourses() {
    const token = session.access_token;
    let courses = [];
    if (profile.role === "admin") {
      $("adminLink").classList.remove("hidden");
      courses = await IpecSupabase.request("ensino_cursos?select=*&ativo=eq.true&order=data_inicio.asc", {}, token);
    } else if (profile.role === "teacher") {
      courses = await IpecSupabase.request(`ensino_cursos?select=*&professor_id=eq.${encodeURIComponent(profile.id)}&ativo=eq.true&order=data_inicio.asc`, {}, token);
    } else if (profile.role === "student") {
      const enrollments = await IpecSupabase.request(`ensino_matriculas?select=curso:ensino_cursos(*)&aluno_id=eq.${encodeURIComponent(profile.id)}&status=eq.ativo`, {}, token);
      courses = enrollments.map((item) => item.curso).filter(Boolean);
    } else throw new Error("Este acesso não possui perfil de Ensino IPEC.");
    $("courseList").innerHTML = courses.length ? courses.map(courseCard).join("") : "<article class=\"course-card\"><h3>Nenhum curso disponível</h3><p>Quando a administração cadastrar sua turma, ela aparecerá aqui.</p></article>";
  }
  async function enter(saved) {
    session = saved;
    profile = await IpecSupabase.getProfile(session.user.id, session.access_token);
    if (!profile || !["admin", "teacher", "student"].includes(profile.role)) throw new Error("Este acesso não está liberado para o Ensino IPEC.");
    $("loginView").classList.add("hidden"); $("dashboardView").classList.remove("hidden");
    $("welcome").textContent = `Olá, ${profile.email.split("@")[0]}!`;
    $("roleText").textContent = profile.role === "teacher" ? "Suas turmas como professor." : profile.role === "admin" ? "Visão geral dos cursos ativos." : "Seus cursos matriculados.";
    await loadCourses();
  }
  $("loginForm").addEventListener("submit", async (event) => {
    event.preventDefault(); show("");
    try { const next = await IpecSupabase.signIn($("email").value.trim(), $("password").value); localStorage.setItem(key, JSON.stringify(next)); await enter(next); }
    catch (error) { show("Não foi possível entrar. Confira seus dados ou peça acesso à administração."); }
  });
  $("logout").addEventListener("click", logout);
  try { const saved = JSON.parse(localStorage.getItem(key) || "null"); if (saved?.access_token) enter(saved).catch(logout); } catch { logout(); }
})();
