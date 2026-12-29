const ITEMS = [
  { group: "Sholat Wajib" },
  { key: "subuh", label: "Sholat Subuh" },
  { key: "dzuhur", label: "Sholat Dzuhur" },
  { key: "ashar", label: "Sholat Ashar" },
  { key: "maghrib", label: "Sholat Maghrib" },
  { key: "isya", label: "Sholat Isya" },
  { group: "Amalan Lain" },
  { key: "dhuha", label: "Sholat Dhuha" },
  { key: "tadarus", label: "Tadarus / mengaji Al-Qur'an" },
  { key: "dzikir", label: "Dzikir & doa pagi-petang" },
  { key: "berbakti", label: "Membantu orang tua" },
];
const KEYS = ITEMS.filter((i) => i.key).map((i) => i.key);
const WAJIB = ["subuh", "dzuhur", "ashar", "maghrib", "isya"];

const DEFAULT_PROMPTS = [
  "Ceritakan kegiatanmu hari ini dari pagi sampai malam.",
  "Siapa orang yang paling kamu sayangi? Ceritakan alasannya.",
  "Tuliskan satu kebaikan yang kamu lakukan hari ini.",
  "Apa cita-citamu? Bagaimana caramu meraihnya?",
  "Ceritakan pengalaman liburan yang paling seru.",
  "Apa surah Al-Qur'an favoritmu dan mengapa?",
  "Tulis surat untuk ayah atau ibumu.",
  "Ceritakan tentang sahabat terbaikmu.",
  "Apa yang kamu syukuri hari ini?",
  "Kalau kamu bisa membantu satu orang, siapa dan bagaimana?",
  "Ceritakan makanan kesukaanmu dan cara membuatnya.",
  "Apa pelajaran dari kisah nabi yang kamu sukai?",
  "Ceritakan kesalahan yang pernah kamu buat dan apa pelajarannya.",
  "Apa harapanmu untuk semester depan?",
];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const WEEKDAYS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const LONG_WEEKDAYS = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

const $ = (id) => document.getElementById(id);
const state = {
  tab: "ibadah",
  meta: null,
  student: JSON.parse(localStorage.getItem("jim-student") || "null"),
  entries: {},
  day: null,
  pin: sessionStorage.getItem("jim-pin") || "",
  admin: null,
  detailId: null,
};

// ---------- helpers ----------
const parse = (d) => {
  const [y, m, dd] = d.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, dd));
};
const iso = (dt) => dt.toISOString().slice(0, 10);
const addDays = (d, n) => {
  const dt = parse(d);
  dt.setUTCDate(dt.getUTCDate() + n);
  return iso(dt);
};
const diffDays = (a, b) => Math.round((parse(b) - parse(a)) / 86400000);
const fmt = (d) => {
  const dt = parse(d);
  return `${dt.getUTCDate()} ${MONTHS[dt.getUTCMonth()]} ${dt.getUTCFullYear()}`;
};
const fmtLong = (d) => `${LONG_WEEKDAYS[parse(d).getUTCDay()]}, ${fmt(d)}`;
const range = (from, to) => {
  const out = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
};
const words = (t) => (t.trim() ? t.trim().split(/\s+/).length : 0);
const countIbadah = (e) => (e ? KEYS.filter((k) => e.ibadah?.[k]).length : 0);
const promptFor = (d) => {
  if (state.meta.prompts[d]) return state.meta.prompts[d];
  const i = Math.max(0, diffDays(state.meta.startDate, d)) % DEFAULT_PROMPTS.length;
  return DEFAULT_PROMPTS[i];
};
const el = (tag, attrs = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") n.className = v;
    else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) n.setAttribute(k, v === true ? "" : v);
  }
  for (const k of kids.flat()) if (k != null) n.append(k);
  return n;
};

async function api(path, opts = {}) {
  const headers = { "content-type": "application/json", ...(opts.headers || {}) };
  const res = await fetch(path, { ...opts, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || "Terjadi kesalahan, coba lagi");
    err.status = res.status;
    throw err;
  }
  return data;
}

