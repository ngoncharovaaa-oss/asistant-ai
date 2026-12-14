(() => {
"use strict";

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
  back: '<path d="M15 5l-7 7 7 7"/>',
  chevron: '<path d="M9 5l7 7-7 7"/>',
  more: '<circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/>',
  alert: '<path d="M12 3l10 18H2L12 3Z"/><path d="M12 10v5M12 18h.01"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  user: '<circle cx="12" cy="8" r="3.6"/><path d="M4.5 20a7.5 7.5 0 0 1 15 0"/>',
  plug: '<path d="M12 22v-5M8 2v5M16 2v5"/><path d="M6 7h12v4a6 6 0 0 1-12 0Z"/><path d="M9 22h6"/>',
  download: '<path d="M12 3v12M7 11l5 5 5-5M4 21h16"/>',
  install: '<path d="M12 3v11M8 10l4 4 4-4"/><path d="M5 17v3h14v-3"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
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
function fmtDateShort(iso) {
  if (!iso) return "";
  const d = new Date(String(iso).replace(" ", "T"));
  return isNaN(d.getTime()) ? String(iso).slice(0, 10) : d.toLocaleDateString("ru-RU", { day: "2-digit", month: "2-digit" });
}
function fmtTime(iso) {
  const d = new Date(String(iso).replace(" ", "T"));
  return isNaN(d.getTime()) ? "" : d.toLocaleTimeString("ru-RU", { hour: "2-digit", minute: "2-digit" });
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
  send_failed: "Не удалось отправить: проверьте канал",
  no_run: "Нет запуска разбора",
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
  "спросить_руководителя": "Спросить руководителя",
  "в_сводку": "В сводку",
  "делегировать": "Делегировать",
  "игнорировать": "Игнорировать",
  "авто": "Авто",
  "спросить руководителя": "Спросить руководителя",
  "в сводку": "В сводку",
};
function actionLabel(a) { return ACTION_LABEL[a] || String(a || "").replace(/_/g, " "); }
function actionChipClass(action) {
  const a = String(action || "");
  if (a === "спросить_руководителя" || a === "спросить руководителя") return "terra";
  if (a === "делегировать") return "blue";
  if (a === "в_сводку" || a === "в сводку") return "gold";
  if (a === "авто") return "green";
  return "";
}

const state = {
  user: null,
  tab: "overview",
  seq: 0,
  data: {},
  feed: { tab: "drafts", kind: "all" },
  plan: { tab: "calendar", day: null },
  chatSelected: null,
  sheet: null,
  confirmCb: null,
  deferredPrompt: null,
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
    throw new Error("Нет сети. Проверьте подключение.");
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

/* ============ toast / confirm ============ */
let toastTimer = null;
function toast(msg, isError = false) {
  const el = $("#toast");
  if (!el) return;
  el.textContent = msg;
  el.classList.toggle("err", !!isError);
  el.classList.add("on");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove("on"), 3200);
}
function mobileConfirm(title, text, onYes, label = "Подтвердить") {
  state.confirmCb = onYes;
  $("#confirmRoot").innerHTML = `
    <div class="m-modal">
      <div class="m-modal-card">
        <h3>${esc(title)}</h3>
        <p>${esc(text)}</p>
        <div class="m-modal-actions">
          <button class="btn ghost" data-act="confirm-cancel" type="button">Отмена</button>
          <button class="btn primary" data-act="confirm-yes" type="button">${esc(label)}</button>
        </div>
      </div>
    </div>`;
}
function closeConfirm() {
  $("#confirmRoot").innerHTML = "";
  state.confirmCb = null;
}

/* ============ auth ============ */
function showLogin() {
  state.sheet = null;
  $("#sheet").classList.add("hidden");
  $("#sheet").innerHTML = "";
  closeConfirm();
  $("#appView").classList.add("hidden");
  $("#loginView").classList.remove("hidden");
  const err = $("#loginError");
  if (err) err.classList.add("hidden");
  let saved = "";
  try { saved = localStorage.getItem("asistant_login") || ""; } catch (e) {}
  if (saved) $("#loginInput").value = saved;
  hydrateIcons($("#loginView"));
  setTimeout(() => { const t = saved ? $("#passwordInput") : $("#loginInput"); if (t) t.focus(); }, 40);
}

function showApp() {
  $("#loginView").classList.add("hidden");
  $("#appView").classList.remove("hidden");
  hydrateIcons($("#appView"));
}

function startApp() {
  showApp();
  state.tab = parseTab();
  history.replaceState(null, "", "#/" + state.tab);
  renderTab();
  refreshBadges();
}

function parseTab() {
  const h = location.hash.replace(/^#\/?/, "");
  return TABS[h] ? h : "overview";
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
    btn.textContent = "Войти";
  }
}

async function logout() {
  try { await api("/api/auth/logout", { method: "POST" }); } catch (e) {}
  state.user = null;
  state.data = {};
  state.seq++;
  $("#mView").innerHTML = "";
  showLogin();
}

function setBadge(sel, n) {
  const el = $(sel);
  if (!el) return;
  if (n > 0) { el.textContent = n > 99 ? "99+" : String(n); el.classList.remove("hidden"); }
  else el.classList.add("hidden");
}

async function refreshBadges() {
  try {
    const [summary, chat, protocols] = await Promise.all([api("/api/summary"), api("/api/chat"), api("/api/protocols")]);
    const waiting = (summary.drafts || []).filter((d) => d.status === "waiting_approval").length;
    setBadge("#tbFeedBadge", waiting);
    let waitingTasks = 0;
    (protocols.protocols || []).forEach((p) => (p.tasks || []).forEach((t) => { if ((t.status || "waiting") === "waiting") waitingTasks++; }));
    setBadge("#tbPlanBadge", waitingTasks);
    setBadge("#tbChatBadge", chat.unread || 0);
    state.data.badges = { waiting, waitingTasks, unread: chat.unread || 0 };
  } catch (e) {}
}

/* ============ tabs ============ */
const TABS = {
  overview: { title: "Обзор", sub: "Сводка дня", load: loadOverview, render: renderOverview },
  feed: { title: "Лента", sub: "Черновики и письма", load: loadFeed, render: renderFeed },
  plan: { title: "План", sub: "Календарь и протоколы", load: loadPlan, render: renderPlan },
  chat: { title: "Чат", sub: "Сообщения команды", load: loadChat, render: renderChat },
  more: { title: "Ещё", sub: "Сервисы и настройки", load: loadMore, render: renderMore },
};

function updateTabs() {
  $$("#tabbar .tab").forEach((b) => b.classList.toggle("on", b.dataset.tab === state.tab));
}

function switchTab(tab) {
  if (!TABS[tab]) tab = "overview";
  state.tab = tab;
  history.replaceState(null, "", "#/" + tab);
  renderTab();
}

async function renderTab() {
  const t = TABS[state.tab];
  $("#mTitle").textContent = t.title;
  $("#mSub").textContent = t.sub;
  updateTabs();
  const seq = ++state.seq;
  $("#mView").innerHTML = `<div class="m-loading"><span class="spinner"></span>Загружаем…</div>`;
  try {
    const data = await t.load();
    if (seq !== state.seq) return;
    state.data[state.tab] = data;
    t.render(data);
    hydrateIcons($("#mView"));
  } catch (err) {
    if (seq !== state.seq || err.message === "unauthorized") return;
    $("#mView").innerHTML = `<div class="m-card"><div class="m-empty">Не удалось загрузить: ${esc(err.message)}<br><br><button class="btn sm" data-act="refresh" type="button">Повторить</button></div></div>`;
  }
}

/* ============ overview ============ */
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
  const events = (d.cal && d.cal.events) || [];
  const econ = d.econ || {};
  const unread = (d.chat && d.chat.unread) || 0;
  $("#mView").innerHTML = `
    ${state.user && state.user.initial_password ? `<div class="m-banner"><span>${svgIcon("alert", 16)}</span><span>Вы вошли с начальным паролем</span><button class="btn sm" data-act="open-password" type="button">Сменить</button></div>` : ""}
    <div class="m-hero">
      <img src="/m/assets/asya.jpg" alt="Ася">
      <div>
        <h2>Здравствуйте, ${esc(firstName)}!</h2>
        <p>Ася разобрала <b>${esc(m.emails || 0)}</b> писем, подготовила <b>${esc(m.drafts || 0)}</b> черновиков. <b>${waiting.length}</b> ждут вашего решения.</p>
      </div>
    </div>
    <div class="m-kpi-grid">
      <div class="m-kpi"><div class="k-label">Писем разобрано</div><div class="k-value">${esc(m.emails || 0)}</div><div class="k-sub">точность ${m.accuracy && m.accuracy.accuracy != null ? Math.round(m.accuracy.accuracy * 100) + "%" : "—"}</div></div>
      <div class="m-kpi"><div class="k-label">Черновиков</div><div class="k-value">${esc(m.drafts || 0)}</div><div class="k-sub">решения ${esc(m.decisions || 0)} · поручения ${esc(m.delegated || 0)}</div></div>
      <div class="m-kpi accent"><div class="k-label">Ждут решения</div><div class="k-value">${esc(waiting.length)}</div><div class="k-sub">${esc(m.auto_sends || 0)} автоотправок</div></div>
      <div class="m-kpi"><div class="k-label">Задач из протоколов</div><div class="k-value">${esc(m.protocol_tasks || 0)}</div><div class="k-sub">протоколов ${esc(m.protocols || 0)}</div></div>
    </div>
    <div class="m-card">
      <div class="m-card-head"><h2>Ждут вашего решения</h2><button class="m-link" data-act="goto-tab" data-tab="feed" type="button">Вся лента →</button></div>
      <div class="m-list">
        ${waiting.slice(0, 3).map((x) => `
          <button class="m-row" data-act="open-draft" data-id="${esc(x.draft_id)}" type="button">
            <div class="r-main">
              <div class="r-title">${esc(x.subject)}</div>
              <div class="r-sub">${esc(x.recipient)} · ${esc(x.topic)}</div>
            </div>
            <div class="r-side"><span class="chip ${KIND_CLASS[x.kind] || ""}">${esc(KIND_LABEL[x.kind] || x.kind)}</span></div>
          </button>`).join("") || `<div class="m-empty">Новых решений нет</div>`}
      </div>
    </div>
    <div class="m-card">
      <div class="m-card-head"><h2>Ближайшие встречи</h2><button class="m-link" data-act="goto-tab" data-tab="plan" type="button">План →</button></div>
      <div class="m-list">
        ${events.slice(0, 3).map((ev) => `
          <div class="m-ev ${ev.protected ? "protected" : ""}">
            <div class="e-time">${esc(ev.start)}–${esc(ev.end)}</div>
            <div class="r-main">
              <div class="e-title">${esc(ev.summary)}</div>
              <div class="e-sub">${esc(fmtDay(ev.date))} · ${esc(String(ev.category || "").replace(/_/g, " "))}</div>
            </div>
          </div>`).join("") || `<div class="m-empty">Событий нет</div>`}
      </div>
    </div>
    <div class="m-card">
      <div class="m-card-head"><h2>Экономика</h2><button class="m-link" data-act="open-section" data-section="econ" type="button">Подробнее →</button></div>
      <div class="row between">
        <div><div style="font-family:var(--serif);font-size:24px;font-weight:700">${esc(money(econ.saving))} <span class="small muted" style="font-family:var(--sans);font-weight:600">/ мес</span></div>
        <div class="small muted">черновик ${esc(num(econ.cost_per_draft, Number.isInteger(econ.cost_per_draft) ? 0 : 1))} ₽ · окупаемость ${esc(String(econ.payback_months || 0).replace(".", ","))} мес</div></div>
      </div>
    </div>
    ${unread ? `<button class="m-card row" data-act="goto-tab" data-tab="chat" type="button" style="text-align:left;border:1px solid var(--line)"><span class="icon" data-icon="chat"></span><span style="flex:1;font-weight:600;font-size:13.5px">Непрочитанных сообщений в чате</span><span class="chip terra">${esc(unread)}</span></button>` : ""}`;
  hydrateIcons($("#mView"));
}

/* ============ feed ============ */
async function loadFeed() {
  const [draftsData, summary] = await Promise.all([api("/api/drafts"), api("/api/summary")]);
  return { drafts: draftsData.drafts || [], inbox: summary.inbox || [] };
}

function renderFeed(d) {
  const f = state.feed;
  const kinds = [{ id: "all", label: "Все" }, { id: "decision", label: "Решения" }, { id: "assignment", label: "Поручения" }, { id: "calendar", label: "Календарь" }];
  const drafts = (d.drafts || []).filter((x) => f.kind === "all" || x.kind === f.kind);
  const inbox = d.inbox || [];
  $("#mView").innerHTML = `
    <div class="m-chips">
      <button class="chipbtn ${f.tab === "drafts" ? "on" : ""}" data-act="feed-tab" data-tab="drafts" type="button">Черновики · ${(d.drafts || []).length}</button>
      <button class="chipbtn ${f.tab === "inbox" ? "on" : ""}" data-act="feed-tab" data-tab="inbox" type="button">Письма · ${inbox.length}</button>
    </div>
    ${f.tab === "drafts" ? `
      <div class="m-chips m-filter-row">
        ${kinds.map((k) => `<button class="chipbtn ${f.kind === k.id ? "on" : ""}" data-act="feed-kind" data-kind="${k.id}" type="button">${esc(k.label)}</button>`).join("")}
      </div>
      <div class="m-list">
        ${drafts.map((x) => `
          <button class="m-item" data-act="open-draft" data-id="${esc(x.draft_id)}" type="button">
            <div class="i-top"><span class="chip ${KIND_CLASS[x.kind] || ""}">${esc(KIND_LABEL[x.kind] || x.kind)}</span><span class="small muted">${esc(fmtDateShort(x.created_at))}</span></div>
            <div class="i-title">${esc(x.subject)}</div>
            <div class="i-sub">${esc(x.recipient)} · ${esc(x.topic)}</div>
            <div class="i-meta">
              <span class="chip ${STATUS_CLASS[x.status] || ""}">${esc(x.status === "approved" && !x.sent ? "Утверждён" : STATUS_LABEL[x.status] || x.status)}</span>
              ${x.edited ? `<span class="chip plain">изменён</span>` : ""}
            </div>
          </button>`).join("") || `<div class="m-card"><div class="m-empty">По фильтру черновиков нет</div></div>`}
      </div>` : `
      <div class="m-list">
        ${inbox.map((x) => `
          <button class="m-item" data-act="open-inbox" data-id="${esc(x.email_id)}" type="button">
            <div class="i-top"><span class="chip ${actionChipClass(x.action)}">${esc(actionLabel(x.action))}</span><span class="small muted">${esc(fmtDateShort(x.received))}</span></div>
            <div class="i-title">${esc(x.subject)}</div>
            <div class="i-sub">${esc(x.from_name)} · ${esc(x.topic)}</div>
          </button>`).join("") || `<div class="m-card"><div class="m-empty">Писем нет</div></div>`}
      </div>`}`;
}

/* ============ plan ============ */
async function loadPlan() {
  const [cal, protocols] = await Promise.all([api("/api/calendar"), api("/api/protocols")]);
  return { cal, protocols };
}

function renderPlan(d) {
  const p = state.plan;
  const cal = d.cal || {};
  const list = (d.protocols && d.protocols.protocols) || [];
  if (p.tab === "calendar") {
    const days = cal.days || [];
    if (!p.day || !days.includes(p.day)) p.day = days[0] || null;
    const events = (cal.events || []).filter((ev) => ev.date === p.day);
    const tasks = cal.tasks || [];
    $("#mView").innerHTML = `
      <div class="m-chips">
        <button class="chipbtn on" data-act="plan-tab" data-ptab="calendar" type="button">Календарь</button>
        <button class="chipbtn" data-act="plan-tab" data-ptab="protocols" type="button">Протоколы · ${list.length}</button>
      </div>
      <div class="m-days">
        ${days.map((day) => {
          const dt = parseYmd(day);
          return `<button class="m-day ${day === p.day ? "on" : ""}" data-act="select-day" data-day="${esc(day)}" type="button">
            <div class="d-wd">${esc(dt.toLocaleDateString("ru-RU", { weekday: "short" }).replace(".", ""))}</div>
            <div class="d-num">${dt.getDate()}</div>
            <div class="d-mon">${esc(dt.toLocaleDateString("ru-RU", { month: "short" }).replace(".", ""))}</div>
          </button>`;
        }).join("") || `<div class="m-empty">Календарь пуст</div>`}
      </div>
      ${p.day ? `<div class="m-section-label">${esc(fmtDayLong(p.day))}</div>` : ""}
      <div class="m-list">
        ${events.map((ev) => `
          <div class="m-ev ${ev.protected ? "protected" : ""}">
            <div class="e-time">${esc(ev.start)}–${esc(ev.end)}</div>
            <div class="r-main">
              <div class="e-title">${esc(ev.summary)}</div>
              <div class="e-sub">${esc(String(ev.category || "").replace(/_/g, " "))}${ev.protocol_topic ? " · " + esc(ev.protocol_topic) : ""}</div>
            </div>
            ${ev.protected ? `<span class="chip gold">${svgIcon("lock", 12)}</span>` : ""}
          </div>`).join("") || `<div class="m-card"><div class="m-empty">На этот день встреч нет</div></div>`}
      </div>
      <div class="m-card">
        <div class="m-card-head"><h2>Поручения в календаре</h2><span class="chip ${tasks.length ? "green" : ""}">${tasks.length} из ${esc(cal.total || 0)}</span></div>
        <div class="m-list">
          ${tasks.map((t) => `
            <button class="m-row" data-act="open-protocol" data-id="${esc(t.protocol_id)}" type="button">
              <div class="r-main">
                <div class="r-title">${esc(t.text)}</div>
                <div class="r-sub">${esc(t.owner || "владелец не назначен")}${t.deadline ? " · " + esc(t.deadline) : ""}</div>
              </div>
              <div class="r-side"><span class="chip ${TASK_CLASS[t.status] || ""}">${esc(TASK_LABEL[t.status] || t.status)}</span></div>
            </button>`).join("") || `<div class="m-empty">Поручения появятся после утверждения задач в протоколах</div>`}
        </div>
      </div>`;
  } else {
    $("#mView").innerHTML = `
      <div class="m-chips">
        <button class="chipbtn" data-act="plan-tab" data-ptab="calendar" type="button">Календарь</button>
        <button class="chipbtn on" data-act="plan-tab" data-ptab="protocols" type="button">Протоколы · ${list.length}</button>
      </div>
      <div class="m-list">
        ${list.map((pr) => {
          const tasks = pr.tasks || [];
          const waiting = tasks.filter((t) => (t.status || "waiting") === "waiting").length;
          const inCal = pr.approved_tasks || 0;
          const pct = tasks.length ? Math.round(inCal / tasks.length * 100) : 0;
          return `<button class="m-item" data-act="open-protocol" data-id="${esc(pr.id)}" type="button">
            <div class="i-top"><span class="chip">${esc(pr.id)}</span>${waiting ? `<span class="chip gold">${waiting} ждут</span>` : `<span class="chip green">утверждены</span>`}</div>
            <div class="i-title">${esc(pr.title)}</div>
            <div class="i-sub">${tasks.length} задач · в календаре ${inCal}${pr.resolved_tasks ? " · решено " + pr.resolved_tasks : ""}</div>
            <div class="m-bar ${pct === 100 ? "green" : "gold"}"><i style="width:${pct}%"></i></div>
          </button>`;
        }).join("") || `<div class="m-card"><div class="m-empty">Протоколов нет</div></div>`}
      </div>`;
  }
}

/* ============ chat ============ */
async function loadChat() {
  const data = await api("/api/chat");
  const threads = data.threads || [];
  return { data, threads };
}

function renderChat(d) {
  const threads = d.threads || [];
  $("#mView").innerHTML = `
    <div class="m-card" style="padding:11px 13px">
      <div class="row between"><b style="font-size:13.5px">Диалоги · ${esc(d.data && d.data.period_title || "за сегодня")}</b><span class="chip ${d.data && d.data.unread ? "terra" : ""}">${d.data && d.data.unread ? d.data.unread + " непрочит." : "все прочитаны"}</span></div>
    </div>
    <div class="m-list">
      ${threads.map((t) => `
        <button class="m-item" data-act="open-chat" data-name="${esc(t.employee)}" type="button">
          <div class="i-top"><b style="font-size:14.5px">${esc(t.employee)}</b>${t.unread ? `<span class="chip terra">${t.unread}</span>` : `<span class="small muted">${esc(fmtTime(t.last_at))}</span>`}</div>
          <div class="i-sub">${esc(t.position || t.role || "")}</div>
          <div class="i-sub" style="color:var(--ink-2);margin-top:5px">${esc(t.last_text || "")}</div>
        </button>`).join("") || `<div class="m-card"><div class="m-empty">Диалогов нет</div></div>`}
    </div>`;
}

/* ============ more ============ */
async function loadMore() {
  const health = await api("/api/health");
  return { health };
}

function renderMore(d) {
  const h = d.health || {};
  const items = [
    { sec: "crm", icon: "crm", title: "CRM", sub: "Контакты и переписка" },
    { sec: "channels", icon: "channels", title: "Каналы", sub: "Почта, Telegram, Zoom, Телемост" },
    { sec: "journal", icon: "journal", title: "Журнал", sub: "Прогоны разбора и события" },
    { sec: "econ", icon: "econ", title: "Экономика", sub: "Экономия и стоимость черновика" },
  ];
  $("#mView").innerHTML = `
    ${state.user && state.user.initial_password ? `<button class="m-banner" data-act="open-password" type="button" style="width:100%;text-align:left"><span>${svgIcon("alert", 16)}</span><span>Вы вошли с начальным паролем — смените его</span></button>` : ""}
    <div class="m-card">
      <div class="row">
        <img src="/m/assets/favicon.svg" alt="" style="width:42px;height:42px;border-radius:12px;box-shadow:var(--shadow-sm)">
        <div style="flex:1"><b style="font-family:var(--serif);font-size:17px">AsiStantAI</b><div class="small muted">${h.ok ? "движок на связи · " + (h.demo_mode ? "демо-режим" : "живой режим") : "движок недоступен"}</div></div>
        <span class="chip ${h.ok ? "green" : "gold"}">${h.ok ? "Онлайн" : "Нет связи"}</span>
      </div>
    </div>
    ${state.deferredPrompt ? `<button class="m-menu-item" data-act="install-app" type="button"><span class="mi-ico">${svgIcon("install", 19)}</span><span class="mi-main"><span class="mi-title">Установить приложение</span><br><span class="mi-sub">Добавить Асю на главный экран</span></span><span class="m-chev">${svgIcon("chevron", 18)}</span></button>` : ""}
    <div class="m-menu">
      ${items.map((x) => `<button class="m-menu-item" data-act="open-section" data-section="${x.sec}" type="button"><span class="mi-ico">${svgIcon(x.icon, 19)}</span><span class="mi-main"><span class="mi-title">${esc(x.title)}</span><br><span class="mi-sub">${esc(x.sub)}</span></span><span class="m-chev">${svgIcon("chevron", 18)}</span></button>`).join("")}
      <button class="m-menu-item" data-act="open-password" type="button"><span class="mi-ico">${svgIcon("key", 19)}</span><span class="mi-main"><span class="mi-title">Сменить пароль</span><br><span class="mi-sub">Защита кабинета</span></span><span class="m-chev">${svgIcon("chevron", 18)}</span></button>
      <button class="m-menu-item" data-act="logout" type="button"><span class="mi-ico" style="background:#F8E1DB;color:var(--terra)">${svgIcon("logout", 19)}</span><span class="mi-main"><span class="mi-title" style="color:var(--terra)">Выйти</span><br><span class="mi-sub">Завершить сессию</span></span></button>
    </div>
    <div class="m-empty" style="padding:8px 0 0">AsiStantAI · мобильная PWA · v1.0</div>`;
}

/* ============ sheet ============ */
function hideSheetDom() {
  const el = $("#sheet");
  el.classList.add("hidden");
  el.innerHTML = "";
}

function openSheet(sheet) {
  closeConfirm();
  state.sheet = sheet;
  history.pushState({ sheet: 1 }, "", location.hash || ("#/" + state.tab));
  $("#sheet").classList.remove("hidden");
  renderSheet();
}

function closeSheet() {
  if (!state.sheet) return;
  history.back();
}

function sheetShell(title, bodyHtml, footerHtml = "") {
  return `
    <div class="sheet-head">
      <button class="m-icon-btn" data-act="sheet-close" type="button" aria-label="Назад">${svgIcon("back", 20)}</button>
      <div class="s-title">${esc(title)}</div>
    </div>
    <div class="sheet-scroll" id="sheetScroll"><div class="sheet-body">${bodyHtml}</div></div>
    ${footerHtml}`;
}

function renderSheet() {
  const sh = state.sheet;
  const root = $("#sheet");
  if (!sh) { hideSheetDom(); return; }
  if (sh.type === "draft") {
    const d = sh.draft;
    if (!d) { hideSheetDom(); return; }
    const waiting = d.status === "waiting_approval";
    const sources = d.sources || [];
    const statusText = d.status === "approved" ? (d.sent ? "Утверждён · отправлен" : "Утверждён") : (STATUS_LABEL[d.status] || d.status);
    let body = "";
    if (sh.editing && waiting) {
      body = `
        <h2 class="detail-title">${esc(d.subject)}</h2>
        <div class="field"><span>Текст черновика</span><textarea class="input" id="mDraftEditor" rows="12">${esc(sh.editBody || d.body || "")}</textarea></div>
        <div class="field"><span>Комментарий к правке (необязательно)</span><input class="input" id="mDraftComment" type="text" value="${esc(sh.editComment || "")}"></div>`;
    } else {
      body = `
        <h2 class="detail-title">${esc(d.subject)}</h2>
        <div class="m-meta-chips">
          <span class="chip ${KIND_CLASS[d.kind] || ""}">${esc(KIND_LABEL[d.kind] || d.kind)}</span>
          <span class="chip ${STATUS_CLASS[d.status] || ""}">${esc(statusText)}</span>
          <span class="chip">${esc(d.topic)}</span>
          ${d.edited ? `<span class="chip plain">отредактирован</span>` : ""}
        </div>
        <div class="m-meta-grid">
          <div><div class="mg-k">Получатель</div><div class="mg-v">${esc(d.recipient)}</div></div>
          <div><div class="mg-k">Адрес</div><div class="mg-v">${esc(d.to_email || "—")}</div></div>
          <div><div class="mg-k">Создан</div><div class="mg-v">${esc(fmtDateTime(d.created_at))}</div></div>
          <div><div class="mg-k">Статус</div><div class="mg-v">${esc(statusText)}</div></div>
        </div>
        <div class="m-body">${esc(d.body)}</div>
        ${sources.length ? `<div class="m-section-label">Источники</div><div class="m-sources">${sources.map((s) => `
          <div class="m-source">
            <div class="s-title">${esc(s.title || s.kind || "Источник")}</div>
            ${s.quote ? `<div class="s-quote">«${esc(s.quote)}»</div>` : ""}
            ${s.ref ? `<div class="s-ref">${esc(s.ref)}</div>` : ""}
          </div>`).join("")}</div>` : ""}
        ${!waiting ? `<div class="m-card"><div class="small muted">${d.status === "approved" ? (d.sent ? "Отправка выполнена." : "Отправка не выполнялась (демо-режим или решение без адресата).") : "Черновик отклонён и не будет отправлен."}</div></div>` : ""}`;
    }
    let footer = "";
    if (waiting) {
      footer = sh.editing
        ? `<div class="sheet-actions"><button class="btn ghost" data-act="cancel-edit" type="button">Отмена</button><button class="btn primary" data-act="save-draft" type="button">Сохранить</button></div>`
        : `<div class="sheet-actions"><button class="btn primary" data-act="approve-draft" type="button">Утвердить</button><button class="btn" data-act="edit-draft" type="button">Изменить</button><button class="btn danger" data-act="reject-draft" type="button">Отклонить</button></div>`;
    }
    root.innerHTML = sheetShell("Черновик", body, footer);
  } else if (sh.type === "inbox") {
    const x = sh.item || {};
    const body = `
      <h2 class="detail-title">${esc(x.subject)}</h2>
      <div class="m-meta-chips">
        <span class="chip ${actionChipClass(x.action)}">${esc(actionLabel(x.action))}</span>
        <span class="chip">${esc(x.topic)}</span>
      </div>
      <div class="m-meta-grid">
        <div><div class="mg-k">От кого</div><div class="mg-v">${esc(x.from_name)}</div></div>
        <div><div class="mg-k">Получено</div><div class="mg-v">${esc(fmtDateTime(x.received))}</div></div>
        <div><div class="mg-k">Уверенность</div><div class="mg-v">${x.confidence != null ? Math.round(x.confidence * 100) + "%" : "—"}</div></div>
        <div><div class="mg-k">Тема</div><div class="mg-v">${esc(x.topic)}</div></div>
      </div>
      ${(x.reasons || []).length ? `<div class="m-section-label">Почему так</div><div class="m-card"><ul style="margin:0;padding-left:18px;font-size:13.5px;color:var(--ink-2);display:grid;gap:5px">${x.reasons.map((r) => `<li>${esc(r)}</li>`).join("")}</ul></div>` : ""}
      ${(x.risks || []).length ? `<div class="m-section-label">Риски</div><div class="m-meta-chips">${x.risks.map((r) => `<span class="chip red">${esc(String(r).replace(/_/g, " "))}</span>`).join("")}</div>` : ""}
      ${(x.sources || []).length ? `<div class="m-section-label">Источники</div><div class="m-sources">${x.sources.map((s) => `
        <div class="m-source">
          <div class="s-title">${esc(s.title || s.kind || "Источник")}</div>
          ${s.quote ? `<div class="s-quote">«${esc(s.quote)}»</div>` : ""}
          ${s.ref ? `<div class="s-ref">${esc(s.ref)}</div>` : ""}
        </div>`).join("")}</div>` : ""}`;
    root.innerHTML = sheetShell("Письмо", body, `<div class="sheet-actions"><button class="btn primary" data-act="inbox-to-draft" data-email="${esc(x.email_id)}" type="button">Открыть черновик</button></div>`);
  } else if (sh.type === "protocol") {
    const p = sh.protocol;
    if (!p) { hideSheetDom(); return; }
    const tasks = p.tasks || [];
    const waiting = tasks.filter((t) => (t.status || "waiting") === "waiting").length;
    const done = tasks.filter((t) => t.status === "done").length;
    const inWork = tasks.filter((t) => t.status === "in_progress").length;
    const inCal = tasks.filter((t) => ["approved", "in_progress", "done", "open"].includes(t.status)).length;
    const body = `
      <h2 class="detail-title">${esc(p.title)}</h2>
      <div class="m-meta-chips">
        <span class="chip">Встреча ${esc(p.id)}</span>
        <span class="chip blue">В календаре: ${inCal}</span>
        <span class="chip terra">В работе: ${inWork}</span>
        <span class="chip green">Решено: ${done}</span>
        ${waiting ? `<span class="chip gold">Ждут: ${waiting}</span>` : ""}
      </div>
      ${waiting ? `<button class="btn primary block" data-act="approve-protocol" data-id="${esc(p.id)}" type="button">${svgIcon("check", 16)}Утвердить все поручения (${waiting})</button>` : ""}
      ${(p.decisions || []).length ? `<details class="m-card"><summary style="font-weight:600;font-size:13.5px;cursor:pointer">Решения встречи · ${p.decisions.length}</summary><ul style="margin:9px 0 0;padding-left:17px;font-size:12.5px;color:var(--ink-2);display:grid;gap:6px">${p.decisions.slice(0, 10).map((x) => `<li>${esc(x)}</li>`).join("")}</ul></details>` : ""}
      <div class="m-section-label">Поручения · ${tasks.length}</div>
      ${tasks.map((t, i) => mTask(p.id, t, i)).join("") || `<div class="m-card"><div class="m-empty">Задач нет</div></div>`}`;
    root.innerHTML = sheetShell("Протокол", body);
  } else if (sh.type === "chat") {
    if (sh.loading) {
      root.innerHTML = sheetShell(sh.name || "Чат", `<div class="m-loading"><span class="spinner"></span>Загружаем диалог…</div>`);
      return;
    }
    const thread = sh.thread || {};
    const messages = thread.messages || [];
    const draft = thread.draft || {};
    const body = `
      <div class="row between" style="margin-bottom:2px">
        <div><b style="font-family:var(--serif);font-size:17px">${esc(thread.employee || sh.name)}</b><div class="small muted">${esc(thread.period_title || "за сегодня")} · сообщений: ${messages.length}</div></div>
        <span class="chip">${esc(thread.role || "сотрудник")}</span>
      </div>
      <div class="m-msg-list">
        ${messages.map((m) => `<div class="msg ${m.direction === "out" ? "out" : "in"}">${esc(m.text)}<span class="m-at">${esc(fmtDateTime(m.at))}</span></div>`).join("") || `<div class="m-empty">Сообщений нет</div>`}
      </div>
      ${draft && draft.reply ? `<div class="draft-hint" style="margin:4px 0 0"><b>Черновик ответа Аси</b><div class="dh-text">${esc(draft.reply)}</div><button class="btn sm" data-act="use-draft" data-text="${esc(draft.reply)}" type="button">Вставить в ответ</button></div>` : ""}`;
    const footer = `<div class="m-reply"><textarea class="input" id="mReplyText" rows="1" placeholder="Написать ответ…"></textarea><button class="btn primary" data-act="send-reply" type="button">${svgIcon("send", 16)}</button></div>`;
    root.innerHTML = sheetShell(sh.name || "Чат", body, footer);
  } else if (sh.type === "section") {
    if (!sh.data && !sh.ready) {
      root.innerHTML = sheetShell(sh.title || "", `<div class="m-loading"><span class="spinner"></span>Загружаем…</div>`);
      return;
    }
    if (sh.name === "crm") root.innerHTML = sheetShell("CRM", renderCrmSheet(sh.data));
    else if (sh.name === "channels") root.innerHTML = sheetShell("Каналы", renderChannelsSheet(sh.data));
    else if (sh.name === "journal") root.innerHTML = sheetShell("Журнал", renderJournalSheet(sh.data));
    else if (sh.name === "econ") root.innerHTML = sheetShell("Экономика", renderEconSheet(sh.data));
  } else if (sh.type === "password") {
    const body = `
      <div id="mPwError" class="login-error hidden" role="alert"></div>
      <label class="field"><span>Текущий пароль</span><input class="input" id="mPwCurrent" type="password" autocomplete="current-password"></label>
      <label class="field"><span>Новый пароль</span><input class="input" id="mPwNew" type="password" autocomplete="new-password"></label>
      <label class="field"><span>Повторите новый пароль</span><input class="input" id="mPwRepeat" type="password" autocomplete="new-password"></label>
      <div class="small muted">Минимум 8 символов. После смены начальный пароль перестанет действовать.</div>`;
    root.innerHTML = sheetShell("Смена пароля", body, `<div class="sheet-actions"><button class="btn ghost" data-act="sheet-close" type="button">Отмена</button><button class="btn primary" data-act="save-password" type="button">Сохранить</button></div>`);
  }
  hydrateIcons(root);
  if (sh.type === "chat") {
    const sc = $("#sheetScroll");
    if (sc) sc.scrollTop = sc.scrollHeight;
  }
}

function mTask(pid, t, idx) {
  const st = t.status || "waiting";
  const base = `data-pid="${esc(pid)}" data-idx="${idx}"`;
  const acts = [];
  if (st === "waiting") acts.push(`<button class="btn sm primary" data-act="task-approve" ${base} type="button">В календарь</button>`);
  if (st === "approved" || st === "open") acts.push(`<button class="btn sm" data-act="task-state" ${base} data-status="in_progress" type="button">В работу</button>`);
  if (st === "approved" || st === "in_progress") acts.push(`<button class="btn sm" data-act="task-state" ${base} data-status="done" type="button">Решён</button>`);
  if (st === "done") acts.push(`<button class="btn sm ghost" data-act="task-state" ${base} data-status="in_progress" type="button">Вернуть в работу</button>`);
  return `
    <div class="m-task">
      <div class="t-text">${esc(t.text)}</div>
      <div class="t-meta">
        <span class="chip ${TASK_CLASS[st] || ""}">${esc(TASK_LABEL[st] || st)}</span>
        ${t.owner ? `<span>${svgIcon("user", 12)} ${esc(t.owner)}</span>` : ""}
        ${t.deadline ? `<span>${svgIcon("clock", 12)} ${esc(t.deadline)}</span>` : ""}
      </div>
      ${t.note ? `<div class="t-note">${esc(t.note)}</div>` : ""}
      ${acts.length ? `<div class="t-actions">${acts.join("")}</div>` : ""}
    </div>`;
}

/* ---- section renderers ---- */
function renderCrmSheet(d) {
  const contacts = d.contacts || [];
  return `
    <div class="m-stats">
      <div class="m-kpi"><div class="k-label">Контактов</div><div class="k-value">${esc(d.total || contacts.length)}</div></div>
      <div class="m-kpi"><div class="k-label">Внешних / внутренних</div><div class="k-value" style="font-size:20px">${esc(d.external || 0)} / ${esc(d.internal || 0)}</div></div>
      <div class="m-kpi"><div class="k-label">Писем</div><div class="k-value">${esc(d.letters || 0)}</div></div>
      <div class="m-kpi"><div class="k-label">Тем</div><div class="k-value">${esc(new Set(contacts.flatMap((c) => c.topics || [])).size)}</div></div>
    </div>
    <div class="m-list">
      ${contacts.map((c) => `
        <div class="m-card crm-row">
          <div class="row between"><span class="c-name">${esc(c.name)}</span><span class="chip ${c.external ? "terra" : "blue"}">${c.external ? "внешний" : "внутренний"}</span></div>
          <div class="c-email">${esc(c.email)}</div>
          <div class="c-line"><b>${esc(c.last_subject || "—")}</b> · ${esc(fmtDateShort(c.last_received))}</div>
          <div class="c-line muted">${esc(actionLabel(c.last_action))} · писем: ${esc(c.letters || 0)}</div>
          <div class="m-meta-chips">${(c.topics || []).map((t) => `<span class="chip plain">${esc(String(t).replace(/_/g, " "))}</span>`).join("")}</div>
        </div>`).join("") || `<div class="m-card"><div class="m-empty">Контактов нет</div></div>`}
    </div>`;
}

function renderChannelsSheet(d) {
  const c = d.ch || {};
  const mb = d.mb || {};
  const accounts = Object.keys(c.accounts || {});
  const cards = [
    { icon: "inbox", name: "Почта (IMAP/SMTP)", ready: !!c.mail_configured, desc: accounts.length ? "Активных ящиков: " + accounts.length : "Ящики для разбора входящих и отправки после утверждения." },
    { icon: "chat", name: "Telegram-бот", ready: !!(c.telegram && c.telegram.configured), desc: (c.telegram && c.telegram.chat_id ? "chat_id задан" : "chat_id не задан") + " · уведомления и команды." },
    { icon: "user", name: "Личный Telegram", ready: !!c.telegram_user_ready, desc: c.telegram_user && c.telegram_user.configured ? (c.telegram_user.authorized ? "Аккаунт авторизован" : "Требуется вход") : "Непрочитанные и черновики ответов." },
    { icon: "plug", name: "Zoom", ready: !!c.zoom_ready, desc: c.zoom && c.zoom.configured ? (c.zoom.logged_in ? "Подключён, вход выполнен" : "Приложение подключено") : "OAuth-приложение и ссылки встреч." },
    { icon: "channels", name: "Телемост", ready: !!c.telemost_ready, desc: c.telemost && c.telemost.configured ? "Ссылка на встречу задана" : "Ссылки на встречи в Телемосте." },
    { icon: "crm", name: "Битрикс24", ready: !!c.bitrix24_ready, desc: c.bitrix24 && c.bitrix24.configured ? "Портал подключён" : "CRM-портал: контакты и сделки." },
  ];
  const mbs = mb.mailboxes || [];
  return `
    <div class="m-list">
      ${cards.map((x) => `
        <div class="m-card m-chan">
          <span class="c-ico">${svgIcon(x.icon, 18)}</span>
          <div class="c-main">
            <div class="row between"><span class="c-name">${esc(x.name)}</span><span class="chip ${x.ready ? "green" : "plain"}">${x.ready ? "Подключён" : "Не настроен"}</span></div>
            <div class="c-desc">${esc(x.desc)}</div>
          </div>
        </div>`).join("")}
    </div>
    <div class="m-section-label">Почтовые ящики · ${mbs.length}</div>
    <div class="m-list">
      ${mbs.map((m) => `<div class="m-card"><div class="row between"><b style="font-size:13.5px">${esc(m.label || m.address)}</b><span class="chip ${m.configured ? "green" : "gold"}">${m.configured ? "настроен" : "не настроен"}</span></div><div class="small muted">${esc(m.address || "")} · ${esc(m.provider_title || m.provider || "")}</div></div>`).join("") || `<div class="m-card"><div class="m-empty">Ящики не подключены.<br><span class="small">Реестр ящиков с IMAP/SMTP настраивается в веб-версии и движке.</span></div></div>`}
    </div>`;
}

function renderJournalSheet(d) {
  const runs = d.runs || [];
  const events = (d.events || []).slice().reverse();
  return `
    <div class="m-section-label">Прогоны разбора · ${runs.length}</div>
    <div class="m-list">
      ${runs.map((r) => `<div class="m-card"><div class="row between"><b style="font-size:13.5px">Прогон #${esc(r.id)}</b><span class="chip plain">${esc(r.profile_id || "—")}</span></div><div class="small muted">${esc(fmtDateTime(r.started_at))} → ${esc(fmtDateTime(r.finished_at))}</div></div>`).join("") || `<div class="m-card"><div class="m-empty">Прогонов нет</div></div>`}
    </div>
    <div class="m-section-label">События · ${events.length}</div>
    <div class="m-timeline">
      ${events.slice(0, 40).map((ev) => {
        const payload = ev.payload && typeof ev.payload === "object" ? Object.keys(ev.payload).filter((k) => !(ev.payload[k] && typeof ev.payload[k] === "object")).map((k) => `${k}: ${ev.payload[k]}`).join(" · ") : "";
        return `<div class="m-tl"><div class="tl-at">${esc(fmtDateTime(ev.at))} · ${esc(String(ev.kind || "").replace(/_/g, " "))}</div>${esc(payload)}</div>`;
      }).join("") || `<div class="m-card"><div class="m-empty">Событий нет</div></div>`}
    </div>`;
}

function renderEconSheet(e) {
  const dec = (n) => (Number.isInteger(Number(n)) ? 0 : 1);
  const share = Math.round((e.autonomous_share || 0) * 100);
  const savingShare = Math.round((e.saving_share || 0) * 100);
  return `
    <div class="m-hero" style="display:block">
      <h2 style="margin-bottom:4px">Экономия ${esc(money(e.saving))} в месяц</h2>
      <p>Поток ${esc(e.requests_per_month || 0)} писем/мес → ${esc(e.drafts_per_month || 0)} черновиков у Аси (${share}% автономно). Нагрузка руководителя −${savingShare}%.</p>
    </div>
    <div class="m-kpi-grid">
      <div class="m-kpi"><div class="k-label">Ручной разбор</div><div class="k-value">${esc(money(e.manual_cost))}</div></div>
      <div class="m-kpi"><div class="k-label">С Асей</div><div class="k-value">${esc(money(e.agent_cost))}</div></div>
      <div class="m-kpi accent"><div class="k-label">Экономия</div><div class="k-value">${esc(money(e.saving))}</div></div>
      <div class="m-kpi"><div class="k-label">Черновик под ключ</div><div class="k-value">${esc(num(e.cost_per_draft, dec(e.cost_per_draft)))} ₽</div></div>
    </div>
    <div class="m-bar"><i style="width:100%"></i></div>
    <div class="m-card">
      <div class="m-kv"><span>Писем в месяц</span><b>${esc(e.requests_per_month || 0)}</b></div>
      <div class="m-kv"><span>Черновиков у Аси</span><b>${esc(e.drafts_per_month || 0)}</b></div>
      <div class="m-kv"><span>Ручные часы</span><b>${esc(num(e.manual_hours, 1))} ч</b></div>
      <div class="m-kv"><span>Часы проверки</span><b>${esc(num(e.check_hours, 1))} ч</b></div>
      <div class="m-kv"><span>Проверка с Асей</span><b>${esc(money(e.review_cost))}</b></div>
      <div class="m-kv"><span>Токены LLM</span><b>${esc(money(e.token_cost))}</b></div>
      <div class="m-kv"><span>Инфраструктура</span><b>${esc(money(e.infra_cost))}</b></div>
      <div class="m-kv"><span>Итого с Асей</span><b>${esc(money(e.agent_cost))}</b></div>
      <div class="m-kv"><span>Внедрение (разово)</span><b>${esc(money(e.implementation_cost))}</b></div>
      <div class="m-kv"><span>Окупаемость</span><b>${esc(String(e.payback_months || 0).replace(".", ","))} мес</b></div>
    </div>`;
}

/* ============ open helpers ============ */
function findLocalDraft(id) {
  const sources = [
    state.data.feed && state.data.feed.drafts,
    state.data.overview && state.data.overview.summary && state.data.overview.summary.drafts,
  ];
  for (const list of sources) {
    if (list) { const hit = list.find((x) => x.draft_id === id); if (hit) return hit; }
  }
  return null;
}

async function openDraft(id) {
  let draft = findLocalDraft(id);
  if (!draft) {
    try { draft = await api("/api/drafts/" + encodeURIComponent(id)); } catch (ex) { toast(humanError(ex.message), true); return; }
  }
  if (state.sheet) history.back();
  setTimeout(() => openSheet({ type: "draft", id, draft, editing: false }), 0);
}

async function refreshDraftSheet() {
  const sh = state.sheet;
  if (!sh || sh.type !== "draft") return;
  try {
    sh.draft = await api("/api/drafts/" + encodeURIComponent(sh.id));
  } catch (ex) {}
  sh.editing = false;
  renderSheet();
  refreshBadges();
  if (state.tab === "feed" || state.tab === "overview") renderTab();
}

async function openProtocol(id) {
  let proto = null;
  const plan = state.data.plan;
  if (plan && plan.protocols) proto = (plan.protocols.protocols || []).find((p) => p.id === id) || null;
  if (!proto) {
    try {
      const fresh = await api("/api/protocols");
      proto = (fresh.protocols || []).find((p) => p.id === id) || null;
    } catch (ex) { toast(humanError(ex.message), true); return; }
  }
  if (!proto) { toast("Протокол не найден", true); return; }
  if (state.sheet) history.back();
  setTimeout(() => openSheet({ type: "protocol", id, protocol: proto }), 0);
}

async function refreshProtocolSheet() {
  const sh = state.sheet;
  if (!sh || sh.type !== "protocol") return;
  try {
    const fresh = await api("/api/protocols");
    const updated = (fresh.protocols || []).find((p) => p.id === sh.id);
    if (updated) sh.protocol = updated;
  } catch (ex) {}
  renderSheet();
  refreshBadges();
  if (state.tab === "plan") renderTab();
}

async function openChat(name) {
  if (state.sheet) history.back();
  setTimeout(() => openSheet({ type: "chat", name, loading: true }), 0);
  try {
    await api("/api/chat/read?employee=" + encodeURIComponent(name), { method: "POST" });
  } catch (ex) {}
  try {
    const thread = await api("/api/chat/messages?employee=" + encodeURIComponent(name));
    if (!state.sheet || state.sheet.type !== "chat") return;
    state.sheet.thread = thread;
    state.sheet.loading = false;
    renderSheet();
    refreshBadges();
    if (state.tab === "chat") renderTab();
  } catch (ex) {
    if (state.sheet && state.sheet.type === "chat") {
      state.sheet.loading = false;
      state.sheet.thread = { employee: name, messages: [], error: ex.message };
      renderSheet();
    }
  }
}

async function refreshChatSheet() {
  const sh = state.sheet;
  if (!sh || sh.type !== "chat") return;
  try {
    sh.thread = await api("/api/chat/messages?employee=" + encodeURIComponent(sh.name));
  } catch (ex) {}
  renderSheet();
  refreshBadges();
  if (state.tab === "chat") renderTab();
}

const SECTIONS = {
  crm: { title: "CRM", load: () => api("/api/crm") },
  channels: { title: "Каналы", load: async () => {
    const [ch, mb] = await Promise.all([api("/api/channels"), api("/api/mailboxes")]);
    return { ch, mb };
  } },
  journal: { title: "Журнал", load: () => api("/api/journal?limit=60") },
  econ: { title: "Экономика", load: () => api("/api/economics") },
};

async function openSection(name) {
  const sec = SECTIONS[name];
  if (!sec) return;
  if (state.sheet) history.back();
  setTimeout(() => openSheet({ type: "section", name, title: sec.title, data: null }), 0);
  try {
    const data = await sec.load();
    if (!state.sheet || state.sheet.type !== "section" || state.sheet.name !== name) return;
    state.sheet.data = data;
    renderSheet();
  } catch (ex) {
    if (state.sheet && state.sheet.type === "section" && state.sheet.name === name) {
      state.sheet.data = { contacts: [], runs: [], events: [], mailboxes: [], channels: {}, total: 0 };
      renderSheet();
    }
    toast(humanError(ex.message), true);
  }
}

/* ============ actions ============ */
async function handleAction(act, el) {
  switch (act) {
    case "refresh":
      await renderTab();
      refreshBadges();
      break;
    case "goto-tab":
      switchTab(el.dataset.tab);
      break;
    case "feed-tab":
      state.feed.tab = el.dataset.tab;
      renderTab();
      break;
    case "feed-kind":
      state.feed.kind = el.dataset.kind;
      renderTab();
      break;
    case "plan-tab":
      state.plan.tab = el.dataset.ptab;
      renderTab();
      break;
    case "select-day":
      state.plan.day = el.dataset.day;
      renderTab();
      break;
    case "open-draft":
      openDraft(el.dataset.id);
      break;
    case "open-inbox": {
      const feed = state.data.feed;
      const item = feed && (feed.inbox || []).find((x) => x.email_id === el.dataset.id);
      if (item) openSheet({ type: "inbox", item });
      break;
    }
    case "inbox-to-draft": {
      const emailId = el.dataset.email;
      let drafts = (state.data.feed && state.data.feed.drafts) || (state.data.overview && state.data.overview.summary && state.data.overview.summary.drafts) || [];
      let hit = drafts.find((d) => d.email_id === emailId);
      if (!hit) {
        try {
          const res = await api("/api/drafts");
          hit = (res.drafts || []).find((d) => d.email_id === emailId);
        } catch (ex) {}
      }
      if (!hit) { toast("Черновик по этому письму не создавался"); return; }
      history.back();
      setTimeout(() => openSheet({ type: "draft", id: hit.draft_id, draft: hit, editing: false }), 60);
      break;
    }
    case "open-protocol":
      openProtocol(el.dataset.id);
      break;
    case "open-chat":
      openChat(el.dataset.name);
      break;
    case "open-section":
      openSection(el.dataset.section);
      break;
    case "sheet-close":
      closeSheet();
      break;
    case "edit-draft": {
      const sh = state.sheet;
      if (!sh || sh.type !== "draft") return;
      sh.editing = true;
      sh.editBody = sh.draft.body || "";
      sh.editComment = "";
      renderSheet();
      break;
    }
    case "cancel-edit":
      if (state.sheet) { state.sheet.editing = false; renderSheet(); }
      break;
    case "save-draft": {
      const sh = state.sheet;
      if (!sh || sh.type !== "draft") return;
      const body = ($("#mDraftEditor") && $("#mDraftEditor").value || "").trim();
      const comment = ($("#mDraftComment") && $("#mDraftComment").value || "").trim();
      if (!body) { toast("Текст черновика не может быть пустым", true); return; }
      try {
        await api("/api/drafts/" + encodeURIComponent(sh.id) + "/edit", { method: "POST", body: { body, comment } });
        toast("Изменения сохранены");
        await refreshDraftSheet();
      } catch (ex) { toast(humanError(ex.message), true); }
      break;
    }
    case "approve-draft": {
      const sh = state.sheet;
      if (!sh || sh.type !== "draft") return;
      const d = sh.draft;
      mobileConfirm("Утвердить черновик?", `«${d.subject}» — ${d.recipient}. ${d.kind === "decision" ? "Решение будет отмечено утверждённым." : "В живом режиме письмо уйдёт через подключённый ящик; в демо-режиме отправка имитируется."}`, async () => {
        try {
          const res = await api("/api/drafts/" + encodeURIComponent(sh.id) + "/approve", { method: "POST" });
          toast(res && res.mock ? "Черновик утверждён (демо-отправка)" : "Черновик утверждён");
          await refreshDraftSheet();
        } catch (ex) { toast(humanError(ex.message), true); }
      }, "Утвердить");
      break;
    }
    case "reject-draft": {
      const sh = state.sheet;
      if (!sh || sh.type !== "draft") return;
      mobileConfirm("Отклонить черновик?", "Письмо не будет отправлено. Черновик останется в ленте со статусом «Отклонён».", async () => {
        try {
          await api("/api/drafts/" + encodeURIComponent(sh.id) + "/reject", { method: "POST", body: { comment: "" } });
          toast("Черновик отклонён");
          await refreshDraftSheet();
        } catch (ex) { toast(humanError(ex.message), true); }
      }, "Отклонить");
      break;
    }
    case "approve-protocol": {
      const sh = state.sheet;
      if (!sh || sh.type !== "protocol") return;
      mobileConfirm("Утвердить все поручения?", "Все ожидающие задачи протокола попадут в календарь. Уже утверждённые задачи не изменятся.", async () => {
        try {
          const res = await api("/api/protocols/" + encodeURIComponent(sh.id) + "/approve", { method: "POST" });
          toast(`В календарь добавлено задач: ${res && res.approved != null ? res.approved : 0}`);
          await refreshProtocolSheet();
        } catch (ex) { toast(humanError(ex.message), true); }
      }, "Утвердить все");
      break;
    }
    case "task-approve": {
      try {
        await api(`/api/protocols/${encodeURIComponent(el.dataset.pid)}/tasks/${el.dataset.idx}/approve`, { method: "POST" });
        toast("Поручение добавлено в календарь");
        await refreshProtocolSheet();
      } catch (ex) { toast(humanError(ex.message), true); }
      break;
    }
    case "task-state": {
      try {
        await api(`/api/protocols/${encodeURIComponent(el.dataset.pid)}/tasks/${el.dataset.idx}/state`, { method: "POST", body: { status: el.dataset.status, note: "" } });
        toast("Статус задачи обновлён");
        await refreshProtocolSheet();
      } catch (ex) { toast(humanError(ex.message), true); }
      break;
    }
    case "use-draft": {
      const ta = $("#mReplyText");
      if (ta) { ta.value = el.dataset.text || ""; ta.focus(); }
      break;
    }
    case "send-reply": {
      const sh = state.sheet;
      if (!sh || sh.type !== "chat") return;
      const ta = $("#mReplyText");
      const text = (ta && ta.value || "").trim();
      if (!text) { toast("Введите текст ответа", true); return; }
      try {
        await api("/api/chat/reply", { method: "POST", body: { employee: sh.name, text } });
        toast("Ответ отправлен");
        await refreshChatSheet();
      } catch (ex) { toast(humanError(ex.message), true); }
      break;
    }
    case "open-password":
      if (state.sheet) { history.back(); setTimeout(() => openSheet({ type: "password" }), 60); }
      else openSheet({ type: "password" });
      break;
    case "save-password": {
      const cur = $("#mPwCurrent").value;
      const nw = $("#mPwNew").value;
      const rep = $("#mPwRepeat").value;
      const err = $("#mPwError");
      err.classList.add("hidden");
      const fail = (msg) => { err.textContent = msg; err.classList.remove("hidden"); $("#sheetScroll").scrollTop = 0; };
      if (!cur || !nw) return fail("Заполните все поля");
      if (nw.length < 8) return fail("Новый пароль — минимум 8 символов");
      if (nw !== rep) return fail("Пароли не совпадают");
      try {
        await api("/api/auth/password", { method: "POST", body: { current_password: cur, new_password: nw } });
        state.user = await api("/api/auth/me");
        toast("Пароль изменён");
        closeSheet();
        renderTab();
      } catch (ex) { fail(humanError(ex.message)); }
      break;
    }
    case "logout":
      mobileConfirm("Выйти из кабинета?", "Сессия будет завершена на этом устройстве.", () => logout(), "Выйти");
      break;
    case "install-app": {
      const dp = state.deferredPrompt;
      if (!dp) return;
      state.deferredPrompt = null;
      dp.prompt();
      try { await dp.userChoice; } catch (ex) {}
      renderTab();
      break;
    }
    case "confirm-cancel":
      closeConfirm();
      break;
    case "confirm-yes": {
      const cb = state.confirmCb;
      closeConfirm();
      if (cb) await cb();
      break;
    }
    default:
      break;
  }
}

/* ============ wiring ============ */
function bind() {
  hydrateIcons(document);
  $("#loginForm").addEventListener("submit", submitLogin);
  $("#tabbar").addEventListener("click", (e) => {
    const btn = e.target.closest(".tab");
    if (btn) switchTab(btn.dataset.tab);
  });
  $("#mRefresh").addEventListener("click", async () => {
    await renderTab();
    refreshBadges();
  });
  $("#mView").addEventListener("click", (e) => {
    const el = e.target.closest("[data-act]");
    if (el) handleAction(el.dataset.act, el);
  });
  $("#sheet").addEventListener("click", (e) => {
    const el = e.target.closest("[data-act]");
    if (el) handleAction(el.dataset.act, el);
  });
  $("#confirmRoot").addEventListener("click", (e) => {
    const el = e.target.closest("[data-act]");
    if (el) handleAction(el.dataset.act, el);
    else if (e.target && e.target.classList && e.target.classList.contains("m-modal")) closeConfirm();
  });
  window.addEventListener("popstate", () => {
    if (state.sheet) {
      state.sheet = null;
      hideSheetDom();
    }
  });
  window.addEventListener("offline", () => $("#offlineBar").classList.remove("hidden"));
  window.addEventListener("online", () => { $("#offlineBar").classList.add("hidden"); renderTab(); });
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    state.deferredPrompt = e;
    if (state.tab === "more" && state.user) renderTab();
  });
  window.addEventListener("appinstalled", () => {
    state.deferredPrompt = null;
    toast("Приложение установлено");
  });
}

async function boot() {
  bind();
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("/m/sw.js", { scope: "/m/" }).catch(() => {});
  }
  try {
    state.user = await api("/api/auth/me");
    startApp();
  } catch (e) {
    showLogin();
  }
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
else boot();
})();
