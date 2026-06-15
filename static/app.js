"use strict";
(function () {
  const $ = (s, el = document) => el.querySelector(s);

  let items = [];
  let summaryData = null;
  let editingId = null;
  let authRequired = false;
  let busy = false; // защита от двойного сабмита/клика, пока летит запрос

  // Блокирует параллельные действия и дизейблит нажатую кнопку на время запроса.
  async function guarded(btn, fn) {
    if (busy) return;
    busy = true;
    if (btn) btn.disabled = true;
    try {
      await fn();
    } finally {
      busy = false;
      if (btn) btn.disabled = false;
    }
  }

  // ---------- API ----------
  async function api(path, opts = {}) {
    const res = await fetch("/api" + path, {
      credentials: "same-origin",
      headers: opts.body ? { "Content-Type": "application/json" } : undefined,
      ...opts,
    });
    if (res.status === 401) {
      showLogin();
      throw new Error("unauthorized");
    }
    if (!res.ok) {
      let detail = "HTTP " + res.status;
      try {
        const j = await res.json();
        if (Array.isArray(j.detail)) {
          // 422 от FastAPI: detail — список ошибок валидации, собираем читаемый текст
          detail = j.detail.map((e) => (e && e.msg) ? e.msg : JSON.stringify(e)).join("; ");
        } else if (j.detail) {
          detail = j.detail;
        }
      } catch (_) {}
      throw new Error(typeof detail === "string" ? detail : JSON.stringify(detail));
    }
    if (res.status === 204) return null;
    const ct = res.headers.get("content-type") || "";
    return ct.includes("json") ? res.json() : res.text();
  }

  // ---------- helpers ----------
  const SYM = { USD: "$", EUR: "€", RUB: "₽", GBP: "£", UAH: "₴", KZT: "₸", JPY: "¥", CNY: "¥" };
  function money(amount, cur) {
    const a = Number(amount) || 0;
    try {
      return new Intl.NumberFormat("ru-RU", { style: "currency", currency: cur, maximumFractionDigits: 2 }).format(a);
    } catch (_) {
      const s = SYM[cur] || "";
      return s ? `${s}${a.toFixed(2)}` : `${a.toFixed(2)} ${cur || ""}`.trim();
    }
  }
  function cycleLabel(c, n) {
    return c === "weekly" ? "еженедельно" : c === "monthly" ? "ежемесячно" : c === "quarterly" ? "раз в квартал"
      : c === "yearly" ? "ежегодно" : c === "custom" ? `каждые ${n || 30} дн.` : "";
  }
  function fmtDate(iso) {
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString("ru-RU", { day: "numeric", month: "short", year: "numeric" });
  }
  function urgency(days) {
    if (days < 0) return { cls: "overdue", label: `просрочено · ${Math.abs(days)} дн.` };
    if (days === 0) return { cls: "today", label: "сегодня" };
    if (days <= 3) return { cls: "soon", label: `через ${days} дн.` };
    if (days <= 7) return { cls: "upcoming", label: `через ${days} дн.` };
    return { cls: "later", label: `через ${days} дн.` };
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function safeUrl(u) {
    return u && /^https?:\/\//i.test(u) ? u : "";
  }

  // ---------- views ----------
  function showLogin() {
    $("#appView").hidden = true;
    $("#modal").hidden = true;
    $("#loginView").hidden = false;
    $("#loginPassword").focus();
  }
  function showApp() {
    $("#loginView").hidden = true;
    $("#appView").hidden = false;
    $("#logoutBtn").hidden = !authRequired;
  }

  // ---------- data load ----------
  async function loadDashboard() {
    [summaryData, items] = await Promise.all([api("/summary"), api("/items")]);
    render();
  }

  function render() {
    renderSummary();
    renderList();
  }

  function renderSummary() {
    const s = summaryData || { monthly: {}, annual: {}, active_count: 0, next: null };
    const curs = Object.keys(s.monthly);
    const monthlyStr = curs.length
      ? curs.map((c) => `<strong>${esc(money(s.monthly[c], c))}</strong>/мес`).join(" · ")
      : '<span class="muted">нет активных платежей</span>';
    const annualStr = curs.length ? "≈ " + curs.map((c) => esc(money(s.annual[c], c))).join(" · ") + " в год" : "";

    const next = s.next;
    const nextU = next ? urgency(next.days_until) : null;

    $("#summary").innerHTML = `
      <div class="card stat">
        <div class="stat-label">Регулярные расходы</div>
        <div class="stat-value">${monthlyStr}</div>
        <div class="stat-sub">${s.active_count} активных${annualStr ? " · " + annualStr : ""}</div>
      </div>
      <div class="card stat next ${next ? nextU.cls : ""}">
        <div class="stat-label">Ближайший платёж</div>
        ${next
          ? `<div class="stat-value">${esc(next.name)} — ${esc(money(next.amount, next.currency))}</div>
             <div class="stat-sub">${fmtDate(next.next_due)} · ${esc(nextU.label)}</div>`
          : `<div class="stat-value muted">—</div>`}
      </div>`;
  }

  function renderList() {
    const sort = $("#sortSelect").value;
    const showPaused = $("#showPaused").checked;
    const list = $("#list");
    const empty = $("#empty");

    if (!items.length) {
      list.innerHTML = "";
      list.hidden = true;
      empty.hidden = false;
      empty.innerHTML = `<h3>Пока пусто</h3>
        <div>Добавьте первый сервер, домен или подписку — и всё отсортируется по дате платежа.</div>
        <button class="btn btn-primary" id="emptyAddBtn">+ Добавить первый платёж</button>`;
      $("#emptyAddBtn").addEventListener("click", () => openForm());
      return;
    }

    let view = showPaused ? items.slice() : items.filter((i) => i.active);
    view.sort((a, b) => {
      if (sort === "amount") return b.monthly_equiv - a.monthly_equiv;
      if (sort === "name") return String(a.name).localeCompare(String(b.name), "ru");
      return a.next_due < b.next_due ? -1 : a.next_due > b.next_due ? 1 : 0;
    });

    empty.hidden = true;
    list.hidden = false;
    const rows = view.map(rowHTML).join("");
    if (rows) {
      list.innerHTML = rows;
    } else {
      list.innerHTML = `<div class="empty" style="padding:30px">Все платежи приостановлены.
        <button class="linklike" id="showPausedLink">показать</button></div>`;
      $("#showPausedLink").addEventListener("click", () => {
        $("#showPaused").checked = true;
        renderList();
      });
    }
  }

  function rowHTML(i) {
    const u = urgency(i.days_until);
    const paused = !i.active;
    const url = safeUrl(i.url);
    const meta = [i.provider ? esc(i.provider) : "", cycleLabel(i.cycle, i.custom_days), i.category ? esc(i.category) : ""]
      .filter(Boolean).join(" · ");
    return `<article class="row ${u.cls} ${paused ? "paused" : ""}" data-id="${i.id}">
      <div class="col-when">
        <span class="badge ${u.cls}">${esc(u.label)}</span>
        <div class="when-date">${fmtDate(i.next_due)}</div>
      </div>
      <div class="col-name">
        <div class="name">${esc(i.name)}${paused ? '<span class="tag">пауза</span>' : ""}</div>
        <div class="meta">${meta}${url ? ` · <a href="${esc(url)}" target="_blank" rel="noopener">открыть ↗</a>` : ""}</div>
        ${i.notes ? `<div class="notes">${esc(i.notes)}</div>` : ""}
      </div>
      <div class="col-amount">
        <div class="amount">${esc(money(i.amount, i.currency))}</div>
        <div class="permo">${esc(money(i.monthly_equiv, i.currency))}/мес</div>
      </div>
      <div class="col-actions">
        <button class="icon paid" data-act="paid" title="Оплачено — сдвинуть на следующий период">✓ оплачено</button>
        <button class="icon" data-act="edit" title="Редактировать">✎</button>
        <button class="icon danger" data-act="del" title="Удалить">🗑</button>
      </div>
    </article>`;
  }

  // ---------- actions ----------
  async function markPaid(id, btn) {
    const item = items.find((x) => x.id === id);
    if (item && item.days_until > 0 &&
        !confirm(`«${item.name}» ещё не наступил (через ${item.days_until} дн.). Отметить оплату досрочно? Дата сдвинется на следующий период.`)) {
      return;
    }
    await guarded(btn, async () => {
      try {
        await api(`/items/${id}/pay`, { method: "POST" });
        await loadDashboard();
      } catch (e) {
        if (e.message !== "unauthorized") alert("Ошибка: " + e.message);
      }
    });
  }
  async function del(id, btn) {
    const item = items.find((x) => x.id === id);
    if (!item || !confirm(`Удалить «${item.name}»?`)) return;
    await guarded(btn, async () => {
      try {
        await api(`/items/${id}`, { method: "DELETE" });
        await loadDashboard();
      } catch (e) {
        if (e.message !== "unauthorized") alert("Ошибка: " + e.message);
      }
    });
  }

  // ---------- form ----------
  function toggleCustom() {
    $("#customDaysWrap").hidden = $("#f-cycle").value !== "custom";
  }
  function lastCurrency() {
    return items.length ? items[items.length - 1].currency : "USD";
  }
  function todayISO() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }
  function openForm(id) {
    editingId = id || null;
    const i = id ? items.find((x) => x.id === id) : null;
    $("#modalTitle").textContent = i ? "Редактировать платёж" : "Новый платёж";
    $("#f-name").value = i ? i.name : "";
    $("#f-amount").value = i ? i.amount : "";
    $("#f-currency").value = i ? i.currency : lastCurrency();
    $("#f-cycle").value = i ? i.cycle : "monthly";
    $("#f-customDays").value = i && i.custom_days ? i.custom_days : 30;
    $("#f-due").value = i ? i.next_due : todayISO();
    $("#f-provider").value = i ? i.provider || "" : "";
    $("#f-category").value = i ? i.category || "" : "";
    $("#f-url").value = i ? i.url || "" : "";
    $("#f-notes").value = i ? i.notes || "" : "";
    $("#f-active").checked = i ? i.active : true;
    $("#formError").hidden = true;
    toggleCustom();
    $("#modal").hidden = false;
    $("#f-name").focus();
  }
  function closeForm() {
    $("#modal").hidden = true;
    editingId = null;
  }

  async function submitForm(e) {
    e.preventDefault();
    const cycle = $("#f-cycle").value;
    const payload = {
      name: $("#f-name").value.trim(),
      amount: parseFloat($("#f-amount").value),
      currency: ($("#f-currency").value.trim().toUpperCase() || "USD"),
      cycle,
      custom_days: cycle === "custom" ? Math.max(1, parseInt($("#f-customDays").value, 10) || 30) : null,
      next_due: $("#f-due").value,
      provider: $("#f-provider").value.trim(),
      category: $("#f-category").value.trim(),
      url: $("#f-url").value.trim(),
      notes: $("#f-notes").value.trim(),
      active: $("#f-active").checked,
    };
    const id = editingId;
    await guarded($('#form button[type="submit"]'), async () => {
      try {
        if (id) {
          await api(`/items/${id}`, { method: "PUT", body: JSON.stringify(payload) });
        } else {
          await api("/items", { method: "POST", body: JSON.stringify(payload) });
        }
        closeForm();
        await loadDashboard();
      } catch (err) {
        if (err.message === "unauthorized") return;
        const box = $("#formError");
        box.textContent = "Не сохранилось: " + err.message;
        box.hidden = false;
      }
    });
  }

  // ---------- export / import ----------
  async function exportData() {
    try {
      const data = await api("/export");
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `upkeep-backup-${todayISO()}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (e) {
      if (e.message !== "unauthorized") alert("Ошибка экспорта: " + e.message);
    }
  }
  function importData() {
    $("#importFile").click();
  }
  async function onImportFile(e) {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const text = await file.text();
      const data = JSON.parse(text);
      if (!confirm("Импорт ЗАМЕНИТ текущие данные. Продолжить? (сначала сделай «Экспорт»)")) {
        e.target.value = "";
        return;
      }
      const res = await api("/import?replace=true", { method: "POST", body: JSON.stringify(data) });
      await loadDashboard();
      alert(`Импортировано записей: ${res.imported}`);
    } catch (err) {
      if (err.message !== "unauthorized") alert("Не удалось импортировать: " + err.message);
    } finally {
      e.target.value = "";
    }
  }

  // ---------- login ----------
  async function doLogin(e) {
    e.preventDefault();
    const pwd = $("#loginPassword").value;
    const err = $("#loginError");
    err.hidden = true;
    await guarded($('#loginForm button[type="submit"]'), async () => {
      try {
        await api("/login", { method: "POST", body: JSON.stringify({ password: pwd }) });
        $("#loginPassword").value = "";
        showApp();
        await loadDashboard();
      } catch (e2) {
        err.textContent = e2.message === "unauthorized" ? "Неверный пароль" : "Ошибка входа: " + e2.message;
        err.hidden = false;
      }
    });
  }
  async function doLogout() {
    try {
      await api("/logout", { method: "POST" });
    } catch (_) {}
    showLogin();
  }

  // ---------- wiring ----------
  function wire() {
    $("#loginForm").addEventListener("submit", doLogin);
    $("#logoutBtn").addEventListener("click", doLogout);
    $("#addBtn").addEventListener("click", () => openForm());
    $("#exportBtn").addEventListener("click", exportData);
    $("#importBtn").addEventListener("click", importData);
    $("#importFile").addEventListener("change", onImportFile);
    $("#form").addEventListener("submit", submitForm);
    $("#cancelBtn").addEventListener("click", closeForm);
    $("#modal").addEventListener("click", (e) => { if (e.target.id === "modal") closeForm(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("#modal").hidden) closeForm(); });
    $("#f-cycle").addEventListener("change", toggleCustom);
    $("#sortSelect").addEventListener("change", renderList);
    $("#showPaused").addEventListener("change", renderList);
    $("#list").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-act]");
      if (!btn) return;
      const id = Number(e.target.closest(".row").dataset.id);
      const act = btn.dataset.act;
      if (act === "edit") openForm(id);
      else if (act === "del") del(id, btn);
      else if (act === "paid") markPaid(id, btn);
    });
  }

  async function init() {
    wire();
    try {
      const me = await api("/me");
      authRequired = me.auth_required;
      if (me.auth_required && !me.authenticated) {
        showLogin();
      } else {
        showApp();
        await loadDashboard();
      }
    } catch (e) {
      // /me не должен падать; если упал — показываем вход
      showLogin();
    }
  }

  init();
})();