// ---------- layout ----------
function render() {
  const isAdminTab = state.tab === "admin";
  document.querySelectorAll(".tab").forEach((b) => {
    const on = b.dataset.tab === state.tab;
    b.classList.toggle("active", on);
    b.setAttribute("aria-selected", String(on));
  });
  $("panel-admin").hidden = !isAdminTab;
  $("login").hidden = isAdminTab || !!state.student;
  $("studentArea").hidden = isAdminTab || !state.student;
  if (!isAdminTab && state.student) renderStudent();
  if (isAdminTab) renderAdmin();
}

function availableDays() {
  const { startDate, today } = state.meta;
  return today < startDate ? [] : range(startDate, today);
}

function renderStudent() {
  $("helloName").textContent = state.student.name;
  const days = availableDays();
  const { startDate, today } = state.meta;
  const started = days.length > 0;
  $("notStarted").hidden = started;
  $("dayArea").hidden = !started;
  if (!started) {
    const n = diffDays(today, startDate);
    $("notStarted").replaceChildren(
      el("h2", {}, "Tugas belum dimulai"),
      el("p", { class: "muted" }, `Jurnal bisa diisi mulai ${fmtLong(startDate)} — ${n} hari lagi. Sampai jumpa!`),
    );
    return;
  }
  if (!state.day || !days.includes(state.day)) state.day = days[days.length - 1];

  // day strip
  const strip = $("days");
  strip.replaceChildren(
    ...days.map((d) => {
      const e = state.entries[d];
      const c = countIbadah(e);
      const done = state.tab === "ibadah" ? c === KEYS.length : words(e?.writing || "") > 0;
      const part = state.tab === "ibadah" ? c > 0 : false;
      return el(
        "button",
        {
          class: "day" + (d === state.day ? " active" : ""),
          type: "button",
          "aria-pressed": String(d === state.day),
          "aria-label": fmtLong(d),
          onclick: () => selectDay(d),
        },
        WEEKDAYS[parse(d).getUTCDay()],
        el("b", {}, String(parse(d).getUTCDate())),
        el("span", { class: "dot" + (done ? " full" : part ? " part" : "") }),
      );
    }),
  );
  const active = strip.querySelector(".active");
  if (active) active.scrollIntoView({ block: "nearest", inline: "nearest" });

  $("panel-ibadah").hidden = state.tab !== "ibadah";
  $("panel-menulis").hidden = state.tab !== "menulis";
  if (state.tab === "ibadah") renderIbadah(days);
  else renderMenulis();
}

function renderIbadah(days) {
  const d = state.day;
  const e = state.entries[d];
  const c = countIbadah(e);
  $("ibadahTitle").textContent = d === state.meta.today ? "Ibadah hari ini" : `Ibadah ${fmtLong(d)}`;
  $("ibadahCount").textContent = `${c}/${KEYS.length}`;
  $("ibadahBar").style.width = `${(c / KEYS.length) * 100}%`;
  $("checks").replaceChildren(
    ...ITEMS.map((it) => {
      if (it.group) return el("li", { class: "group" }, it.group);
      return el(
        "li",
        {},
        el(
          "label",
          {},
          el("input", {
            type: "checkbox",
            checked: !!e?.ibadah?.[it.key],
            onchange: (ev) => toggleIbadah(it.key, ev.target.checked),
          }),
          it.label,
        ),
      );
    }),
  );

  // stats
  let full = 0,
    wajib = 0,
    wajibTotal = 0,
    written = 0,
    streak = 0;
  for (const day of days) {
    const en = state.entries[day];
    if (countIbadah(en) === KEYS.length) full++;
    wajib += WAJIB.filter((k) => en?.ibadah?.[k]).length;
    wajibTotal += WAJIB.length;
    if (words(en?.writing || "") > 0) written++;
  }
  for (let i = days.length - 1; i >= 0; i--) {
    const en = state.entries[days[i]];
    if (WAJIB.every((k) => en?.ibadah?.[k])) streak++;
    else if (days[i] !== state.meta.today) break;
  }
  const stat = (v, l) => el("div", { class: "stat" }, el("b", {}, String(v)), el("span", {}, l));
  $("stats").replaceChildren(
    stat(`${wajibTotal ? Math.round((wajib / wajibTotal) * 100) : 0}%`, "sholat wajib"),
    stat(streak, "hari beruntun sholat 5 waktu"),
    stat(`${full}/${days.length}`, "hari ibadah lengkap"),
    stat(`${written}/${days.length}`, "hari menulis"),
  );
}

