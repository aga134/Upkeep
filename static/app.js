"use strict";
(function () {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));

  // ---------- i18n ----------
  const TRANSLATIONS = {
    ru: {
      login_prompt: "Введите пароль для входа",
      login_password_ph: "Пароль",
      login_submit: "Войти",
      tagline: "платежи, подписки и серверы — в одном месте",
      add: "+ Добавить",
      export: "Экспорт",
      import: "Импорт",
      logout: "Выйти",
      export_title: "Скачать резервную копию (JSON)",
      import_title: "Загрузить из JSON",
      logout_title: "Выйти",
      sort_label: "Сортировать: ",
      sort_due: "по дате платежа",
      sort_amount: "по сумме (в месяц)",
      sort_name: "по названию",
      show_paused: "показывать приостановленные",
      footer: "Данные хранятся в базе на сервере. «Экспорт» — резервная копия в файл.",
      modal_new: "Новый платёж",
      modal_edit: "Редактировать платёж",
      name_label: "Название *",
      name_ph: "VPS #2 · Netflix · Домен example.com",
      amount_label: "Сумма *",
      currency_label: "Валюта",
      cycle_label: "Период",
      cyc_opt_monthly: "Ежемесячно",
      cyc_opt_yearly: "Ежегодно",
      cyc_opt_quarterly: "Раз в квартал",
      cyc_opt_weekly: "Еженедельно",
      cyc_opt_custom: "Каждые N дней…",
      customdays_label: "Дней в периоде",
      due_label: "Следующий платёж *",
      more: "Дополнительно",
      provider_label: "Хостер / сервис",
      provider_ph: "Hetzner, DigitalOcean…",
      category_label: "Категория",
      category_ph: "Сервер/хостинг, Подписка…",
      cat_hosting: "Сервер/хостинг",
      cat_domain: "Домен",
      cat_sub: "Подписка",
      cat_saas: "Софт/SaaS",
      cat_cloud: "Облако/API",
      cat_other: "Другое",
      url_label: "Ссылка на биллинг",
      notes_label: "Заметка",
      active_label: "активен (учитывать в суммах)",
      cancel: "Отмена",
      save: "Сохранить",
      summary_spend: "Регулярные расходы",
      no_active: "нет активных платежей",
      active_n: "{n} активных",
      per_year: "≈ {totals} в год",
      next_payment: "Ближайший платёж",
      cyc_weekly: "еженедельно",
      cyc_monthly: "ежемесячно",
      cyc_quarterly: "раз в квартал",
      cyc_yearly: "ежегодно",
      cyc_custom: "каждые {n} дн.",
      per_mo: "/мес",
      u_overdue: "просрочено · {n} дн.",
      u_today: "сегодня",
      u_in: "через {n} дн.",
      paused: "пауза",
      open_link: "открыть ↗",
      paid: "✓ оплачено",
      paid_title: "Оплачено — сдвинуть на следующий период",
      edit_title: "Редактировать",
      delete_title: "Удалить",
      empty_title: "Пока пусто",
      empty_text: "Добавьте первый сервер, домен или подписку — и всё отсортируется по дате платежа.",
      empty_add: "+ Добавить первый платёж",
      all_paused: "Все платежи приостановлены.",
      show: "показать",
      confirm_pay_future: "«{name}» ещё не наступил (через {n} дн.). Отметить оплату досрочно? Дата сдвинется на следующий период.",
      confirm_delete: "Удалить «{name}»?",
      confirm_import: "Импорт ЗАМЕНИТ текущие данные. Продолжить? (сначала сделай «Экспорт»)",
      err: "Ошибка: {msg}",
      err_save: "Не сохранилось: {msg}",
      err_import: "Не удалось импортировать: {msg}",
      err_export: "Ошибка экспорта: {msg}",
      login_wrong: "Неверный пароль",
      login_err: "Ошибка входа: {msg}",
      imported_n: "Импортировано записей: {n}",
    },
    en: {
      login_prompt: "Enter your password",
      login_password_ph: "Password",
      login_submit: "Sign in",
      tagline: "payments, subscriptions and servers in one place",
      add: "+ Add",
      export: "Export",
      import: "Import",
      logout: "Sign out",
      export_title: "Download a backup (JSON)",
      import_title: "Restore from JSON",
      logout_title: "Sign out",
      sort_label: "Sort: ",
      sort_due: "by due date",
      sort_amount: "by amount (monthly)",
      sort_name: "by name",
      show_paused: "show paused",
      footer: "Data is stored in a database on the server. “Export” makes a backup file.",
      modal_new: "New payment",
      modal_edit: "Edit payment",
      name_label: "Name *",
      name_ph: "VPS #2 · Netflix · example.com domain",
      amount_label: "Amount *",
      currency_label: "Currency",
      cycle_label: "Billing cycle",
      cyc_opt_monthly: "Monthly",
      cyc_opt_yearly: "Yearly",
      cyc_opt_quarterly: "Quarterly",
      cyc_opt_weekly: "Weekly",
      cyc_opt_custom: "Every N days…",
      customdays_label: "Days per cycle",
      due_label: "Next payment *",
      more: "More",
      provider_label: "Provider / service",
      provider_ph: "Hetzner, DigitalOcean…",
      category_label: "Category",
      category_ph: "Hosting, Subscription…",
      cat_hosting: "Hosting",
      cat_domain: "Domain",
      cat_sub: "Subscription",
      cat_saas: "Software/SaaS",
      cat_cloud: "Cloud/API",
      cat_other: "Other",
      url_label: "Billing link",
      notes_label: "Note",
      active_label: "active (count in totals)",
      cancel: "Cancel",
      save: "Save",
      summary_spend: "Recurring spend",
      no_active: "no active payments",
      active_n: "{n} active",
      per_year: "≈ {totals} per year",
      next_payment: "Next payment",
      cyc_weekly: "weekly",
      cyc_monthly: "monthly",
      cyc_quarterly: "quarterly",
      cyc_yearly: "yearly",
      cyc_custom: "every {n}d",
      per_mo: "/mo",
      u_overdue: "overdue · {n}d",
      u_today: "today",
      u_in: "in {n}d",
      paused: "paused",
      open_link: "open ↗",
      paid: "✓ paid",
      paid_title: "Paid — advance to the next period",
      edit_title: "Edit",
      delete_title: "Delete",
      empty_title: "Nothing yet",
      empty_text: "Add your first server, domain or subscription — it'll sort by due date.",
      empty_add: "+ Add your first payment",
      all_paused: "All payments are paused.",
      show: "show",
      confirm_pay_future: "“{name}” isn't due yet (in {n}d). Mark it paid early? The date will advance to the next period.",
      confirm_delete: "Delete “{name}”?",
      confirm_import: "Import will REPLACE current data. Continue? (export first)",
      err: "Error: {msg}",
      err_save: "Couldn't save: {msg}",
      err_import: "Import failed: {msg}",
      err_export: "Export failed: {msg}",
      login_wrong: "Wrong password",
      login_err: "Sign-in error: {msg}",
      imported_n: "Imported {n} record(s)",
    },
  };

  let lang = pickLang();
  function pickLang() {
    try {
      const saved = localStorage.getItem("upkeep.lang");
      if (saved === "ru" || saved === "en") return saved;
    } catch (_) {}
    return (navigator.language || "en").toLowerCase().startsWith("ru") ? "ru" : "en";
  }
  function fmt(str, params) {
    if (!params) return str;
    return str.replace(/\{(\w+)\}/g, (_, k) => (params[k] != null ? String(params[k]) : "{" + k + "}"));
  }
  function t(key, params) {
    const s = (TRANSLATIONS[lang] && TRANSLATIONS[lang][key]) || TRANSLATIONS.en[key] || key;
    return fmt(s, params);
  }
  function locale() {
    return lang === "ru" ? "ru-RU" : "en-US";
  }
  function applyStaticI18n() {
    document.documentElement.lang = lang;
    $$("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
    $$("[data-i18n-ph]").forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
    $$("[data-i18n-title]").forEach((el) => { el.title = t(el.dataset.i18nTitle); });
    $$("[data-lang]").forEach((b) => b.classList.toggle("active", b.dataset.lang === lang));
  }
  function setLang(l) {
    if (l !== "ru" && l !== "en") return;
    lang = l;
    try { localStorage.setItem("upkeep.lang", l); } catch (_) {}
    applyStaticI18n();
    if (!$("#appView").hidden) { renderSummary(); renderList(); }
    if (!$("#modal").hidden) $("#modalTitle").textContent = editingId ? t("modal_edit") : t("modal_new");
  }

  // ---------- state ----------
  let items = [];
  let summaryData = null;
  let editingId = null;
  let authRequired = false;
  let busy = false; // защита от двойного сабмита/клика, пока летит запрос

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
      return new Intl.NumberFormat(locale(), { style: "currency", currency: cur, maximumFractionDigits: 2 }).format(a);
    } catch (_) {
      const s = SYM[cur] || "";
      return s ? `${s}${a.toFixed(2)}` : `${a.toFixed(2)} ${cur || ""}`.trim();
    }
  }
  function cycleLabel(c, n) {
    return t("cyc_" + c, { n: n || 30 });
  }
  function fmtDate(iso) {
    const [y, m, d] = iso.split("-").map(Number);
    return new Date(y, m - 1, d).toLocaleDateString(locale(), { day: "numeric", month: "short", year: "numeric" });
  }
  function urgency(days) {
    if (days < 0) return { cls: "overdue", label: t("u_overdue", { n: Math.abs(days) }) };
    if (days === 0) return { cls: "today", label: t("u_today") };
    if (days <= 3) return { cls: "soon", label: t("u_in", { n: days }) };
    if (days <= 7) return { cls: "upcoming", label: t("u_in", { n: days }) };
    return { cls: "later", label: t("u_in", { n: days }) };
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
      ? curs.map((c) => `<strong>${esc(money(s.monthly[c], c))}</strong>${esc(t("per_mo"))}`).join(" · ")
      : `<span class="muted">${esc(t("no_active"))}</span>`;
    const annualStr = curs.length
      ? esc(t("per_year", { totals: curs.map((c) => money(s.annual[c], c)).join(" · ") }))
      : "";

    const next = s.next;
    const nextU = next ? urgency(next.days_until) : null;

    $("#summary").innerHTML = `
      <div class="card stat">
        <div class="stat-label">${esc(t("summary_spend"))}</div>
        <div class="stat-value">${monthlyStr}</div>
        <div class="stat-sub">${esc(t("active_n", { n: s.active_count }))}${annualStr ? " · " + annualStr : ""}</div>
      </div>
      <div class="card stat next ${next ? nextU.cls : ""}">
        <div class="stat-label">${esc(t("next_payment"))}</div>
        ${next
          ? `<div class="stat-value">${esc(next.name)} — ${esc(money(next.amount, next.currency))}</div>
             <div class="stat-sub">${esc(fmtDate(next.next_due))} · ${esc(nextU.label)}</div>`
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
      empty.innerHTML = `<h3>${esc(t("empty_title"))}</h3>
        <div>${esc(t("empty_text"))}</div>
        <button class="btn btn-primary" id="emptyAddBtn">${esc(t("empty_add"))}</button>`;
      $("#emptyAddBtn").addEventListener("click", () => openForm());
      return;
    }

    let view = showPaused ? items.slice() : items.filter((i) => i.active);
    view.sort((a, b) => {
      if (sort === "amount") return b.monthly_equiv - a.monthly_equiv;
      if (sort === "name") return String(a.name).localeCompare(String(b.name), locale());
      return a.next_due < b.next_due ? -1 : a.next_due > b.next_due ? 1 : 0;
    });

    empty.hidden = true;
    list.hidden = false;
    const rows = view.map(rowHTML).join("");
    if (rows) {
      list.innerHTML = rows;
    } else {
      list.innerHTML = `<div class="empty" style="padding:30px">${esc(t("all_paused"))}
        <button class="linklike" id="showPausedLink">${esc(t("show"))}</button></div>`;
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
        <div class="when-date">${esc(fmtDate(i.next_due))}</div>
      </div>
      <div class="col-name">
        <div class="name">${esc(i.name)}${paused ? `<span class="tag">${esc(t("paused"))}</span>` : ""}</div>
        <div class="meta">${meta}${url ? ` · <a href="${esc(url)}" target="_blank" rel="noopener">${esc(t("open_link"))}</a>` : ""}</div>
        ${i.notes ? `<div class="notes">${esc(i.notes)}</div>` : ""}
      </div>
      <div class="col-amount">
        <div class="amount">${esc(money(i.amount, i.currency))}</div>
        <div class="permo">${esc(money(i.monthly_equiv, i.currency))}${esc(t("per_mo"))}</div>
      </div>
      <div class="col-actions">
        <button class="icon paid" data-act="paid" aria-label="${esc(t("paid_title"))}" title="${esc(t("paid_title"))}">${esc(t("paid"))}</button>
        <button class="icon" data-act="edit" aria-label="${esc(t("edit_title"))}" title="${esc(t("edit_title"))}">✎</button>
        <button class="icon danger" data-act="del" aria-label="${esc(t("delete_title"))}" title="${esc(t("delete_title"))}">🗑</button>
      </div>
    </article>`;
  }

  // ---------- actions ----------
  async function markPaid(id, btn) {
    const item = items.find((x) => x.id === id);
    if (item && item.days_until > 0 &&
        !confirm(t("confirm_pay_future", { name: item.name, n: item.days_until }))) {
      return;
    }
    await guarded(btn, async () => {
      try {
        await api(`/items/${id}/pay`, { method: "POST" });
        await loadDashboard();
      } catch (e) {
        if (e.message !== "unauthorized") alert(t("err", { msg: e.message }));
      }
    });
  }
  async function del(id, btn) {
    const item = items.find((x) => x.id === id);
    if (!item || !confirm(t("confirm_delete", { name: item.name }))) return;
    await guarded(btn, async () => {
      try {
        await api(`/items/${id}`, { method: "DELETE" });
        await loadDashboard();
      } catch (e) {
        if (e.message !== "unauthorized") alert(t("err", { msg: e.message }));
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
    $("#modalTitle").textContent = i ? t("modal_edit") : t("modal_new");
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
        box.textContent = t("err_save", { msg: err.message });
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
      if (e.message !== "unauthorized") alert(t("err_export", { msg: e.message }));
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
      if (!confirm(t("confirm_import"))) {
        e.target.value = "";
        return;
      }
      const res = await api("/import?replace=true", { method: "POST", body: JSON.stringify(data) });
      await loadDashboard();
      alert(t("imported_n", { n: res.imported }));
    } catch (err) {
      if (err.message !== "unauthorized") alert(t("err_import", { msg: err.message }));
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
        err.textContent = e2.message === "unauthorized" ? t("login_wrong") : t("login_err", { msg: e2.message });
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
    $$("[data-lang]").forEach((b) => b.addEventListener("click", () => setLang(b.dataset.lang)));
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
    applyStaticI18n();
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
      showLogin();
    }
  }

  init();
})();
