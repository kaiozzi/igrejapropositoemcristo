(() => {
  const key = "ipec-ensino-session", $ = (id) => document.getElementById(id);
  const esc = (v = "") => String(v).replace(/[&<>\"']/g, (c) => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[c]));
  let session, data = { people: [], rooms: [], courses: [], enrollments: [] };
  const request = (path, options = {}) => IpecSupabase.request(path, options, session.access_token);
  const message = (text = "") => $("message").textContent = text;
  const option = (id, text) => `<option value="${esc(id)}">${esc(text)}</option>`;
  async function refresh() {
    const [people, rooms, courses, enrollments] = await Promise.all([
      request("profiles?select=*&role=in.(teacher,student)&order=email.asc"), request("ensino_salas?select=*&order=nome.asc"),
      request("ensino_cursos?select=*&order=created_at.desc"), request("ensino_matriculas?select=*&status=eq.ativo&order=created_at.desc")
    ]);
    data = { people, rooms, courses, enrollments }; render();
  }
  function render() {
    const teachers = data.people.filter((p) => p.role === "teacher"), students = data.people.filter((p) => p.role === "student");
    $("peopleList").innerHTML = data.people.length ? data.people.map((p) => `<div class="row"><div><strong>${esc(p.email)}</strong><span>${p.role === "teacher" ? "Professor" : "Aluno"}</span></div></div>`).join("") : "Nenhuma pessoa cadastrada.";
    $("roomList").innerHTML = data.rooms.length ? data.rooms.map((r) => `<div class="row"><div><strong>${esc(r.nome)}</strong><span>${r.capacidade ? r.capacidade + " lugares · " : ""}${esc(r.descricao || "Sem descrição")}</span></div></div>`).join("") : "Nenhuma sala cadastrada.";
    const nameOf = (id) => data.people.find((p) => p.id === id)?.email || "Não definido";
    const roomOf = (id) => data.rooms.find((r) => r.id === id)?.nome || "Sem sala";
    $("courseList").innerHTML = data.courses.length ? data.courses.map((c) => `<div class="row"><div><strong>${esc(c.titulo)}</strong><span>${esc(nameOf(c.professor_id))} · ${esc(roomOf(c.sala_id))}${c.dia_semana ? " · " + esc(c.dia_semana) : ""}</span></div></div>`).join("") : "Nenhum curso cadastrado.";
    $("enrollmentList").innerHTML = data.enrollments.length ? data.enrollments.map((m) => `<div class="row"><div><strong>${esc(nameOf(m.aluno_id))}</strong><span>${esc(data.courses.find((c) => c.id === m.curso_id)?.titulo || "Curso")}</span></div></div>`).join("") : "Nenhuma matrícula ativa.";
    $("courseTeacher").innerHTML = `<option value="">Selecione</option>${teachers.map((p) => option(p.id, p.email)).join("")}`;
    $("courseRoom").innerHTML = `<option value="">Sem sala definida</option>${data.rooms.filter((r) => r.ativa).map((r) => option(r.id, r.nome)).join("")}`;
    $("enrollmentStudent").innerHTML = `<option value="">Selecione</option>${students.map((p) => option(p.id, p.email)).join("")}`;
    $("enrollmentCourse").innerHTML = `<option value="">Selecione</option>${data.courses.filter((c) => c.ativo).map((c) => option(c.id, c.titulo)).join("")}`;
  }
  async function enter(next) {
    session = next; const p = await IpecSupabase.getProfile(next.user.id, next.access_token);
    if (p?.role !== "admin") throw new Error("Acesso restrito ao administrador geral.");
    $("loginView").classList.add("hidden"); $("adminView").classList.remove("hidden"); await refresh();
  }
  $("loginForm").addEventListener("submit", async (e) => { e.preventDefault(); message(""); try { const next = await IpecSupabase.signIn($("email").value.trim(), $("password").value); localStorage.setItem(key, JSON.stringify(next)); await enter(next); } catch { message("Acesso permitido somente para o administrador geral."); } });
  $("personForm").addEventListener("submit", async (e) => { e.preventDefault(); try { await IpecSupabase.createUser({ email: $("personEmail").value.trim(), password: $("personPassword").value, role: $("personRole").value, unit_id: null, unit_ids: [] }, session.access_token); e.target.reset(); await refresh(); } catch (error) { alert(error.message || "Não foi possível cadastrar a pessoa."); } });
  $("roomForm").addEventListener("submit", async (e) => { e.preventDefault(); try { await request("ensino_salas", { method:"POST", headers:{Prefer:"return=representation"}, body:JSON.stringify({ nome:$("roomName").value.trim(), capacidade:Number($("roomCapacity").value) || null, descricao:$("roomDescription").value.trim() || null }) }); e.target.reset(); await refresh(); } catch (error) { alert(error.message); } });
  $("courseForm").addEventListener("submit", async (e) => { e.preventDefault(); try { await request("ensino_cursos", { method:"POST", headers:{Prefer:"return=representation"}, body:JSON.stringify({ titulo:$("courseTitle").value.trim(), descricao:$("courseDescription").value.trim() || null, professor_id:$("courseTeacher").value || null, sala_id:$("courseRoom").value || null, dia_semana:$("courseDay").value.trim() || null, horario:$("courseTime").value.trim() || null, data_inicio:$("courseStart").value || null, data_fim:$("courseEnd").value || null }) }); e.target.reset(); await refresh(); } catch (error) { alert(error.message); } });
  $("enrollmentForm").addEventListener("submit", async (e) => { e.preventDefault(); const aluno_id=$("enrollmentStudent").value, curso_id=$("enrollmentCourse").value; if (!aluno_id || !curso_id) return alert("Selecione o aluno e o curso."); try { await request("ensino_matriculas", { method:"POST", headers:{Prefer:"return=representation"}, body:JSON.stringify({ aluno_id, curso_id }) }); e.target.reset(); await refresh(); } catch (error) { alert("Não foi possível concluir a matrícula: " + error.message); } });
  document.querySelectorAll(".tabs button").forEach((button) => button.addEventListener("click", () => { document.querySelectorAll(".tabs button").forEach((b) => b.classList.remove("active")); document.querySelectorAll(".admin-grid").forEach((p) => p.classList.add("hidden")); button.classList.add("active"); $(button.dataset.tab).classList.remove("hidden"); }));
  $("logout").addEventListener("click", () => { localStorage.removeItem(key); location.reload(); });
  try { const saved=JSON.parse(localStorage.getItem(key)||"null"); if(saved?.access_token) enter(saved).catch(() => localStorage.removeItem(key)); } catch {}
})();