let writeTimer = null;
let writeDirty = false;
function renderMenulis() {
  const d = state.day;
  $("writeDay").textContent = d === state.meta.today ? "hari ini" : fmtLong(d);
  $("promptText").textContent = promptFor(d);
  const ta = $("writing");
  if (ta.dataset.day !== d) {
    ta.value = state.entries[d]?.writing || "";
    ta.dataset.day = d;
    $("writeStatus").textContent = state.entries[d]?.writing ? "Tersimpan" : "";
    writeDirty = false;
  }
  $("wordCount").textContent = `${words(ta.value)} kata`;
}

// ---------- student actions ----------
async function loadEntries() {
  const rows = await api(`/api/entries?student=${state.student.id}`);
  state.entries = Object.fromEntries(rows.map((r) => [r.day, r]));
}

async function selectDay(d) {
  if (writeDirty) await saveWriting();
  state.day = d;
  render();
}

async function toggleIbadah(key, on) {
  const d = state.day;
  const prev = state.entries[d] || { day: d, ibadah: {}, writing: "" };
  const ibadah = { ...prev.ibadah, [key]: on };
  if (!on) delete ibadah[key];
  state.entries[d] = { ...prev, ibadah };
  render();
  $("ibadahStatus").textContent = "Menyimpan…";
  try {
    const row = await api("/api/entries", {
      method: "PUT",
      body: JSON.stringify({ studentId: state.student.id, day: d, ibadah }),
    });
    state.entries[d] = row;
    $("ibadahStatus").textContent = countIbadah(row) === KEYS.length ? "Tersimpan · MasyaAllah, lengkap! 🌟" : "Tersimpan";
  } catch (err) {
    state.entries[d] = prev;
    render();
    $("ibadahStatus").textContent = err.message;
  }
}

async function saveWriting(submitted = false) {
  clearTimeout(writeTimer);
  const ta = $("writing");
  const d = ta.dataset.day;
  if (!d) return;
  const text = ta.value;
  if (submitted && !text.trim()) {
    $("writeStatus").textContent = "Tulis jawaban terlebih dahulu sebelum submit.";
    return;
  }
  writeDirty = false;
  $("writeStatus").textContent = "Menyimpan…";
  $("saveWriting").disabled = true;
  try {
    const row = await api("/api/entries", {
      method: "PUT",
      body: JSON.stringify({ studentId: state.student.id, day: d, writing: text }),
    });
    state.entries[d] = row;
    if (ta.dataset.day === d) $("writeStatus").textContent = submitted ? "Jawaban berhasil disubmit." : "Tersimpan otomatis";
  } catch (err) {
    writeDirty = true;
    $("writeStatus").textContent = err.message;
  } finally {
    $("saveWriting").disabled = false;
  }
}

$("writing").addEventListener("input", () => {
  writeDirty = true;
  $("wordCount").textContent = `${words($("writing").value)} kata`;
  $("writeStatus").textContent = "Belum disimpan…";
  clearTimeout(writeTimer);
  writeTimer = setTimeout(saveWriting, 1500);
});
$("saveWriting").addEventListener("click", () => saveWriting(true));
window.addEventListener("beforeunload", (e) => {
  if (writeDirty) e.preventDefault();
});

