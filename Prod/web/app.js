(() => {
"use strict";

/* ================= helpers ================= */
const ICONS = {
  overview: '<rect x="3" y="3" width="7" height="7" rx="1.6"/><rect x="14" y="3" width="7" height="7" rx="1.6"/><rect x="3" y="14" width="7" height="7" rx="1.6"/><rect x="14" y="14" width="7" height="7" rx="1.6"/>',
  inbox: '<path d="M3 13l3-8h12l3 8v6a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Z"/><path d="M3 13h5l1 3h6l1-3h5"/>',
  checklist: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M3.5 6l1.5 1.5L7.5 4.5"/><path d="M3.5 12l1.5 1.5L7.5 10.5"/><path d="M3.5 18l1.5 1.5L7.5 16.5"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/>',
  chat: '<path d="M21 12a8 8 0 0 1-8 8H4l2-4a8 8 0 1 1 15-4Z"/>',
  crm: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 5.5a3.2 3.2 0 0 1 0 6M18.5 14a5.5 5.5 0 0 1 3 6"/>',
  channels: '<path d="M9 3v4M15 3v4"/><path d="M7 7h10v4a5 5 0 0 1-10 0Z"/><path d="M12 16v5"/>',
  journal: '<rect x="5" y="4" width="14" height="16" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/>',
  econ: '<circle cx="12" cy="12" r="9"/><path d="M9 8l3 4 3-4M12 12v5M9 13h6"/>',
  refresh: '<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v5h-5"/>',
  logout: '<path d="M10 4H5v16h5"/><path d="M14 8l4 4-4 4M18 12H9"/>',
  key: '<circle cx="8" cy="14" r="4"/><path d="M11 11l9-9M17 5l3 3M14.5 7.5l2.5 2.5"/>',
  check: '<path d="M4 12.5l5 5L20 6.5"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="M13.5 6.5l4 4"/>',
  send: '<path d="M21 3L3 10.5l7 3 3 7L21 3Z"/><path d="M10 13.5L21 3"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
  alert: '<path d="M12 3l10 18H2L12 3Z"/><path d="M12 10v5M12 18h.01"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  user: '<circle cx="12" cy="8" r="3.6"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/>',
  plug: '<path d="M12 22v-5M8 2v5M16 2v5"/><path d="M6 7h12v4a6 6 0 0 1-12 0Z"/><path d="M9 22h6"/>',
  download: '<path d="M12 3v12M7 11l5 5 5-5M4 21h16"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
};

function svgIcon(name, size = 18) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ""}</svg>`;
}

function hydrateIcons(root = document) {
  root.querySelectorAll("[data-icon]").forEach((el) => {
    if (el.dataset.iconDone) return;
    el.innerHTML = svgIcon(el.dataset.icon, Number(el.dataset.iconSize) || 18);
    el.dataset.iconDone = "1";
  });
}

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const esc = (v) => String(v == null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const num = (n, digits) => Number(n || 0).toLocaleString("ru-RU", digits === undefined ? {} : { minimumFractionDigits: digits, maximumFractionDigits: digits });
const money = (n, digits = 0) => num(n, digits) + " ₽";

function parseYmd(s) {
  const parts = String(s || "").slice(0, 10).split("-").map(Number);
  return new Date(parts[0] || 2026, (parts[1] || 1) - 1, parts[2] || 1);
}
function fmtDateTime(iso) {
  if (!iso) return "—";
  const d = new Date(String(iso).replace(" ", "T"));
  if (isNaN(d.getTime())) return String(iso);
  return d.toLocaleDateString("ru-RU", { day: "2-digit", month: "2-digit", year: "numeric" }) + " " + d.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
}
function fmtTime(iso) {
  const d = new Date(String(iso).replace(" ", "T"));
  return isNaN(d.getTime()) ? "" : d.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
}
function fmtDateShort(iso) {
  if (!iso) return "";
  const d = new Date(String(iso).replace(" ", "T"));
  return isNaN(d.getTime()) ? String(iso).slice(0, 10) : d.toLocaleDateString("ru-RU", { day: "2-digit", month: "2-digit" });
}
function fmtDay(ymd) {
  return parseYmd(ymd).toLocaleDateString("ru-RU", { weekday: "short", day: "numeric", month: "long" });
}
function fmtDayLong(ymd) {
  return parseYmd(ymd).toLocaleDateString("ru-RU", { weekday: "long", day: "numeric", month: "long" });
}

const ERRORS = {
  bad_credentials: "Неверный логин или пароль",
  too_many_attempts: "Слишком много попыток входа. Попробуйте через 5 минут",
  unauthorized: "Сессия истекла — войдите заново",
  bad_current_password: "Текущий пароль указан неверно",
  password_too_short: "Новый пароль — минимум 8 символов",
  password_same: "Новый пароль совпадает с текущим",
  draft_not_found: "Черновик не найден",
  draft_rejected: "Черновик уже отклонён",
  task_not_approved: "Сначала утвердите задачу — она попадёт в календарь",
  task_not_found: "Задача не найдена",
  protocol_not_found: "Протокол не найден",
  bad_status: "Недопустимый статус",
  send_failed: "Не удалось отправить письмо: проверьте почтовый канал",
  sync_notify_failed: "Не удалось отправить уведомление",
  no_run: "Нет запуска разбора — сначала запустите разбор почты",
  blocked: "Есть незавершённые зависимые шаги",
  nothing_to_sync: "Нечего синхронизировать",
};
function humanError(msg) {
  const key = String(msg || "").trim();
  if (!key) return "Ошибка запроса";
  if (ERRORS[key]) return ERRORS[key];
  if (key.startsWith("blocked:")) return "Сначала завершите зависимые шаги: " + key.slice(8);
  if (key.startsWith("[")) return "Проверьте заполнение полей";
  return key;
}

const KIND_LABEL = { decision: "Решение", assignment: "Поручение", calendar: "Календарь" };
const KIND_CLASS = { decision: "terra", assignment: "blue", calendar: "gold" };
const STATUS_LABEL = { waiting_approval: "Ждёт решения", approved: "Утверждён", rejected: "Отклонён" };
const STATUS_CLASS = { waiting_approval: "gold", approved: "green", rejected: "red" };
const TASK_LABEL = { waiting: "Ожидает утверждения", approved: "В календаре", in_progress: "В работе", done: "Решён", open: "Открытый вопрос" };
const TASK_CLASS = { waiting: "gold", approved: "blue", in_progress: "terra", done: "green", open: "red" };
const ACTION_LABEL = {
  спросить_руководителя: "Спросить руководителя",
  в_сводку: "В сводку",
  делегировать: "Делегировать",
  игнорировать: "Игнорировать",
  авто: "Авто",
  "спросить руководителя": "Спросить руководителя",
  "в сводку": "В сводку",
  делегировать_: "Делегировать",
};
function actionLabel(a) {
  return ACTION_LABEL[a] || String(a || "").replace(/_/g, " ");
}

const state = {
  user: null,
  route: "overview",
  seq: 0,
  data: {},
  feed: { tab: "drafts", kind: "all", status: "all", selected: null, inboxSelected: null, editing: false, editBody: "", editComment: "" },
  protoSelected: null,
  chatSelected: null,
  calDay: null,
  crmQuery: "",
  modal: null,
};

async function api(path, opts = {}) {
  const init = { method: opts.method || "GET", credentials: "same-origin", headers: {} };
  if (opts.body !== undefined) {
    init.headers["Content-Type"] = "application/json";
    init.body = JSON.stringify(opts.body);
  }
  let res;
  try {
    res = await fetch(path, init);
  } catch (e) {
    throw new Error("Нет связи с сервером. Проверьте подключение.");
  }
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch (e) { data = text; }
  if (res.status === 401 && !path.startsWith("/api/auth/")) {
    showLogin();
    throw new Error("unauthorized");
  }
  if (!res.ok) {
    let detail = data && data.detail !== undefined ? data.detail : ("HTTP " + res.status);
    if (typeof detail !== "string") detail = JSON.stringify(detail);
    throw new Error(humanError(detail));
  }
  return data;
}

/* ================= toast & modal ================= */
let toastTimer = null;
function toast(msg, isError = false) {
  const el = $("#toast");
  el.textContent = msg;
  el.classList.toggle("err", !!isError);
  el.classList.add("on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("on"), 3400);
}

function openModal(html) {
  $("#modalRoot").innerHTML = `<div class="modal" data-backdrop="1"><div class="modal-card" role="dialog" aria-modal="true">${html}</div></div>`;
  hydrateIcons($("#modalRoot"));
}
function closeModal() {
  $("#modalRoot").innerHTML = "";
  state.modal = null;
}
function openConfirm({ title, text, confirmLabel = "Подтвердить", onConfirm }) {
  state.modal = { onConfirm };
  openModal(
    `<h3>${esc(title)}</h3><p>${esc(text)}</p>
     <div class="modal-actions">
       <button class="btn ghost" data-act="modal-close" type="button">Отмена</button>
       <button class="btn primary" data-act="modal-confirm" type="button">${esc(confirmLabel)}</button>
     </div>`
  );
}
function openPasswordModal() {
  openModal(
    `<h3>Смена пароля</h3><p>Задайте новый пароль длиной не менее 8 символов. После смены начальный пароль перестанет действовать.</p>
     <div id="pwError" class="login-error hidden" role="alert"></div>
     <label class="field"><span>Текущий пароль</span><input class="input" id="pwCurrent" type="password" autocomplete="current-password"></label>
     <label class="field"><span>Новый пароль</span><input class="input" id="pwNew" type="password" autocomplete="new-password"></label>
     <label class="field"><span>Повторите новый пароль</span><input class="input" id="pwRepeat" type="password" autocomplete="new-password"></label>
     <div class="modal-actions">
       <button class="btn ghost" data-act="modal-close" type="button">Отмена</button>
       <button class="btn primary" data-act="save-password" type="button">Сохранить пароль</button>
     </div>`
  );
}

/* ================= auth & shell ================= */
function showLogin() {
  closeModal();
  $("#appView").classList.add("hidden");
  $("#loginView").classList.remove("hidden");
  const err = $("#loginError");
  if (err) err.classList.add("hidden");
  let saved = "";
  try { saved = localStorage.getItem("asistant_login") || ""; } catch (e) {}
  if (saved && $("#loginInput")) $("#loginInput").value = saved;
  hydrateIcons($("#loginView"));
  setTimeout(() => { const target = saved ? $("#passwordInput") : $("#loginInput"); if (target) target.focus(); }, 30);
}

function showApp() {
  $("#loginView").classList.add("hidden");
  $("#appView").classList.remove("hidden");
  $("#pwBanner").classList.toggle("hidden", !(state.user && state.user.initial_password));
  hydrateIcons(document);
  const cookie = document.cookie || "";
  const chip = $("#todayChip");
  if (chip) {
    const text = new Date().toLocaleDateString("ru-RU", { weekday: "long", day: "numeric", month: "long" });
    chip.textContent = text.charAt(0).toUpperCase() + text.slice(1);
  }
}

function startApp() {
  showApp();
  if (!location.hash) history.replaceState(null, "", "#/overview");
  openRoute(parseRoute());
  refreshBadges();
}

async function submitLogin(e) {
  e.preventDefault();
  const login = $("#loginInput").value.trim();
  const password = $("#passwordInput").value;
  const err = $("#loginError");
  err.classList.add("hidden");
  if (!login || !password) {
    err.textContent = "Введите логин и пароль";
    err.classList.remove("hidden");
    return;
  }
  const btn = $("#loginSubmit");
  btn.disabled = true;
  btn.textContent = "Входим…";
  try {
    await api("/api/auth/login", { method: "POST", body: { login, password } });
    state.user = await api("/api/auth/me");
    try { localStorage.setItem("asistant_login", login); } catch (e2) {}
    $("#passwordInput").value = "";
    startApp();
  } catch (ex) {
    err.textContent = humanError(ex.message);
    err.classList.remove("hidden");
  } finally {
    btn.disabled = false;
    btn.textContent = "Войти в кабинет";
  }
}

async function logout() {
  try { await api("/api/auth/logout", { method: "POST" }); } catch (e) {}
  state.user = null;
  state.data = {};
  state.seq++;
  $("#view").innerHTML = "";
  showLogin();
}

async function refreshBadges() {
  try {
    const [summary, chat, protocols, health] = await Promise.all([
      api("/api/summary"), api("/api/chat"), api("/api/protocols"), api("/api/health"),
    ]);
    const m = summary.metrics || {};
    if (m.profile_name) {
      $("#profileName").textContent = m.profile_name;
      $("#avatarInitial").textContent = m.profile_name.trim().charAt(0).toUpperCase() || "А";
    }
    if (m.profile_role) $("#profileRole").textContent = m.profile_role;
    const waiting = (summary.drafts || []).filter((d) => d.status === "waiting_approval").length;
    setBadge("#navFeedBadge", waiting);
    let waitingTasks = 0;
    (protocols.protocols || []).forEach((p) => (p.tasks || []).forEach((t) => { if ((t.status || "waiting") === "waiting") waitingTasks++; }));
    setBadge("#navProtoBadge", waitingTasks);
    setBadge("#navChatBadge", chat.unread || 0);
    const dot = $("#engineDot");
    dot.classList.toggle("ok", !!(health && health.ok));
    $("#engineStatus").textContent = health && health.ok
      ? "Движок на связи · " + (health.demo_mode ? "демо-режим" : "живой режим")
      : "Движок недоступен";
  } catch (e) {
    const dot = $("#engineDot");
    if (dot) { dot.classList.remove("ok"); dot.classList.add("warn"); }
    const st = $("#engineStatus");
    if (st) st.textContent = "Нет связи с движком";
  }
}
function setBadge(sel, n) {
  const el = $(sel);
  if (!el) return;
  if (n > 0) { el.textContent = n > 99 ? "99+" : String(n); el.hidden = false; }
  else { el.hidden = true; }
}

function updateNav() {
  $$("#mainNav .nav-btn").forEach((b) => b.classList.toggle("on", b.dataset.route === state.route));
}
function parseRoute() {
  const h = location.hash.replace(/^#\/?/, "");
  return ROUTES[h] ? h : "overview";
}
async function navigate(route) {
  if (!ROUTES[route]) route = "overview";
  if (location.hash !== "#/" + route) {
    location.hash = "#/" + route;
  } else {
    openRoute(route);
  }
}
async function openRoute(route) {
  state.route = route;
  updateNav();
  const r = ROUTES[route];
  $("#pageTitle").textContent = r.title;
  $("#pageSub").textContent = r.sub;
  const mySeq = ++state.seq;
  $("#view").innerHTML = `<div class="loading"><span class="spinner"></span>Загружаем данные…</div>`;
  try {
    const data = await r.load();
    if (mySeq !== state.seq) return;
    state.data[route] = data;
    r.render(data);
    hydrateIcons($("#view"));
    afterRender(route);
  } catch (err) {
    if (mySeq !== state.seq || err.message === "unauthorized") return;
    $("#view").innerHTML = `<div class="card"><div class="empty">Не удалось загрузить раздел: ${esc(err.message)}<br><br><button class="btn" data-act="refresh" type="button">Повторить</button></div></div>`;
    hydrateIcons($("#view"));
  }
}
function rerender() {
  const r = ROUTES[state.route];
  if (!r || !state.data[state.route]) return;
  r.render(state.data[state.route]);
  hydrateIcons($("#view"));
  afterRender(state.route);
}
function afterRender(route) {
  if (route === "chat") {
    const ml = $(".msg-list");
    if (ml) ml.scrollTop = ml.scrollHeight;
  }
  if (route === "feed" || route === "protocols") {
    const on = $("#view .item.on");
    if (on && on.scrollIntoView) on.scrollIntoView({ block: "nearest" });
  }
}

/* ================= overview ================= */
async function loadOverview() {
  const [summary, econ, cal, chat, health] = await Promise.all([
    api("/api/summary"), api("/api/economics"), api("/api/calendar"), api("/api/chat"), api("/api/health"),
  ]);
  return { summary, econ, cal, chat, health };
}

function renderOverview(d) {
  const s = d.summary || {};
  const m = s.metrics || {};
  const drafts = s.drafts || [];
  const waiting = drafts.filter((x) => x.status === "waiting_approval");
  const firstName = String(m.profile_name || "руководитель").split(" ")[0];
  const lastRun = d.health && d.health.last_run ? d.health.last_run.finished_at : "";
  const calKind = drafts.filter((x) => x.kind === "calendar").length;
  const accuracy = m.accuracy && m.accuracy.accuracy != null ? Math.round(m.accuracy.accuracy * 100) : null;
  const coverage = m.citations_coverage != null ? Math.round(m.citations_coverage * 100) : null;
  const actions = m.actions || {};
  const actionRows = Object.keys(actions).map((k) => ({ k, v: actions[k] })).sort((a, b) => b.v - a.v);
  const maxAction = Math.max(1, ...actionRows.map((r) => r.v));
  const protocols = Object.values((d.cal && d.cal.protocols) || {});
  const events = (d.cal && d.cal.events) || [];
  const econ = d.econ || {};

  const html = `
    <div class="hero">
      <img src="/web/assets/asya.jpg" alt="Ася">
      <div class="hero-text">
        <h2>Здравствуйте, ${esc(firstName)}!</h2>
        <p>${lastRun ? "Последний разбор — " + esc(fmtDateTime(lastRun)) + ". " : ""}Ася разобрала <b>${esc(m.emails || 0)}</b> писем и подготовила <b>${esc(m.drafts || 0)}</b> черновиков. <b>${waiting.length}</b> ждут вашего решения — отправка только после подтверждения.</p>
      </div>
      <div class="hero-actions">
        <button class="btn primary" data-act="goto" data-route="feed" type="button">Открыть ленту</button>
        <button class="btn ghost" data-act="goto" data-route="protocols" type="button">Протоколы</button>
      </div>
    </div>

    <div class="kpi-grid">
      <div class="kpi">
        <div class="k-label"><span class="k-ico">${svgIcon("inbox", 16)}</span>Писем разобрано</div>
        <div class="k-value">${esc(m.emails || 0)}</div>
        <div class="k-sub">${accuracy != null ? "точность разбора " + accuracy + "%" : "разбор входящих"}${coverage != null ? " · источники " + coverage + "%" : ""}</div>
      </div>
      <div class="kpi">
        <div class="k-label"><span class="k-ico">${svgIcon("edit", 16)}</span>Черновиков готово</div>
        <div class="k-value">${esc(m.drafts || 0)}</div>
        <div class="k-sub">решения ${esc(m.decisions || 0)} · поручения ${esc(m.delegated || 0)} · календарь ${esc(calKind)}</div>
      </div>
      <div class="kpi accent">
        <div class="k-label"><span class="k-ico">${svgIcon("clock", 16)}</span>Ждут подтверждения</div>
        <div class="k-value">${esc(waiting.length)}</div>
        <div class="k-sub">${esc(m.auto_sends || 0)} автоотправок · решение всегда за вами</div>
      </div>
      <div class="kpi">
        <div class="k-label"><span class="k-ico">${svgIcon("checklist", 16)}</span>Задач из протоколов</div>
        <div class="k-value">${esc(m.protocol_tasks || 0)}</div>
        <div class="k-sub">протоколов ${esc(m.protocols || 0)} · открытых вопросов ${esc(m.protocol_open_questions || 0)}</div>
      </div>
    </div>

    <div class="cols">
      <div class="stack">
        <div class="card">
          <div class="card-head">
            <h2>Требует вашего решения</h2>
            <button class="btn link sm" data-act="goto" data-route="feed" type="button">Все черновики →</button>
          </div>
          <div class="mini-list">
            ${waiting.slice(0, 5).map((x) => `
              <div class="mini-row" data-act="open-draft" data-id="${esc(x.draft_id)}" role="button" tabindex="0">
                <div class="m-main">
                  <div class="m-title">${esc(x.subject)}</div>
                  <div class="m-sub">${esc(x.recipient)} · ${esc(x.topic)}</div>
                </div>
                <div class="m-side"><span class="chip ${KIND_CLASS[x.kind] || ""}">${esc(KIND_LABEL[x.kind] || x.kind)}</span></div>
              </div>`).join("") || `<div class="empty">Все черновики разобраны — новых решений нет.</div>`}
          </div>
        </div>

        <div class="card">
          <div class="card-head">
            <h2>Как Ася разобрала входящие</h2>
            <span class="small muted">${esc(m.emails || 0)} писем</span>
          </div>
          <div class="bars">
            ${actionRows.map((r) => `
              <div class="b-row">
                <span>${esc(actionLabel(r.k))}</span>
                <span class="bar ${r.k === "авто" ? "green" : ""}"><i style="width:${Math.max(4, Math.round(r.v / maxAction * 100))}%"></i></span>
                <span class="b-val">${esc(r.v)}</span>
              </div>`).join("") || `<div class="empty">Нет данных разбора.</div>`}
          </div>
        </div>
      </div>

      <div class="stack">
        <div class="card">
          <div class="card-head">
            <h2>Протоколы встреч</h2>
            <button class="btn link sm" data-act="goto" data-route="protocols" type="button">Все →</button>
          </div>
          <div class="mini-list">
            ${protocols.slice(0, 4).map((p) => {
              const total = (p.tasks || []).length;
              const inCal = p.approved_tasks || 0;
              const pct = total ? Math.round(inCal / total * 100) : 0;
              return `
              <div class="mini-row" data-act="open-protocol" data-id="${esc(p.id)}" role="button" tabindex="0">
                <div class="m-main">
                  <div class="m-title">${esc(p.title)}</div>
                  <div class="m-sub">${total} задач · в календаре ${inCal}${p.resolved_tasks ? " · решено " + p.resolved_tasks : ""}</div>
                  <div class="bar ${pct === 100 ? "green" : "gold"}"><i style="width:${pct}%"></i></div>
                </div>
                <div class="m-side"><span class="chip ${pct === 100 ? "green" : "gold"}">${pct}%</span></div>
              </div>`;
            }).join("") || `<div class="empty">Протоколов пока нет.</div>`}
          </div>
        </div>

        <div class="card">
          <div class="card-head">
            <h2>Ближайшие встречи</h2>
            <button class="btn link sm" data-act="goto" data-route="calendar" type="button">Календарь →</button>
          </div>
          <div class="mini-list">
            ${events.slice(0, 5).map((ev) => `
              <div class="mini-row static">
                <div class="m-main">
                  <div class="m-title">${esc(ev.summary)}</div>
                  <div class="m-sub">${esc(fmtDay(ev.date))} · ${esc(ev.start)}–${esc(ev.end)} · ${esc(String(ev.category || "").replace(/_/g, " "))}</div>
                </div>
                ${ev.protected ? `<div class="m-side"><span class="chip gold">${svgIcon("lock", 13)}</span></div>` : ""}
              </div>`).join("") || `<div class="empty">Событий нет.</div>`}
          </div>
        </div>

        <div class="card">
          <div class="card-head">
            <h2>Экономика</h2>
            <button class="btn link sm" data-act="goto" data-route="econ" type="button">Подробнее →</button>
          </div>
          <div class="big-number">${esc(money(econ.saving))} <small>/ мес экономии</small></div>
          <div class="muted small mt-sm">Черновик под ключ — ${esc(money(econ.cost_per_draft, Number.isInteger(econ.cost_per_draft) ? 0 : 1))} · окупаемость ${esc(String(econ.payback_months || 0).replace(".", ","))} мес · ${esc(d.chat && d.chat.unread ? d.chat.unread + " непрочитанных в чате" : "чат без непрочитанных")}</div>
        </div>
      </div>
    </div>`;
  $("#view").innerHTML = html;
}

/* ================= feed ================= */
async function loadFeed() {
  const [draftsData, summary] = await Promise.all([api("/api/drafts"), api("/api/summary")]);
  return { drafts: draftsData.drafts || [], inbox: summary.inbox || [] };
}

function filteredDrafts(f) {
  return (f.drafts || []).filter((d) => {
    if (state.feed.kind !== "all" && d.kind !== state.feed.kind) return false;
    if (state.feed.status !== "all" && d.status !== state.feed.status) return false;
    return true;
  });
}

function renderFeed(d) {
  state.data.feed = d;
  const f = state.feed;
  if (f.tab === "inbox") {
    const inbox = d.inbox || [];
    if (!f.inboxSelected || !inbox.some((x) => x.email_id === f.inboxSelected)) {
      f.inboxSelected = inbox.length ? inbox[0].email_id : null;
    }
    const sel = inbox.find((x) => x.email_id === f.inboxSelected);
    $("#view").innerHTML = `
      <div class="split">
        <div class="pane">
          <div class="pane-head">
            <div class="tabs">
              <button class="tab" data-act="feed-tab" data-tab="drafts" type="button">Черновики · ${(d.drafts || []).length}</button>
              <button class="tab on" data-act="feed-tab" data-tab="inbox" type="button">Письма · ${inbox.length}</button>
            </div>
          </div>
          <div class="list">
            ${inbox.map((x) => `
              <button class="item ${x.email_id === f.inboxSelected ? "on" : ""}" data-act="select-inbox" data-id="${esc(x.email_id)}" type="button">
                <div class="i-top"><span class="chip ${actionChipClass(x.action)}">${esc(actionLabel(x.action))}</span><span class="small muted">${esc(fmtDateShort(x.received))}</span></div>
                <div class="i-title">${esc(x.subject)}</div>
                <div class="i-sub">${esc(x.from_name)} · ${esc(x.topic)}</div>
              </button>`).join("") || `<div class="empty">Писем нет.</div>`}
          </div>
        </div>
        <div class="pane detail">
          ${sel ? renderInboxDetail(sel, d.drafts || []) : `<div class="empty-detail">Выберите письмо слева</div>`}
        </div>
      </div>`;
    return;
  }

  const list = filteredDrafts(d);
  if (!f.selected || !list.some((x) => x.draft_id === f.selected)) {
    const first = list.find((x) => x.status === "waiting_approval") || list[0];
    f.selected = first ? first.draft_id : null;
    f.editing = false;
  }
  const sel = (d.drafts || []).find((x) => x.draft_id === f.selected);
  const kinds = [
    { id: "all", label: "Все" }, { id: "decision", label: "Решения" }, { id: "assignment", label: "Поручения" }, { id: "calendar", label: "Календарь" },
  ];
  const statuses = [
    { id: "all", label: "Все статусы" }, { id: "waiting_approval", label: "Ждут решения" }, { id: "approved", label: "Утверждены" }, { id: "rejected", label: "Отклонены" },
  ];
  $("#view").innerHTML = `
    <div class="split">
      <div class="pane">
        <div class="pane-head">
          <div class="tabs">
            <button class="tab on" data-act="feed-tab" data-tab="drafts" type="button">Черновики · ${(d.drafts || []).length}</button>
            <button class="tab" data-act="feed-tab" data-tab="inbox" type="button">Письма · ${(d.inbox || []).length}</button>
          </div>
        </div>
        <div class="pane-head" style="border-top:0;padding-top:10px">
          <div class="row wrap gap-sm">
            ${kinds.map((k) => `<button class="chipbtn ${f.kind === k.id ? "on" : ""}" data-act="feed-kind" data-kind="${k.id}" type="button">${esc(k.label)}</button>`).join("")}
          </div>
          <div class="row wrap gap-sm">
            ${statuses.map((s) => `<button class="chipbtn ${f.status === s.id ? "on" : ""}" data-act="feed-status" data-status="${s.id}" type="button">${esc(s.label)}</button>`).join("")}
          </div>
        </div>
        <div class="list">
          ${list.map((x) => `
            <button class="item ${x.draft_id === f.selected ? "on" : ""}" data-act="select-draft" data-id="${esc(x.draft_id)}" type="button">
              <div class="i-top"><span class="chip ${KIND_CLASS[x.kind] || ""}">${esc(KIND_LABEL[x.kind] || x.kind)}</span><span class="small muted">${esc(fmtDateShort(x.created_at))}</span></div>
              <div class="i-title">${esc(x.subject)}</div>
              <div class="i-sub">${esc(x.recipient)} · ${esc(x.topic)}</div>
              <div class="i-meta">
                <span class="chip ${STATUS_CLASS[x.status] || ""}">${esc(x.status === "approved" && !x.sent ? "Утверждён" : STATUS_LABEL[x.status] || x.status)}</span>
                ${x.edited ? `<span class="chip plain">изменён</span>` : ""}
              </div>
            </button>`).join("") || `<div class="empty">По выбранным фильтрам черновиков нет.</div>`}
        </div>
      </div>
      <div class="pane detail">
        ${sel ? renderDraftDetail(sel) : `<div class="empty-detail">Выберите черновик слева</div>`}
      </div>
    </div>`;
}

function actionChipClass(action) {
  const a = String(action || "");
  if (a === "спросить_руководителя" || a === "спросить руководителя") return "terra";
  if (a === "делегировать") return "blue";
  if (a === "в_сводку" || a === "в сводку") return "gold";
  if (a === "авто") return "green";
  return "";
}

function renderDraftDetail(d) {
  const f = state.feed;
  const waiting = d.status === "waiting_approval";
  const kind = KIND_LABEL[d.kind] || d.kind;
  const statusText = d.status === "approved" ? (d.sent ? "Утверждён · отправлен" : "Утверждён") : (STATUS_LABEL[d.status] || d.status);
  const sources = d.sources || [];
  return `
    <h2>${esc(d.subject)}</h2>
    <div class="detail-meta">
      <span class="chip ${KIND_CLASS[d.kind] || ""}">${esc(kind)}</span>
      <span class="chip ${STATUS_CLASS[d.status] || ""}">${esc(statusText)}</span>
      <span class="chip">${esc(d.topic)}</span>
      ${d.edited ? `<span class="chip plain">отредактирован</span>` : ""}
    </div>
    <div class="meta-grid">
      <div><div class="mg-k">Получатель</div><div class="mg-v">${esc(d.recipient)}</div></div>
      <div><div class="mg-k">Адрес</div><div class="mg-v">${esc(d.to_email || "—")}</div></div>
      <div><div class="mg-k">Создан</div><div class="mg-v">${esc(fmtDateTime(d.created_at))}</div></div>
    </div>
    ${f.editing && waiting ? `
      <div class="field">
        <label for="draftEditor">Текст черновика</label>
        <textarea class="input" id="draftEditor" rows="12">${esc(f.editBody)}</textarea>
      </div>
      <div class="field">
        <label for="draftComment">Комментарий к правке (необязательно)</label>
        <input class="input" id="draftComment" type="text" value="${esc(f.editComment)}" placeholder="Например: уточнить срок">
      </div>
      <div class="detail-actions">
        <button class="btn primary" data-act="save-draft" data-id="${esc(d.draft_id)}" type="button">${svgIcon("check", 16)}Сохранить</button>
        <button class="btn ghost" data-act="cancel-edit" type="button">Отмена</button>
      </div>
    ` : `
      <div class="draft-body">${esc(d.body)}</div>
      ${sources.length ? `
        <div class="section-label">Источники</div>
        <div class="sources">
          ${sources.map((s) => `
            <div class="source">
              <div class="s-title">${esc(s.title || s.kind || "Источник")}</div>
              ${s.quote ? `<div class="s-quote">«${esc(s.quote)}»</div>` : ""}
              ${s.ref ? `<div class="s-ref">${esc(s.ref)}</div>` : ""}
            </div>`).join("")}
        </div>` : ""}
      <div class="detail-actions">
        ${waiting ? `
          <button class="btn primary" data-act="approve-draft" data-id="${esc(d.draft_id)}" type="button">${svgIcon("check", 16)}Утвердить</button>
          <button class="btn" data-act="edit-draft" data-id="${esc(d.draft_id)}" type="button">${svgIcon("edit", 16)}Редактировать</button>
          <button class="btn danger" data-act="reject-draft" data-id="${esc(d.draft_id)}" type="button">${svgIcon("x", 16)}Отклонить</button>
        ` : `
          <span class="chip ${STATUS_CLASS[d.status] || ""}">${esc(statusText)}</span>
          ${d.status === "approved" ? `<span class="small muted">${d.sent ? "Отправка выполнена." : "Отправка не выполнялась (демо-режим или решение без адресата)."}</span>` : `<span class="small muted">Черновик отклонён и не будет отправлен.</span>`}
        `}
      </div>
    `}`;
}

function renderInboxDetail(x, drafts) {
  const linked = drafts.find((d) => d.email_id === x.email_id);
  return `
    <h2>${esc(x.subject)}</h2>
    <div class="detail-meta">
      <span class="chip ${actionChipClass(x.action)}">${esc(actionLabel(x.action))}</span>
      <span class="chip">${esc(x.topic)}</span>
      ${x.action === "авто" ? `<span class="chip green">Авто</span>` : ""}
    </div>
    <div class="meta-grid">
      <div><div class="mg-k">От кого</div><div class="mg-v">${esc(x.from_name)}</div></div>
      <div><div class="mg-k">Получено</div><div class="mg-v">${esc(fmtDateTime(x.received))}</div></div>
      <div><div class="mg-k">Уверенность</div><div class="mg-v">${x.confidence != null ? Math.round(x.confidence * 100) + "%" : "—"}</div></div>
    </div>
    ${(x.reasons || []).length ? `
      <div class="section-label">Почему так</div>
      <ul style="margin:0 0 14px;padding-left:18px;font-size:14px;color:var(--ink-2)">
        ${x.reasons.map((r) => `<li>${esc(r)}</li>`).join("")}
      </ul>` : ""}
    ${(x.risks || []).length ? `
      <div class="section-label">Риски и темы</div>
      <div class="detail-meta">${x.risks.map((r) => `<span class="chip red">${esc(String(r).replace(/_/g, " "))}</span>`).join("")}</div>` : ""}
    ${(x.sources || []).length ? `
      <div class="section-label">Источники</div>
      <div class="sources">
        ${x.sources.map((s) => `
          <div class="source">
            <div class="s-title">${esc(s.title || s.kind || "Источник")}</div>
            ${s.quote ? `<div class="s-quote">«${esc(s.quote)}»</div>` : ""}
            ${s.ref ? `<div class="s-ref">${esc(s.ref)}</div>` : ""}
          </div>`).join("")}
      </div>` : ""}
    <div class="detail-actions">
      ${linked ? `<button class="btn primary" data-act="open-draft" data-id="${esc(linked.draft_id)}" type="button">${svgIcon("edit", 16)}Открыть черновик</button>` : `<span class="small muted">Черновик по этому письму не создавался.</span>`}
    </div>`;
}

/* ================= protocols ================= */
async function loadProtocols() {
  return await api("/api/protocols");
}

function renderProtocols(d) {
  state.data.protocols = d;
  const list = d.protocols || [];
  if (!state.protoSelected || !list.some((p) => p.id === state.protoSelected)) {
    state.protoSelected = list.length ? list[0].id : null;
  }
  const sel = list.find((p) => p.id === state.protoSelected);
  const progress = d.progress || {};
  $("#view").innerHTML = `
    <div class="split">
      <div class="pane">
        <div class="pane-head">
          <b style="font-size:14px">Протоколы встреч</b>
          <span class="chip plain">${list.length}</span>
        </div>
        <div class="list">
          ${list.map((p) => {
            const total = (p.tasks || []).length;
            const waiting = (p.tasks || []).filter((t) => (t.status || "waiting") === "waiting").length;
            const inCal = p.approved_tasks || 0;
            return `
            <button class="item ${p.id === state.protoSelected ? "on" : ""}" data-act="select-protocol" data-id="${esc(p.id)}" type="button">
              <div class="i-top"><span class="chip">${esc(p.id)}</span>${waiting ? `<span class="chip gold">${waiting} ждут</span>` : `<span class="chip green">утверждены</span>`}</div>
              <div class="i-title">${esc(p.title)}</div>
              <div class="i-sub">${total} задач · в календаре ${inCal}${p.resolved_tasks ? " · решено " + p.resolved_tasks : ""}</div>
            </button>`;
          }).join("") || `<div class="empty">Протоколов нет</div>`}
        </div>
      </div>
      <div class="pane detail">
        ${sel ? renderProtocolDetail(sel) : `<div class="empty-detail">Выберите протокол слева</div>`}
      </div>
    </div>`;
}

function renderProtocolDetail(p) {
  const tasks = p.tasks || [];
  const waiting = tasks.filter((t) => (t.status || "waiting") === "waiting").length;
  const done = tasks.filter((t) => t.status === "done").length;
  const inWork = tasks.filter((t) => t.status === "in_progress").length;
  const inCal = tasks.filter((t) => ["approved", "in_progress", "done", "open"].includes(t.status)).length;
  return `
    <div class="row between wrap mb">
      <div>
        <span class="chip">Встреча ${esc(p.id)}</span>
        <h2 style="margin-top:8px">${esc(p.title)}</h2>
      </div>
      ${waiting ? `<button class="btn primary" data-act="approve-protocol" data-id="${esc(p.id)}" type="button">${svgIcon("check", 16)}Утвердить все (${waiting})</button>` : ""}
    </div>
    <div class="proto-meta">
      <span class="chip">Задач: ${tasks.length}</span>
      <span class="chip blue">В календаре: ${inCal}</span>
      <span class="chip terra">В работе: ${inWork}</span>
      <span class="chip green">Решено: ${done}</span>
      ${waiting ? `<span class="chip gold">Ждут: ${waiting}</span>` : ""}
      ${p.revised_tasks ? `<span class="chip gold">С правками: ${p.revised_tasks}</span>` : ""}
    </div>
    ${(p.decisions || []).length ? `
      <details class="decisions" open>
        <summary>Решения встречи · ${p.decisions.length}</summary>
        <ul>${p.decisions.slice(0, 8).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
      </details>` : ""}
    <div class="section-label">Поручения</div>
    ${tasks.map((t, i) => renderTask(p.id, t, i)).join("") || `<div class="empty">Задач нет.</div>`}
    ${(p.open_questions || []).length ? `
      <div class="section-label" style="margin-top:16px">Открытые вопросы · ${p.open_questions.length}</div>
      <ul style="margin:0;padding-left:18px;font-size:13.5px;color:var(--ink-2);display:grid;gap:6px">
        ${p.open_questions.slice(0, 10).map((q) => `<li>${esc(q)}</li>`).join("")}
      </ul>` : ""}`;
}

function renderTask(pid, t, idx) {
  const st = t.status || "waiting";
  const acts = [];
  const base = `data-pid="${esc(pid)}" data-idx="${idx}"`;
  if (st === "waiting") {
    acts.push(`<button class="btn sm primary" data-act="task-approve" ${base} type="button">В календарь</button>`);
  }
  if (st === "approved" || st === "open") {
    acts.push(`<button class="btn sm" data-act="task-state" ${base} data-status="in_progress" type="button">В работу</button>`);
  }
  if (st === "approved" || st === "in_progress") {
    acts.push(`<button class="btn sm" data-act="task-state" ${base} data-status="done" type="button">Решён</button>`);
  }
  if (st === "done") {
    acts.push(`<button class="btn sm ghost" data-act="task-state" ${base} data-status="in_progress" type="button">Вернуть в работу</button>`);
  }
  const steps = t.steps_total ? `<span class="chip plain">шаги ${t.steps_done}/${t.steps_total}</span>` : "";
  return `
    <div class="task">
      <div class="t-text">${esc(t.text)}</div>
      <div class="t-meta">
        <span class="chip ${TASK_CLASS[st] || ""}">${esc(TASK_LABEL[st] || st)}</span>
        ${t.owner ? `<span>${svgIcon("user", 13)} ${esc(t.owner)}</span>` : ""}
        ${t.deadline ? `<span>${svgIcon("clock", 13)} ${esc(t.deadline)}</span>` : ""}
        ${steps}
        ${t.revised ? `<span class="chip gold">исправлена</span>` : ""}
      </div>
      ${t.note ? `<div class="t-note">${esc(t.note)}</div>` : ""}
      ${acts.length ? `<div class="t-actions">${acts.join("")}</div>` : ""}
    </div>`;
}

/* ================= calendar ================= */
async function loadCalendar() {
  return await api("/api/calendar");
}

function renderCalendar(d) {
  state.data.calendar = d;
  const days = d.days || [];
  if (!state.calDay || !days.includes(state.calDay)) state.calDay = days[0] || null;
  const events = (d.events || []).filter((ev) => ev.date === state.calDay);
  const tasks = d.tasks || [];
  const protos = d.protocols || {};
  const html = `
    <div class="cols">
      <div class="card">
        <div class="card-head">
          <h2>Расписание</h2>
          <span class="small muted">${days.length} рабочих дней в горизонте</span>
        </div>
        <div class="days">
          ${days.map((day) => {
            const dt = parseYmd(day);
            const wd = dt.toLocaleDateString("ru-RU", { weekday: "short" });
            const mon = dt.toLocaleDateString("ru-RU", { month: "short" });
            return `<button class="day ${day === state.calDay ? "on" : ""}" data-act="select-day" data-day="${esc(day)}" type="button">
              <div class="d-wd">${esc(wd)}</div>
              <div class="d-num">${dt.getDate()}</div>
              <div class="d-mon">${esc(mon.replace(".", ""))}</div>
            </button>`;
          }).join("") || `<div class="empty">Календарь пуст</div>`}
        </div>
        ${state.calDay ? `<div class="section-label" style="margin-top:6px">${esc(fmtDayLong(state.calDay))}</div>` : ""}
        <div>
          ${events.map((ev) => {
            const hasProto = ev.protocol_id && protos[ev.protocol_id];
            return `
            <div class="ev ${ev.protected ? "protected" : ""}" ${hasProto ? `data-act="open-protocol" data-id="${esc(ev.protocol_id)}" role="button" tabindex="0" style="cursor:pointer"` : ""}>
              <div class="e-time">${esc(ev.start)}–${esc(ev.end)}</div>
              <div class="e-main">
                <div class="e-title">${esc(ev.summary)}</div>
                <div class="e-sub">${esc(String(ev.category || "").replace(/_/g, " "))}${ev.protocol_topic ? " · " + esc(ev.protocol_topic) : ""}</div>
              </div>
              ${ev.protected ? `<span class="chip gold">${svgIcon("lock", 13)} защищено</span>` : ""}
            </div>`;
          }).join("") || `<div class="empty">На этот день встреч нет.</div>`}
        </div>
      </div>
      <div class="stack">
        <div class="card">
          <div class="card-head">
            <h2>Поручения в календаре</h2>
            <span class="chip ${tasks.length ? "green" : ""}">${tasks.length} из ${d.total || 0}</span>
          </div>
          <div class="mini-list">
            ${tasks.map((t) => `
              <div class="mini-row" data-act="open-protocol" data-id="${esc(t.protocol_id)}" role="button" tabindex="0">
                <div class="m-main">
                  <div class="m-title">${esc(t.text)}</div>
                  <div class="m-sub">${esc(t.owner || "владелец не назначен")} · срок ${esc(t.protocol || t.protocol_id)}${t.deadline ? " · " + esc(t.deadline) : ""}</div>
                </div>
                <div class="m-side"><span class="chip ${TASK_CLASS[t.status] || ""}">${esc(TASK_LABEL[t.status] || t.status)}</span></div>
              </div>`).join("") || `<div class="empty">Поручения появятся здесь после утверждения задач в протоколах.<br><br><button class="btn sm" data-act="goto" data-route="protocols" type="button">Открыть протоколы</button></div>`}
          </div>
        </div>
        <div class="card">
          <h3>Как это работает</h3>
          <p class="small muted mt-sm">Поручение из протокола встречи попадает в календарь только после вашего утверждения. Защищённые категории (например, 1:1 и планёрки) помечены замком.</p>
        </div>
      </div>
    </div>`;
  $("#view").innerHTML = html;
}

/* ================= chat ================= */
async function loadChat() {
  const data = await api("/api/chat");
  const threads = data.threads || [];
  const names = threads.map((t) => t.employee);
  if (!state.chatSelected || !names.includes(state.chatSelected)) {
    state.chatSelected = names[0] || null;
  }
  let thread = null;
  if (state.chatSelected) {
    thread = await api("/api/chat/messages?employee=" + encodeURIComponent(state.chatSelected));
  }
  return { data, thread };
}

function renderChat(d) {
  state.data.chat = d;
  const threads = (d.data && d.data.threads) || [];
  const thread = d.thread;
  const sel = state.chatSelected;
  $("#view").innerHTML = `
    <div class="split">
      <div class="pane">
        <div class="pane-head">
          <b style="font-size:14px">Диалоги</b>
          <span class="chip ${d.data && d.data.unread ? "terra" : ""}">${d.data && d.data.unread ? d.data.unread + " непрочит." : "все прочитаны"}</span>
        </div>
        <div class="list">
          ${threads.map((t) => `
            <button class="item ${t.employee === sel ? "on" : ""}" data-act="select-chat" data-name="${esc(t.employee)}" type="button">
              <div class="i-top">
                <span class="i-title" style="font-size:14px">${esc(t.employee)}</span>
                ${t.unread ? `<span class="chip terra">${t.unread}</span>` : `<span class="small muted">${esc(fmtTime(t.last_at))}</span>`}
              </div>
              <div class="i-sub">${esc(t.position || t.role || "")}</div>
              <div class="i-sub" style="color:var(--ink-2);white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical">${esc(t.last_text || "")}</div>
            </button>`).join("") || `<div class="empty">Диалогов нет</div>`}
        </div>
      </div>
      <div class="pane">
        ${thread ? renderThread(thread) : `<div class="empty-detail" style="padding:40px;text-align:center;color:var(--muted)">Выберите диалог слева</div>`}
      </div>
    </div>`;
}

function renderThread(thread) {
  const messages = thread.messages || [];
  const draft = thread.draft || {};
  return `
    <div class="card-head" style="padding:14px 18px;margin:0;border-bottom:1px solid var(--line);background:var(--paper-2)">
      <div>
        <h3>${esc(thread.employee || state.chatSelected || "")}</h3>
        <div class="small muted">${esc(thread.period_title || "за сегодня")} · сообщений: ${messages.length}</div>
      </div>
      <span class="chip">${esc(thread.role || "сотрудник")}</span>
    </div>
    <div class="msg-list">
      ${messages.map((m) => `
        <div class="msg ${m.direction === "out" ? "out" : "in"}">
          ${esc(m.text)}
          <span class="m-at">${esc(fmtDateTime(m.at))}${m.source && m.source !== "dashboard" ? " · " + esc(m.source) : ""}</span>
        </div>`).join("") || `<div class="empty">Сообщений нет.</div>`}
    </div>
    ${draft && draft.reply ? `
      <div class="draft-hint">
        <b>Черновик ответа Аси</b>${draft.reason ? `<span class="small muted"> · ${esc(draft.reason)}</span>` : ""}
        <div class="dh-text">${esc(draft.reply)}</div>
        <button class="btn sm" data-act="use-draft" data-text="${esc(draft.reply)}" type="button">Вставить в ответ</button>
      </div>` : ""}
    <div class="reply-box">
      <textarea class="input" id="replyText" rows="2" placeholder="Написать ответ…"></textarea>
      <button class="btn primary" data-act="send-reply" type="button">${svgIcon("send", 16)}Отправить</button>
    </div>`;
}

/* ================= crm ================= */
async function loadCrm() {
  return await api("/api/crm");
}

function renderCrm(d) {
  state.data.crm = d;
  const contacts = d.contacts || [];
  $("#view").innerHTML = `
    <div class="crm-stats">
      <div class="kpi"><div class="k-label">Всего контактов</div><div class="k-value">${esc(d.total || contacts.length)}</div></div>
      <div class="kpi"><div class="k-label">Внешние</div><div class="k-value">${esc(d.external || 0)}</div><div class="k-sub">клиенты и партнёры</div></div>
      <div class="kpi"><div class="k-label">Внутренние</div><div class="k-value">${esc(d.internal || 0)}</div><div class="k-sub">команда и коллеги</div></div>
      <div class="kpi"><div class="k-label">Писем в переписке</div><div class="k-value">${esc(d.letters || 0)}</div></div>
    </div>
    <div class="card">
      <div class="card-head">
        <h2>Контакты</h2>
        <div class="search">
          <span class="icon" data-icon="search"></span>
          <input class="input" id="crmSearch" type="search" placeholder="Поиск по имени, почте, теме" value="${esc(state.crmQuery)}">
        </div>
      </div>
      <div class="table-wrap">
        <table class="tbl">
          <thead><tr><th>Контакт</th><th>Тип</th><th>Писем</th><th>Последнее письмо</th><th>Действие</th><th>Темы</th></tr></thead>
          <tbody id="crmBody">${crmRows(contacts, state.crmQuery)}</tbody>
        </table>
      </div>
    </div>`;
}

function crmRows(contacts, query) {
  const q = String(query || "").trim().toLowerCase();
  const rows = contacts.filter((c) => {
    if (!q) return true;
    return [c.name, c.email, c.role, c.last_subject, (c.topics || []).join(" ")].join(" ").toLowerCase().includes(q);
  });
  if (!rows.length) return `<tr><td colspan="6"><div class="empty">Ничего не найдено</div></td></tr>`;
  return rows.map((c) => `
    <tr>
      <td><b>${esc(c.name)}</b><div class="small muted">${esc(c.email)}</div></td>
      <td><span class="chip ${c.external ? "terra" : "blue"}">${c.external ? "внешний" : "внутренний"}</span></td>
      <td>${esc(c.letters || 0)}</td>
      <td>${esc(c.last_subject || "—")}<div class="small muted">${esc(fmtDateTime(c.last_received))}</div></td>
      <td><span class="chip ${actionChipClass(c.last_action)}">${esc(actionLabel(c.last_action))}</span></td>
      <td>${(c.topics || []).map((t) => `<span class="chip plain">${esc(String(t).replace(/_/g, " "))}</span>`).join(" ")}</td>
    </tr>`).join("");
}

/* ================= channels ================= */
async function loadChannels() {
  const [channels, mailboxes] = await Promise.all([api("/api/channels"), api("/api/mailboxes")]);
  return { channels, mailboxes };
}

function renderChannels(d) {
  state.data.channels = d;
  const c = d.channels || {};
  const mb = d.mailboxes || {};
  const accounts = Object.keys(c.accounts || {});
  const cards = [
    {
      icon: "inbox", name: "Почта (IMAP/SMTP)", ready: !!c.mail_configured,
      desc: accounts.length ? "Активные ящики: " + accounts.length + " шт." : "Живые ящики для разбора входящих и отправки после утверждения. Задаются в .env движка или в реестре ящиков ниже.",
    },
    {
      icon: "chat", name: "Telegram-бот", ready: !!(c.telegram && c.telegram.configured),
      desc: (c.telegram && c.telegram.chat_id ? "chat_id задан" : "chat_id не задан") + " · уведомления и команды /status, /drafts, /approve, /reject.",
    },
    {
      icon: "user", name: "Личный Telegram", ready: !!c.telegram_user_ready,
      desc: c.telegram_user && c.telegram_user.configured
        ? (c.telegram_user.authorized ? "Аккаунт авторизован" + (c.telegram_user.username ? " · @" + c.telegram_user.username : "") : "Требуется вход в аккаунт")
        : "Ваш аккаунт Telegram: непрочитанные сообщения и черновики ответов.",
    },
    {
      icon: "plug", name: "Zoom", ready: !!c.zoom_ready,
      desc: c.zoom && c.zoom.configured ? "Приложение подключено" + (c.zoom.logged_in ? " · вход выполнен" : " · вход не выполнен") : "OAuth-приложение и ссылки встреч Zoom.",
    },
    {
      icon: "link", name: "Телемост", ready: !!c.telemost_ready,
      desc: c.telemost && c.telemost.configured ? "Ссылка на встречу задана" : "Ссылки на встречи в Телемосте.",
    },
    {
      icon: "crm", name: "Битрикс24", ready: !!c.bitrix24_ready,
      desc: c.bitrix24 && c.bitrix24.configured ? "Портал " + (c.bitrix24.portal || "подключён") : "CRM-портал: контакты, сделки и импорт.",
    },
  ];
  const list = mb.mailboxes || [];
  const providers = mb.providers || {};
  $("#view").innerHTML = `
    <div class="row between wrap mb">
      <div><b>Каналы связи</b> <span class="small muted">· статус проверяется по конфигурации движка</span></div>
      <button class="btn" data-act="channels-check" type="button">${svgIcon("refresh", 16)}Проверить каналы</button>
    </div>
    <div class="chan-grid mb">
      ${cards.map((x) => `
        <div class="chan">
          <div class="c-head">
            <span class="c-ico">${svgIcon(x.icon, 19)}</span>
            <div class="c-name" style="flex:1">${esc(x.name)}</div>
            <span class="chip ${x.ready ? "green" : "plain"}">${x.ready ? "Подключён" : "Не настроен"}</span>
          </div>
          <div class="c-desc">${esc(x.desc)}</div>
        </div>`).join("")}
    </div>

    <div class="cols even">
      <div class="card">
        <div class="card-head">
          <h2>Почтовые ящики</h2>
          <span class="chip">${list.length} шт.</span>
        </div>
        ${list.length ? `
          <div class="table-wrap"><table class="tbl">
            <thead><tr><th>Ящик</th><th>Провайдер</th><th>IMAP / SMTP</th><th>Статус</th></tr></thead>
            <tbody>
              ${list.map((m) => `<tr>
                <td><b>${esc(m.label || m.address)}</b><div class="small muted">${esc(m.address || "")}</div></td>
                <td>${esc(m.provider_title || m.provider || "")}</td>
                <td class="small">${esc(m.imap || "")}:${esc(m.imap_port || "")}<br>${esc(m.smtp || "")}:${esc(m.smtp_port || "")}</td>
                <td><span class="chip ${m.configured ? "green" : "gold"}">${m.configured ? "настроен" : "не настроен"}</span></td>
              </tr>`).join("")}
            </tbody>
          </table></div>` : `<div class="empty">Ящики ещё не подключены. Добавьте рабочий ящик — Ася начнёт разбирать входящую почту.</div>`}
      </div>

      <div class="card">
        <div class="card-head"><h2>Добавить ящик</h2></div>
        <form id="mailboxForm" autocomplete="off">
          <div class="row wrap">
            <label class="field" style="flex:1;min-width:170px"><span>Провайдер</span>
              <select class="input" id="mbProvider" name="provider">
                ${Object.keys(providers).map((k) => `<option value="${esc(k)}">${esc(providers[k].title || k)}</option>`).join("") || `<option value="custom">Другой</option>`}
              </select>
            </label>
            <label class="field" style="flex:1;min-width:170px"><span>Название</span>
              <input class="input" id="mbLabel" name="label" type="text" placeholder="Рабочая почта">
            </label>
          </div>
          <label class="field"><span>Адрес почты</span>
            <input class="input" id="mbAddress" name="address" type="email" placeholder="name@company.ru" required>
          </label>
          <label class="field"><span>Пароль приложения</span>
            <input class="input" id="mbPassword" name="password" type="password" autocomplete="new-password" required>
          </label>
          <label class="field"><span>Имя отправителя (необязательно)</span>
            <input class="input" id="mbFromName" name="from_name" type="text" placeholder="Иван Петров">
          </label>
          <div id="mbError" class="login-error hidden" role="alert"></div>
          <button class="btn primary" id="mbSubmit" type="submit">Проверить и добавить</button>
          <div class="small muted mt-sm">Пароль сохраняется локально на сервере (права 0600) и не показывается в интерфейсе и журналах.</div>
        </form>
      </div>
    </div>`;
}

/* ================= journal ================= */
async function loadJournal() {
  return await api("/api/journal?limit=100");
}

function payloadSummary(payload) {
  if (!payload || typeof payload !== "object") return String(payload || "");
  return Object.keys(payload)
    .filter((k) => !(payload[k] && typeof payload[k] === "object"))
    .map((k) => `${k}: ${payload[k]}`)
    .join(" · ");
}

function renderJournal(d) {
  state.data.journal = d;
  const runs = d.runs || [];
  const events = (d.events || []).slice().reverse();
  $("#view").innerHTML = `
    <div class="cols">
      <div class="card">
        <div class="card-head">
          <h2>Прогоны разбора</h2>
          <a class="btn sm" href="/api/journal.csv" target="_blank" rel="noopener">${svgIcon("download", 15)}Журнал CSV</a>
        </div>
        ${runs.length ? `
          <div class="table-wrap"><table class="tbl">
            <thead><tr><th>#</th><th>Начало</th><th>Завершение</th><th>Профиль</th></tr></thead>
            <tbody>
              ${runs.map((r) => `<tr>
                <td>${esc(r.id)}</td>
                <td>${esc(fmtDateTime(r.started_at))}</td>
                <td>${esc(fmtDateTime(r.finished_at))}</td>
                <td>${esc(r.profile_id || "—")}</td>
              </tr>`).join("")}
            </tbody>
          </table></div>` : `<div class="empty">Прогонов ещё не было.</div>`}
      </div>
      <div class="card">
        <div class="card-head"><h2>События</h2><span class="chip">${events.length}</span></div>
        <div class="timeline">
          ${events.slice(0, 60).map((ev) => `
            <div class="tl-item">
              <span class="tl-at">${esc(fmtDateTime(ev.at))}</span>
              <span><span class="chip plain">${esc(String(ev.kind || "").replace(/_/g, " "))}</span></span>
              <span class="tl-body">${esc(payloadSummary(ev.payload))}</span>
            </div>`).join("") || `<div class="empty">Событий пока нет.</div>`}
        </div>
      </div>
    </div>`;
}

/* ================= economics ================= */
async function loadEcon() {
  return await api("/api/economics");
}

function renderEcon(e) {
  state.data.econ = e;
  const dec = (n) => (Number.isInteger(Number(n)) ? 0 : 1);
  const share = Math.round((e.autonomous_share || 0) * 100);
  const savingShare = Math.round((e.saving_share || 0) * 100);
  const maxCost = Math.max(Number(e.manual_cost || 0), Number(e.agent_cost || 0), 1);
  $("#view").innerHTML = `
    <div class="hero">
      <div class="hero-text">
        <h2>Экономия ${esc(money(e.saving))} в месяц</h2>
        <p>Поток ${esc(e.requests_per_month || 0)} писем в месяц → ${esc(e.drafts_per_month || 0)} черновиков у Аси (${share}% автономно). Нагрузка руководителя снижается на ${savingShare}%.</p>
      </div>
      <div class="hero-actions">
        <span class="chip terra" style="font-size:14px;padding:8px 14px">Окупаемость ${esc(String(e.payback_months || 0).replace(".", ","))} мес</span>
      </div>
    </div>
    <div class="kpi-grid">
      <div class="kpi"><div class="k-label">Ручной разбор</div><div class="k-value">${esc(money(e.manual_cost))}</div><div class="k-sub">${esc(num(e.manual_hours, 1).replace(",0", ""))} ч в месяц</div></div>
      <div class="kpi"><div class="k-label">С Асей</div><div class="k-value">${esc(money(e.agent_cost))}</div><div class="k-sub">проверка ${esc(num(e.check_hours, 1).replace(",0", ""))} ч · токены ${esc(money(e.token_cost))}</div></div>
      <div class="kpi accent"><div class="k-label">Экономия</div><div class="k-value">${esc(money(e.saving))}</div><div class="k-sub">${savingShare}% от ручных затрат</div></div>
      <div class="kpi"><div class="k-label">Черновик под ключ</div><div class="k-value">${esc(num(e.cost_per_draft, dec(e.cost_per_draft)))} ₽</div><div class="k-sub">письмо — ${esc(num(e.cost_per_request, dec(e.cost_per_request)))} ₽</div></div>
    </div>
    <div class="cols even">
      <div class="card">
        <div class="card-head"><h2>Ручной режим против Аси</h2></div>
        <div class="bars">
          <div class="b-row">
            <span>Руками</span>
            <span class="bar"><i style="width:100%"></i></span>
            <span class="b-val">${esc(num(e.manual_cost))} ₽</span>
          </div>
          <div class="b-row">
            <span>С Асей</span>
            <span class="bar green"><i style="width:${Math.max(4, Math.round(Number(e.agent_cost || 0) / maxCost * 100))}%"></i></span>
            <span class="b-val">${esc(num(e.agent_cost))} ₽</span>
          </div>
        </div>
        <hr class="sep">
        <p class="small muted">В расчёт входят: разбор ${esc(e.requests_per_month)} писем/мес, ${share}% автономной доли, ${esc(num(e.manual_minutes))} мин ручного черновика и ${esc(num(e.check_minutes))} мин проверки при ставке ${esc(money(e.hourly_rate))}/час.</p>
      </div>
      <div class="card">
        <div class="card-head"><h2>Структура затрат</h2></div>
        <div class="table-wrap"><table class="tbl">
          <tbody>
            <tr><td>Ручные часы</td><td style="text-align:right">${esc(num(e.manual_hours, 1))} ч</td></tr>
            <tr><td>Часы проверки</td><td style="text-align:right">${esc(num(e.check_hours, 1))} ч</td></tr>
            <tr><td>Ручная стоимость</td><td style="text-align:right">${esc(money(e.manual_cost))}</td></tr>
            <tr><td>Проверка с Асей</td><td style="text-align:right">${esc(money(e.review_cost))}</td></tr>
            <tr><td>Токены LLM</td><td style="text-align:right">${esc(money(e.token_cost))}</td></tr>
            <tr><td>Инфраструктура</td><td style="text-align:right">${esc(money(e.infra_cost))}</td></tr>
            <tr><td><b>Итого с Асей</b></td><td style="text-align:right"><b>${esc(money(e.agent_cost))}</b></td></tr>
            <tr><td>Внедрение (разово)</td><td style="text-align:right">${esc(money(e.implementation_cost))}</td></tr>
            <tr><td>Окупаемость</td><td style="text-align:right">${esc(String(e.payback_months || 0).replace(".", ","))} мес</td></tr>
          </tbody>
        </table></div>
      </div>
    </div>`;
}

/* ================= actions ================= */
const ROUTES = {
  overview: { title: "Обзор", sub: "Сводка дня по почте, встречам и задачам", load: loadOverview, render: renderOverview },
  feed: { title: "Лента", sub: "Черновики Аси и разобранные письма — решение за вами", load: loadFeed, render: renderFeed },
  protocols: { title: "Протоколы", sub: "Решения встреч, поручения и их статусы", load: loadProtocols, render: renderProtocols },
  calendar: { title: "Календарь", sub: "Встречи и утверждённые поручения", load: loadCalendar, render: renderCalendar },
  chat: { title: "Чат", sub: "Сообщения команды и черновики ответов", load: loadChat, render: renderChat },
  crm: { title: "CRM", sub: "Контакты, переписка и последние действия", load: loadCrm, render: renderCrm },
  channels: { title: "Каналы", sub: "Почта, Telegram, Zoom, Телемост и Битрикс24", load: loadChannels, render: renderChannels },
  journal: { title: "Журнал", sub: "Прогоны разбора и события системы", load: loadJournal, render: renderJournal },
  econ: { title: "Экономика", sub: "Сколько экономит Ася в месяц", load: loadEcon, render: renderEcon },
};

async function reloadFeed() {
  await openRoute("feed");
  refreshBadges();
}
async function reloadProtocols() {
  await openRoute("protocols");
  refreshBadges();
}

async function handleAction(act, el, e) {
  switch (act) {
    case "goto":
      navigate(el.dataset.route);
      break;
    case "refresh":
      await openRoute(state.route);
      refreshBadges();
      break;
    case "modal-close":
      closeModal();
      break;
    case "modal-confirm": {
      const cb = state.modal && state.modal.onConfirm;
      closeModal();
      if (cb) await cb();
      break;
    }
    case "open-password":
      openPasswordModal();
      break;
    case "save-password": {
      const cur = $("#pwCurrent").value;
      const nw = $("#pwNew").value;
      const rep = $("#pwRepeat").value;
      const err = $("#pwError");
      err.classList.add("hidden");
      const fail = (msg) => { err.textContent = msg; err.classList.remove("hidden"); };
      if (!cur || !nw) return fail("Заполните все поля");
      if (nw.length < 8) return fail("Новый пароль — минимум 8 символов");
      if (nw !== rep) return fail("Пароли не совпадают");
      try {
        await api("/api/auth/password", { method: "POST", body: { current_password: cur, new_password: nw } });
        state.user = await api("/api/auth/me");
        closeModal();
        $("#pwBanner").classList.toggle("hidden", !state.user.initial_password);
        toast("Пароль изменён. Начальный пароль больше не действует.");
      } catch (ex) {
        fail(humanError(ex.message));
      }
      break;
    }
    case "open-draft": {
      state.feed.tab = "drafts";
      state.feed.kind = "all";
      state.feed.status = "all";
      state.feed.selected = el.dataset.id;
      state.feed.editing = false;
      navigate("feed");
      break;
    }
    case "open-protocol": {
      state.protoSelected = el.dataset.id;
      navigate("protocols");
      break;
    }
    case "feed-tab":
      state.feed.tab = el.dataset.tab;
      state.feed.editing = false;
      rerender();
      break;
    case "feed-kind":
      state.feed.kind = el.dataset.kind;
      state.feed.selected = null;
      state.feed.editing = false;
      rerender();
      break;
    case "feed-status":
      state.feed.status = el.dataset.status;
      state.feed.selected = null;
      state.feed.editing = false;
      rerender();
      break;
    case "select-draft":
      state.feed.selected = el.dataset.id;
      state.feed.editing = false;
      rerender();
      break;
    case "select-inbox":
      state.feed.inboxSelected = el.dataset.id;
      rerender();
      break;
    case "edit-draft": {
      const f = state.data.feed;
      const d = f && f.drafts.find((x) => x.draft_id === el.dataset.id);
      if (!d) return;
      state.feed.editing = true;
      state.feed.editBody = d.body || "";
      state.feed.editComment = "";
      rerender();
      break;
    }
    case "cancel-edit":
      state.feed.editing = false;
      rerender();
      break;
    case "save-draft": {
      const body = ($("#draftEditor") && $("#draftEditor").value || "").trim();
      const comment = ($("#draftComment") && $("#draftComment").value || "").trim();
      if (!body) { toast("Текст черновика не может быть пустым", true); return; }
      try {
        await api(`/api/drafts/${encodeURIComponent(el.dataset.id)}/edit`, { method: "POST", body: { body, comment } });
        state.feed.editing = false;
        toast("Изменения сохранены");
        await reloadFeed();
      } catch (ex) { toast(humanError(ex.message), true); }
      break;
    }
    case "approve-draft": {
      const f = state.data.feed;
      const d = f && f.drafts.find((x) => x.draft_id === el.dataset.id);
      if (!d) return;
      const id = el.dataset.id;
      openConfirm({
        title: "Утвердить черновик?",
        text: `«${d.subject}» — получатель ${d.recipient}. ${d.kind === "decision" ? "Решение будет отмечено утверждённым." : "В живом режиме письмо уйдёт через подключённый ящик; в демо-режиме отправка имитируется."}`,
        confirmLabel: "Утвердить",
        onConfirm: async () => {
          try {
            const res = await api(`/api/drafts/${encodeURIComponent(id)}/approve`, { method: "POST" });
            if (res && res.mock) toast("Черновик утверждён (демо-отправка)");
            else if (res && res.note) toast(res.note);
            else toast("Черновик утверждён");
            await reloadFeed();
          } catch (ex) { toast(humanError(ex.message), true); }
        },
      });
      break;
    }
    case "reject-draft": {
      const id = el.dataset.id;
      openConfirm({
        title: "Отклонить черновик?",
        text: "Письмо не будет отправлено. Черновик останется в ленте со статусом «Отклонён».",
        confirmLabel: "Отклонить",
        onConfirm: async () => {
          try {
            await api(`/api/drafts/${encodeURIComponent(id)}/reject`, { method: "POST", body: { comment: "" } });
            toast("Черновик отклонён");
            await reloadFeed();
          } catch (ex) { toast(humanError(ex.message), true); }
        },
      });
      break;
    }
    case "select-protocol":
      state.protoSelected = el.dataset.id;
      rerender();
      break;
    case "approve-protocol": {
      const pid = el.dataset.id;
      openConfirm({
        title: "Утвердить все поручения?",
        text: "Все задачи протокола, ожидающие утверждения, попадут в календарь. Уже утверждённые задачи не изменятся.",
        confirmLabel: "Утвердить все",
        onConfirm: async () => {
          try {
            const res = await api(`/api/protocols/${encodeURIComponent(pid)}/approve`, { method: "POST" });
            toast(`В календарь добавлено задач: ${res && res.approved != null ? res.approved : 0}`);
            await reloadProtocols();
          } catch (ex) { toast(humanError(ex.message), true); }
        },
      });
      break;
    }
    case "task-approve": {
      try {
        await api(`/api/protocols/${encodeURIComponent(el.dataset.pid)}/tasks/${el.dataset.idx}/approve`, { method: "POST" });
        toast("Поручение добавлено в календарь");
        await reloadProtocols();
      } catch (ex) { toast(humanError(ex.message), true); }
      break;
    }
    case "task-state": {
      try {
        await api(`/api/protocols/${encodeURIComponent(el.dataset.pid)}/tasks/${el.dataset.idx}/state`, { method: "POST", body: { status: el.dataset.status, note: "" } });
        toast("Статус задачи обновлён");
        await reloadProtocols();
      } catch (ex) { toast(humanError(ex.message), true); }
      break;
    }
    case "select-day":
      state.calDay = el.dataset.day;
      rerender();
      break;
    case "select-chat": {
      const name = el.dataset.name;
      state.chatSelected = name;
      try {
        await api(`/api/chat/read?employee=${encodeURIComponent(name)}`, { method: "POST" });
      } catch (ex) {}
      await openRoute("chat");
      refreshBadges();
      break;
    }
    case "use-draft": {
      const ta = $("#replyText");
      if (ta) { ta.value = el.dataset.text || ""; ta.focus(); }
      break;
    }
    case "send-reply": {
      const ta = $("#replyText");
      const text = (ta && ta.value || "").trim();
      if (!text) { toast("Введите текст ответа", true); return; }
      if (!state.chatSelected) return;
      try {
        await api("/api/chat/reply", { method: "POST", body: { employee: state.chatSelected, text } });
        toast("Ответ отправлен");
        await openRoute("chat");
        refreshBadges();
      } catch (ex) { toast(humanError(ex.message), true); }
      break;
    }
    case "channels-check": {
      try {
        const res = await api("/api/channels/check", { method: "POST" });
        state.data.channels = { ...(state.data.channels || {}), channels: res };
        toast("Каналы проверены");
        await openRoute("channels");
      } catch (ex) { toast(humanError(ex.message), true); }
      break;
    }
    default:
      break;
  }
}

/* ================= wiring ================= */
document.addEventListener("DOMContentLoaded", () => {
  hydrateIcons(document);
  $("#loginForm").addEventListener("submit", submitLogin);
  $("#logoutBtn").addEventListener("click", logout);
  $("#refreshBtn").addEventListener("click", async () => {
    await openRoute(state.route);
    refreshBadges();
  });
  $("#openPasswordBtn").addEventListener("click", openPasswordModal);
  $("#bannerPasswordBtn").addEventListener("click", openPasswordModal);

  $("#mainNav").addEventListener("click", (e) => {
    const btn = e.target.closest(".nav-btn");
    if (!btn) return;
    navigate(btn.dataset.route);
  });

  $("#view").addEventListener("click", (e) => {
    const el = e.target.closest("[data-act]");
    if (!el) return;
    if (el.dataset.act === "modal-close" || el.dataset.act === "modal-confirm") return;
    handleAction(el.dataset.act, el, e);
  });
  $("#view").addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const el = e.target.closest("[data-act]");
    if (el && ["open-draft", "open-protocol"].includes(el.dataset.act)) {
      e.preventDefault();
      handleAction(el.dataset.act, el, e);
    }
  });
  $("#view").addEventListener("input", (e) => {
    if (e.target && e.target.id === "crmSearch") {
      state.crmQuery = e.target.value;
      const body = $("#crmBody");
      const d = state.data.crm;
      if (body && d) body.innerHTML = crmRows(d.contacts || [], state.crmQuery);
      return;
    }
    if (e.target && e.target.id === "draftEditor") state.feed.editBody = e.target.value;
    if (e.target && e.target.id === "draftComment") state.feed.editComment = e.target.value;
  });
  $("#view").addEventListener("submit", async (e) => {
    if (!e.target || e.target.id !== "mailboxForm") return;
    e.preventDefault();
    const err = $("#mbError");
    err.classList.add("hidden");
    const payload = {
      provider: $("#mbProvider").value,
      label: $("#mbLabel").value.trim(),
      address: $("#mbAddress").value.trim(),
      password: $("#mbPassword").value,
      from_name: $("#mbFromName").value.trim(),
    };
    if (!payload.address || !payload.password) {
      err.textContent = "Укажите адрес почты и пароль приложения";
      err.classList.remove("hidden");
      return;
    }
    const btn = $("#mbSubmit");
    btn.disabled = true;
    btn.textContent = "Проверяем…";
    try {
      const res = await api("/api/mailboxes", { method: "POST", body: payload });
      const check = res && res.check;
      if (check && check.ok === false) {
        toast("Ящик сохранён, но вход не выполнен: " + (check.detail || "проверьте пароль приложения"), true);
      } else {
        toast("Ящик добавлен и проверен");
      }
      await openRoute("channels");
      refreshBadges();
    } catch (ex) {
      err.textContent = humanError(ex.message);
      err.classList.remove("hidden");
      btn.disabled = false;
      btn.textContent = "Проверить и добавить";
    }
  });

  $("#modalRoot").addEventListener("click", (e) => {
    const el = e.target.closest("[data-act]");
    if (el) { handleAction(el.dataset.act, el, e); return; }
    if (e.target && e.target.dataset && e.target.dataset.backdrop) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
  });

  window.addEventListener("hashchange", () => {
    if (!state.user) return;
    openRoute(parseRoute());
  });

  (async () => {
    try {
      state.user = await api("/api/auth/me");
      startApp();
    } catch (e) {
      showLogin();
    }
  })();
});
})();