$("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn = e.target.querySelector("button");
  btn.disabled = true;
  $("loginErr").hidden = true;
  try {
    state.student = await api("/api/students", {
      method: "POST",
      body: JSON.stringify({ name: $("nameInput").value }),
    });
    localStorage.setItem("jim-student", JSON.stringify(state.student));
    await loadEntries();
    render();
  } catch (err) {
    state.student = null;
    $("loginErr").textContent = err.message;
    $("loginErr").hidden = false;
  } finally {
    btn.disabled = false;
  }
});

$("logout").addEventListener("click", async () => {
  if (writeDirty) await saveWriting();
  try { await api("/api/students", { method: "DELETE" }); } catch { /* local logout still proceeds */ }
  state.student = null;
  state.entries = {};
  state.day = null;
  $("writing").dataset.day = "";
  localStorage.removeItem("jim-student");
  $("nameInput").value = "";
  render();
  $("nameInput").focus();
});

document.querySelectorAll(".tab").forEach((b) =>
  b.addEventListener("click", async () => {
    if (writeDirty) await saveWriting();
    state.tab = b.dataset.tab;
    if (state.tab === "admin" && state.pin && !state.admin) await loadAdmin();
    render();
  }),
);

// ---------- admin ----------
const adminHeaders = () => ({ "x-admin-pin": state.pin });

async function loadAdmin() {
  try {
    state.admin = await api("/api/admin/summary", { headers: adminHeaders() });
  } catch (err) {
    state.admin = null;
    if (err.status === 401) {
      state.pin = "";
      sessionStorage.removeItem("jim-pin");
    }
    throw err;
  }
}

function renderAdmin() {
  const a = state.admin;
  $("adminLogin").hidden = !!a;
  $("adminArea").hidden = !a;
  if (!a) return;

  $("startInput").value = a.startDate;
  const days = a.today < a.startDate ? [] : range(a.startDate, a.today);
  const byStudent = {};
  for (const e of a.entries) (byStudent[e.studentId] ||= {})[e.day] = e;

  $("adminEmpty").hidden = a.students.length > 0;
  const grid = $("grid");
  if (!a.students.length) grid.replaceChildren();
  else {
    const head = el(
      "tr",
      {},
      el("th", {}, "Nama"),
      days.map((d) => el("th", { title: fmtLong(d) }, `${parse(d).getUTCDate()}/${parse(d).getUTCMonth() + 1}`)),
      el("th", {}, "Total"),
    );
    const rows = a.students.map((s) => {
      const mine = byStudent[s.id] || {};
      let total = 0;
      const cells = days.map((d) => {
        const e = mine[d];
        const c = countIbadah(e);
        total += c;
        const w = words(e?.writing || "") > 0;
        return el(
          "td",
          { class: c === KEYS.length ? "full" : c === 0 ? "none" : "" },
          String(c),
          w ? el("span", { class: "w", title: "Sudah menulis" }, " ✎") : null,
        );
      });
      return el(
        "tr",
        {},
        el("td", {}, el("button", { class: "link", type: "button", onclick: () => showDetail(s.id) }, s.name)),
        cells,
        el("td", {}, days.length ? `${Math.round((total / (days.length * KEYS.length)) * 100)}%` : "–"),
      );
    });
    grid.replaceChildren(el("thead", {}, head), el("tbody", {}, rows));
  }

  // detail
  const s = a.students.find((x) => x.id === state.detailId);
  $("detail").hidden = !s;
  if (s) {
    $("detailName").textContent = s.name;
    const mine = Object.values(byStudent[s.id] || {}).sort((x, y) => (x.day < y.day ? 1 : -1));
    $("detailBody").replaceChildren(
      ...(mine.length
        ? mine.map((e) => {
            const done = ITEMS.filter((i) => i.key && e.ibadah?.[i.key]).map((i) => i.label);
            return el(
              "div",
              { class: "entry" },
              el("h3", {}, `${fmtLong(e.day)} · ${countIbadah(e)}/${KEYS.length} ibadah`),
              el("p", { class: "muted" }, done.length ? done.join(", ") : "Belum ada ibadah dicentang"),
              e.writing?.trim()
                ? [el("p", { class: "muted" }, `Topik: ${promptFor(e.day)} (${words(e.writing)} kata)`), el("p", {}, e.writing)]
                : el("p", { class: "muted" }, "Belum menulis"),
            );
          })
        : [el("p", { class: "muted" }, "Belum ada isian.")]),
    );
  }

  // prompts
  const last = [a.today, addDays(a.startDate, 13), ...Object.keys(state.meta.prompts)].sort().pop();
  const promptDays = range(a.startDate, last);
  $("promptList").replaceChildren(
    ...promptDays.map((d) => {
      const input = el("input", {
        class: "input",
        value: state.meta.prompts[d] || "",
        placeholder: promptFor(d) && !state.meta.prompts[d] ? promptFor(d) : "",
        maxlength: "500",
        "aria-label": `Topik ${fmtLong(d)}`,
      });
      input.addEventListener("change", () => savePrompt(d, input));
      return el("div", { class: "prompt-row" }, el("span", {}, `${WEEKDAYS[parse(d).getUTCDay()]} ${fmt(d).slice(0, -5)}`), input);
    }),
  );
}

function showDetail(id) {
  state.detailId = id;
  renderAdmin();
  $("detail").scrollIntoView({ behavior: "smooth", block: "start" });
}

async function savePrompt(d, input) {
  const prompt = input.value.trim();
  input.disabled = true;
  try {
    await api("/api/admin/prompt", { method: "PUT", headers: adminHeaders(), body: JSON.stringify({ day: d, prompt }) });
    if (prompt) state.meta.prompts[d] = prompt;
    else delete state.meta.prompts[d];
    input.placeholder = prompt ? "" : promptFor(d);
  } catch (err) {
    alert(err.message);
  } finally {
    input.disabled = false;
  }
}

$("adminForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  $("adminErr").hidden = true;
  state.pin = $("pinInput").value;
  try {
    await loadAdmin();
    sessionStorage.setItem("jim-pin", state.pin);
    $("pinInput").value = "";
    render();
  } catch (err) {
    $("adminErr").textContent = err.message;
    $("adminErr").hidden = false;
  }
});

$("adminLogout").addEventListener("click", () => {
  state.pin = "";
  state.admin = null;
  state.detailId = null;
  sessionStorage.removeItem("jim-pin");
  render();
});

$("startForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  $("startStatus").textContent = "Menyimpan…";
  try {
    const { startDate } = await api("/api/admin/start-date", {
      method: "PUT",
      headers: adminHeaders(),
      body: JSON.stringify({ startDate: $("startInput").value }),
    });
    state.meta.startDate = startDate;
    await loadAdmin();
    updateSub();
    render();
    $("startStatus").textContent = "Tanggal mulai tersimpan";
  } catch (err) {
    $("startStatus").textContent = err.message;
  }
});

$("deleteStudent").addEventListener("click", async () => {
  const s = state.admin?.students.find((x) => x.id === state.detailId);
  if (!s || !confirm(`Hapus ${s.name} beserta semua isiannya?`)) return;
  try {
    await api(`/api/admin/student?id=${s.id}`, { method: "DELETE", headers: adminHeaders() });
    state.detailId = null;
    await loadAdmin();
    render();
  } catch (err) {
    alert(err.message);
  }
});

// ---------- boot ----------
function updateSub() {
  $("sub").textContent = `${state.meta.today} · Tugas mulai ${fmt(state.meta.startDate)}`;
}

(async function boot() {
  try {
    state.meta = await api("/api/meta");
    updateSub();
    if (state.student) {
      try {
        await loadEntries();
      } catch {
        state.student = null;
        localStorage.removeItem("jim-student");
      }
    }
    render();
  } catch (err) {
    $("sub").textContent = "Gagal memuat. Periksa koneksi lalu muat ulang halaman.";
  }
})();
