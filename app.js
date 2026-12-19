import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth, signOut, onAuthStateChanged }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import { initializeFirestore, persistentLocalCache, collection, doc, setDoc, getDoc, deleteDoc,
  addDoc, onSnapshot, serverTimestamp, writeBatch }
  from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { firebaseConfig, ADMIN_EMAIL } from "./firebase-config.js";

if (firebaseConfig.apiKey.startsWith("ISI_")) { $s(); }
function $s(){ document.addEventListener("DOMContentLoaded", () => document.getElementById("setup").hidden = false); }
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = initializeFirestore(app, { localCache: persistentLocalCache() });

const SEED = `52260001|MOCHAMAD REYFHO RAFYAN
52260002|NASYWA ZAKKIYAH TAFSIR
52260004|LEILANIA HAMILTON SOARES BELO
52260007|MUHAMMAD FATHIR FIRDAUS
52260008|ERIN NEISYA
52260009|MIDORI SUYEN TIFANNY OYAMORI
52260013|ANGELINA ANDREA ANANDA
52260014|KHANZA ARDELIA SUMARDI
52260015|VALENTINO EURO PRATAMA MIFTAKHUL HUDA
52260016|ARJUNA AGUS TRIMONO SITOMPUL
52260018|SAMUEL CHRISTOPHER WANCA
52260019|DEWI WULAN
52260020|ABYAZ FARIZKY WINARTO
52260021|RIFKY PUTRA PRADITIA
52260022|LAMTAMA SITORUS
52260023|AISYAH SHABIRA ARYAND
52260024|AFNAN NUR FAKHRU ARIFIN
52260025|NISRIINA SELO DESTYANTI
52260027|BAYU FACHRI
52260028|VINSHEILLA CHRISTIE
52260029|JESEN
52260030|FAUZYYAH AZKA HAURA
52260031|AYU RAHMADANI
52260032|KHALIFAH KHAIRUNNISA ARIANTO
52260033|SAUT BONA SOGIT SILALAHI
52260034|FIORELA NATANYA BR BARUS
52260035|ORIZA SYATIFA
52260036|ARUM SUCI NURI MAULIDA
52260037|HASHIF SYAH JIHAN
52260038|FATHIYYA ARINI HARAHAP
52260039|ABYAN FATHIN PRADAFI
52260040|KIRANI DEWI ANGGI ANJANI
52260041|ANGELINA AURELIA MANALU
52260042|CAWAN SEPTIADI
52260043|MUHAMMAD KHOLIF ADDAYYAN
52260044|FADILAH AL ZIDNY
52260045|NADIA SAVAIRA RIZQIN
52260046|ANISA ZAHRA
52260050|FADLI NAFSIN
52260048|MANISYA DESHA NATHA LAILY
52260047|ROSS KATHRIN V TEKU
52260051|WAHYU DARMAWAN`.split("\n").map(l => { const [nim, nama] = l.split("|"); return { nim, nama }; });


// Rekap lama dari Google Sheet (nominal dalam ribuan rupiah): Sep, Okt, Nov, Des, Jan, Feb
const MONTH_KEYS = ["2026-09", "2026-10", "2026-11", "2026-12", "2027-01", "2027-02"];
const PAID = `52260001:10,10,0,0,10,5
52260002:10,10,0,0,0,0
52260004:10,10,0,0,0,0
52260007:10,10,0,0,10,0
52260008:10,10,0,0,0,0
52260009:10,10,0,0,10,10
52260013:10,0,0,0,0,0
52260014:10,10,0,0,0,0
52260015:10,0,0,0,0,0
52260016:10,8.5,0,0,0,0
52260018:10,10,0,0,0,0
52260019:10,10,0,0,0,0
52260020:10,0,0,0,0,0
52260021:10,10,0,0,10,10
52260022:10,5,0,0,0,0
52260023:10,5,0,0,0,0
52260024:10,10,0,0,0,0
52260025:10,10,0,0,0,0
52260027:10,10,0,0,0,0
52260028:10,10,0,0,10,10
52260029:10,10,0,0,0,0
52260030:10,10,0,0,0,0
52260031:10,10,0,0,10,0
52260032:10,0,0,0,0,0
52260033:10,10,0,0,10,0
52260034:10,0,0,0,0,0
52260035:10,10,0,0,0,0
52260036:10,0,0,0,0,0
52260037:10,0,0,0,0,0
52260038:10,10,0,0,0,0
52260039:10,10,0,0,10,0
52260040:10,10,0,0,10,10
52260041:10,0,0,0,0,0
52260042:10,0,0,0,0,0
52260043:10,0,0,0,0,0
52260044:10,0,0,0,0,0
52260045:10,10,0,0,10,0
52260046:10,10,0,0,0,0
52260050:10,10,0,0,0,0
52260048:10,0,0,0,0,0
52260047:10,10,0,0,10,0
52260051:10,10,0,0,0,0`;
function oldTransactions() {
  const out = [];
  PAID.split("\n").forEach(l => {
    const [nim, vals] = l.split(":"); const nama = SEED.find(s => s.nim === nim).nama;
    vals.split(",").forEach((v, i) => { const amount = Math.round(Number(v) * 1000);
      if (amount > 0) out.push({ id: `imp-${nim}-${MONTH_KEYS[i]}`, type: "pemasukan", nim, nama, amount, month: MONTH_KEYS[i], note: "Impor rekap lama", imported: true }); });
  });
  return out;
}

// Pengeluaran dari tab "Buku Besar" di Google Sheet
const LEDGER_OUT = [
  { id: "bb-out-01", date: "2026-09-26", nama: "", note: "Beli 5 Stopkontak", amount: 325000 },
  { id: "bb-out-02", date: "2026-11-02", note: "Jenguk Arum", amount: 40400 },
  { id: "bb-out-03", date: "2026-11-04", note: "Spidol 3 Warna", amount: 47000 },
  { id: "bb-out-04", date: "2026-11-24", note: "Bakar-Bakar", amount: 94000 },
  { id: "bb-out-05", date: "2026-11-26", note: "Bantuan Sogit&Hashif", amount: 150000 },
];

// Transaksi "koreksi" disimpan sebagai pemasukan bertanda koreksi:true dan dihitung NEGATIF.
const val = t => (t.koreksi ? -t.amount : t.amount);
const $ = id => document.getElementById(id);
const rp = n => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const BULAN = ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"];
const mLabel = m => m === "all" ? "Semua bulan" : `${BULAN[+m.slice(5) - 1]} ${m.slice(0, 4)}`;

let students = [], txs = [], editors = [];
let txLoaded = false, loadErr = "";
let user = null, isAdmin = false, isEditor = false, unsubEditors = null;

function toast(t) { const el = $("toast"); el.textContent = t; el.classList.add("show"); setTimeout(() => el.classList.remove("show"), 2200); }
function state(s, t) { const el = $("saveState"); el.dataset.s = s; el.textContent = t; }

// ---------- Auth ----------
$("btnLogout").onclick = () => signOut(auth);

let dataStarted = false;
onAuthStateChanged(auth, async u => {
  if (unsubEditors) { unsubEditors(); unsubEditors = null; }
  if (!u) { location.replace("index.html"); return; } // wajib login: kembali ke halaman pembuka
  user = u; isAdmin = false; isEditor = false;
  const mail = u.email.toLowerCase();
  isAdmin = mail === ADMIN_EMAIL.toLowerCase();
  try { isEditor = isAdmin || (await getDoc(doc(db, "editors", mail))).exists(); } catch { isEditor = isAdmin; }
  if (isAdmin) unsubEditors = onSnapshot(collection(db, "editors"), s => { editors = s.docs.map(d => d.id); renderEditors(); });
  $("btnLogout").hidden = false;
  $("who").textContent = `${u.email} · ${isAdmin ? "Admin" : isEditor ? "Editor" : "Pelihat"}`;
  $("formBox").hidden = !isEditor; $("adminBox").hidden = !isAdmin;
  document.body.classList.remove("checking");
  startData();
  renderAll();
});

// ---------- Realtime data (auto-sync), dimulai setelah login ----------
function startData() {
  if (dataStarted) return; dataStarted = true;
  onSnapshot(collection(db, "students"), s => {
    students = s.docs.map(d => d.data()).sort((a, b) => a.nim.localeCompare(b.nim));
    renderAll();
  }, e => { loadErr = e.code || "error"; state("err", "Gagal memuat"); renderAll(); });

  onSnapshot(collection(db, "transactions"), s => {
    txs = s.docs.map(d => ({ id: d.id, ...d.data() })).sort((a, b) => { const k = t => t.date || t.month + "-15"; return k(b).localeCompare(k(a)) || (b.createdAtMs || 0) - (a.createdAtMs || 0); });
    txLoaded = true; loadErr = "";
    state(s.metadata.hasPendingWrites ? "saving" : "ok", s.metadata.hasPendingWrites ? "Menyimpan…" : "Tersimpan");
    renderAll();
  }, e => { loadErr = e.code || "error"; state("err", "Gagal memuat"); renderAll(); });
}

// ---------- Write ----------
async function guard(fn, okMsg) {
  state("saving", "Menyimpan…");
  try { await fn(); state("ok", "Tersimpan"); if (okMsg) toast(okMsg); }
  catch (e) { state("err", "Gagal menyimpan"); toast(e.code === "permission-denied" ? "Ditolak Firebase: Anda bukan editor, atau Rules belum diperbarui" : "Gagal: " + e.message); }
}

// Bukti pembayaran: gambar dikecilkan lalu disimpan di koleksi "proofs" (bukan di dokumen transaksi, agar dashboard tetap ringan).
let proofData = "";
function compress(file) {
  return new Promise((ok, no) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      for (const [max, q] of [[1280, .72], [1000, .62], [800, .55], [640, .5]]) {
        const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement("canvas");
        c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        const d = c.toDataURL("image/jpeg", q);
        if (d.length < 600000) return ok(d);
      }
      no(new Error("Gambar terlalu besar"));
    };
    img.onerror = () => no(new Error("File bukan gambar"));
    img.src = url;
  });
}
$("fFile").onchange = async e => {
  const f = e.target.files[0]; proofData = ""; $("fPrev").hidden = true;
  if (!f) return;
  try { proofData = await compress(f); $("fPrev").src = proofData; $("fPrev").hidden = false; }
  catch (err) { toast(err.message); e.target.value = ""; }
};

$("txForm").onsubmit = e => {
  e.preventDefault();
  const type = $("fType").value, nim = $("fStudent").value, amount = Math.round(Number($("fAmount").value));
  const st = students.find(s => s.nim === nim);
  if (!(amount >= 1)) return toast("Nominal minimal Rp 1");
  if (type === "pemasukan" && !st) return toast("Pilih nama mahasiswa untuk pemasukan");
  guard(async () => {
    const ref = doc(collection(db, "transactions")), b = writeBatch(db), now = Date.now();
    b.set(ref, { type, nim: st?.nim || "", nama: st?.nama || "", amount, month: $("fMonth").value, note: $("fNote").value.trim(),
      by: user.email, createdAt: serverTimestamp(), createdAtMs: now, date: new Date().toLocaleDateString("en-CA"), hasProof: !!proofData });
    if (proofData) b.set(doc(db, "proofs", ref.id), { data: proofData, by: user.email, createdAtMs: now });
    await b.commit();
    $("fAmount").value = ""; $("fNote").value = ""; $("fFile").value = ""; $("fPrev").hidden = true; proofData = "";
  }, "Transaksi tersimpan");
};

window.delTx = id => confirm("Hapus transaksi ini?") && guard(async () => {
  const b = writeBatch(db); b.delete(doc(db, "transactions", id)); b.delete(doc(db, "proofs", id)); await b.commit();
}, "Transaksi dihapus");
window.showProof = async id => {
  try {
    const s = await getDoc(doc(db, "proofs", id));
    if (!s.exists()) return toast("Bukti tidak ditemukan");
    $("proofImg").src = s.data().data; $("proofDlg").showModal();
  } catch { toast("Bukti hanya bisa dilihat oleh editor"); }
};
// ---------- Ubah transaksi ----------
let editId = null, editProof; // editProof: undefined = bukti tidak diubah, string = bukti baru, null = bukti dihapus
const studentOptions = old => `<option value="">Tanpa nama (pengeluaran umum)</option>` +
  (old && old.nim && !students.some(s => s.nim === old.nim) ? `<option value="${esc(old.nim)}">${esc(old.nama)} — ${esc(old.nim)}</option>` : "") +
  students.map(s => `<option value="${esc(s.nim)}">${esc(s.nama)} — ${esc(s.nim)}</option>`).join("");

window.editTx = async id => {
  const t = txs.find(x => x.id === id); if (!t) return;
  editId = id; editProof = undefined;
  $("eType").value = t.type;
  $("eStudent").innerHTML = studentOptions(t); $("eStudent").value = t.nim || "";
  $("eAmount").value = t.amount; $("eDate").value = t.date || ""; $("eMonth").value = t.month; $("eNote").value = t.note || "";
  $("eFile").value = ""; $("ePrev").hidden = true; $("eDelProof").hidden = true;
  $("editDlg").showModal();
  if (t.hasProof) {
    try {
      const s = await getDoc(doc(db, "proofs", id));
      if (s.exists() && editId === id && editProof === undefined) { $("ePrev").src = s.data().data; $("ePrev").hidden = false; $("eDelProof").hidden = false; }
    } catch { toast("Bukti lama tidak bisa dimuat"); }
  }
};
$("eFile").onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  try { editProof = await compress(f); $("ePrev").src = editProof; $("ePrev").hidden = false; $("eDelProof").hidden = false; }
  catch (err) { toast(err.message); e.target.value = ""; }
};
$("eDelProof").onclick = () => { editProof = null; $("eFile").value = ""; $("ePrev").hidden = true; $("eDelProof").hidden = true; };
$("eCancel").onclick = () => $("editDlg").close();
$("editForm").onsubmit = e => {
  e.preventDefault();
  const old = txs.find(x => x.id === editId); if (!old) return;
  const id = editId, type = $("eType").value, nim = $("eStudent").value, amount = Math.round(Number($("eAmount").value));
  const st = students.find(s => s.nim === nim);
  const nama = st ? st.nama : (nim && nim === old.nim ? old.nama : "");
  if (!(amount >= 1)) return toast("Nominal minimal Rp 1");
  if (old.koreksi && type !== "pemasukan") return toast("Koreksi harus tetap bertipe pemasukan");
  if (type === "pemasukan" && !old.koreksi && !nim) return toast("Pilih nama mahasiswa untuk pemasukan");
  const hasProof = editProof === undefined ? !!old.hasProof : editProof !== null;
  guard(async () => {
    const b = writeBatch(db), now = Date.now();
    b.update(doc(db, "transactions", id), { type, nim, nama, amount, month: $("eMonth").value, date: $("eDate").value,
      note: $("eNote").value.trim(), hasProof, editedBy: user.email, editedAtMs: now });
    if (typeof editProof === "string") b.set(doc(db, "proofs", id), { data: editProof, by: user.email, createdAtMs: now });
    else if (editProof === null) b.delete(doc(db, "proofs", id));
    await b.commit();
    $("editDlg").close();
  }, "Perubahan tersimpan");
};

window.delEditor = m => confirm(`Cabut akses editor ${m}?`) && guard(() => deleteDoc(doc(db, "editors", m)), "Editor dihapus");

$("edForm").onsubmit = e => { e.preventDefault(); const m = $("edMail").value.trim().toLowerCase();
  guard(async () => { await setDoc(doc(db, "editors", m), { email: m, addedBy: user.email }); $("edMail").value = ""; }, "Editor ditambahkan"); };
$("stForm").onsubmit = e => { e.preventDefault(); const nim = $("stNim").value.trim();
  guard(async () => { await setDoc(doc(db, "students", nim), { nim, nama: $("stName").value.trim().toUpperCase() }); $("stNim").value = ""; $("stName").value = ""; }, "Mahasiswa ditambahkan"); };
$("btnImport").onclick = () => confirm("Masukkan 88 transaksi dari rekap lama (Sep 2026 – Feb 2027)?") && guard(async () => {
  if (!students.length) await seedStudents();
  const b = writeBatch(db);
  oldTransactions().forEach(({ id, ...t }) => b.set(doc(db, "transactions", id), { ...t, by: user.email, createdAt: serverTimestamp(), createdAtMs: Date.now() }));
  await b.commit();
}, "Rekap lama berhasil diimpor");
$("btnImportOut").onclick = () => confirm("Samakan dengan Buku Besar? Menambah pengeluaran yang belum ada dan koreksi pemasukan −Rp30.000. Data yang sudah ada tidak dobel.") && guard(async () => {
  const b = writeBatch(db);
  LEDGER_OUT.forEach(({ id, date, note, amount }) => b.set(doc(db, "transactions", id), {
    type: "pengeluaran", nim: "", nama: "", amount, month: date.slice(0, 7), date, note,
    ledgerImported: true, by: user.email, createdAt: serverTimestamp(), createdAtMs: Date.now() }));
  b.set(doc(db, "transactions", "bb-koreksi-01"), {
    type: "pemasukan", koreksi: true, nim: "", nama: "", amount: 30000, month: "2027-02", date: "2026-12-18",
    note: "Koreksi: total rekap per mahasiswa lebih besar Rp30.000 dari Buku Besar",
    ledgerImported: true, by: user.email, createdAt: serverTimestamp(), createdAtMs: Date.now() });
  await b.commit();
}, "Dashboard disamakan dengan Buku Besar");
const seedStudents = async () => { const b = writeBatch(db); SEED.forEach(s => b.set(doc(db, "students", s.nim), s)); await b.commit(); };
$("btnSeed").onclick = () => guard(async () => { const b = writeBatch(db); SEED.forEach(s => b.set(doc(db, "students", s.nim), s)); await b.commit(); }, "42 mahasiswa ditambahkan");

// ---------- Render ----------
function renderAdminBtns() {
  $("btnSeed").hidden = !(isAdmin && students.length === 0);
  $("btnImport").hidden = !(isAdmin && !txs.some(t => t.imported));
  $("btnImportOut").hidden = !(isAdmin && ![...LEDGER_OUT, { id: "bb-koreksi-01" }].every(o => txs.some(t => t.id === o.id)));
}
// Tiap bagian dirender terpisah: kalau satu bagian error, bagian lain tetap tampil.
function renderAll() {
  [renderSummary, renderForm, renderMonths, renderRekap, renderHist, renderAdminBtns].forEach(f => { try { f(); } catch (e) { console.error(f.name, e); } });
}

function renderSummary() {
  const i = txs.filter(t => t.type === "pemasukan").reduce((a, t) => a + val(t), 0);
  const o = txs.filter(t => t.type === "pengeluaran").reduce((a, t) => a + t.amount, 0);
  $("sIn").textContent = rp(i); $("sOut").textContent = rp(o); $("sSaldo").textContent = rp(i - o);
}

function renderForm() {
  const sel = $("fStudent"), cur = sel.value;
  sel.innerHTML = `<option value="">Tanpa nama (pengeluaran umum)</option>` +
    students.map(s => `<option value="${esc(s.nim)}">${esc(s.nama)} — ${esc(s.nim)}</option>`).join("");
  sel.value = cur;
  if (!$("fMonth").value) $("fMonth").value = new Date().toISOString().slice(0, 7);
}

// Bulan dari yang paling awal sampai paling akhir tanpa celah, jadi bulan kosong (mis. 2026-12) tetap tampil dengan Rp0.
const monthsOf = () => {
  const ms = txs.map(t => t.month).filter(m => /^\d{4}-\d{2}$/.test(m || "")).sort();
  if (!ms.length) return [];
  const out = [], end = ms[ms.length - 1]; let [y, m] = ms[0].split("-").map(Number);
  for (let k = ms[0]; out.length < 120; ) {
    out.push(k); if (k >= end) break;
    if (++m > 12) { m = 1; y++; } k = `${y}-${String(m).padStart(2, "0")}`;
  }
  return out;
};

function renderMonths() {
  const ms = monthsOf().reverse();
  if (!ms.length) { $("months").innerHTML = `<p class="hint">Belum ada transaksi.</p>`; return; }
  const data = ms.map(m => ({ m, i: sum(m, "pemasukan"), o: sum(m, "pengeluaran") }));
  const max = Math.max(...data.flatMap(d => [d.i, d.o]), 1);
  $("months").innerHTML = data.map(d => `<div class="mrow"><strong>${mLabel(d.m)}</strong>
    <div class="bars"><div class="bar in" style="width:${d.i / max * 100}%"></div><div class="bar out" style="width:${d.o / max * 100}%"></div></div>
    <div class="n"><span class="in">+${rp(d.i)}</span><br><span class="out">−${rp(d.o)}</span></div></div>`).join("");
}
const sum = (m, type) => txs.filter(t => t.month === m && t.type === type).reduce((a, t) => a + val(t), 0);

const IURAN = 10000;
const fd = d => d ? new Date(d + "T00:00").toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" }) : "—";
const shortM = m => `${BULAN[+m.slice(5) - 1]} ${m.slice(2, 4)}`;
const kfmt = v => (v ? (v >= 1000 ? String(v / 1000).replace(".", ",") + "rb" : String(v)) : "");
let selNim = null;

function payStats() {
  const m = new Map();
  txs.forEach(t => { if (t.type !== "pemasukan" || t.koreksi || !t.nim) return; const o = m.get(t.nim) || { n: 0, total: 0 }; o.n++; o.total += t.amount; m.set(t.nim, o); });
  return m;
}
function renderRekap() {
  const q = $("rSearch").value.trim().toLowerCase(), box = $("rResults"), det = $("rDetail");
  const s = students.find(x => x.nim === selNim);
  if (s) { box.innerHTML = ""; det.innerHTML = studentDetail(s); return; }
  det.innerHTML = "";
  const st = payStats();
  const hit = students.filter(x => !q || (x.nama + " " + x.nim).toLowerCase().includes(q));
  const head = `<p class="hint">${q ? `${hit.length} mahasiswa cocok.` : `${students.length} mahasiswa.`} Pilih nama untuk melihat tabel pembayaran dan grafiknya.</p>`;
  const list = hit.map(x => { const p = st.get(x.nim) || { n: 0, total: 0 };
    return `<button type="button" class="res" onclick="pickStudent('${esc(x.nim)}')"><span class="rn"><b>${esc(x.nama)}</b><small>${esc(x.nim)}</small></span><span class="rc">${p.n ? `<b>${p.n}× bayar</b> · ${rp(p.total)}` : "Belum bayar"}</span></button>`; }).join("");
  box.innerHTML = head + `<div class="reslist">${list || `<p class="hint">${students.length ? "Tidak ada yang cocok." : "Belum ada data mahasiswa."}</p>`}</div>`;
}
window.pickStudent = nim => { selNim = nim; const s = students.find(x => x.nim === nim); $("rSearch").value = s ? s.nama : ""; renderRekap(); };
$("rSearch").oninput = () => { selNim = null; renderRekap(); };
$("rSearch").onkeydown = e => { if (e.key === "Enter") { const f = document.querySelector("#rResults .res"); if (f) f.click(); } };

function studentDetail(s) {
  const own = txs.filter(t => t.type === "pemasukan" && !t.koreksi && t.nim === s.nim);
  const months = monthsOf(), per = months.map(m => own.filter(t => t.month === m).reduce((a, t) => a + t.amount, 0));
  const total = per.reduce((a, b) => a + b, 0), paid = per.filter(v => v > 0).length, max = Math.max(IURAN, ...per);
  const cols = per.map(v => `<div class="col" style="--h:${v / max * 100}%"><span class="v">${kfmt(v)}</span><div class="b ${v >= IURAN ? "full" : v ? "part" : "none"}"></div></div>`).join("");
  return `<div class="sd-head"><div><h3>${esc(s.nama)}</h3><span class="hint">NIM ${esc(s.nim)}</span></div>
    <button type="button" class="btn ghost sm" onclick="pickStudent(null)">Cari yang lain</button></div>
    <div class="chips"><span class="chip">Sudah membayar <b>${own.length} kali</b></span><span class="chip">Total dibayar <b>${rp(total)}</b></span><span class="chip">Bulan terisi <b>${paid} dari ${months.length}</b></span></div>
    <div class="plot"><div class="ref" style="bottom:${IURAN / max * 100}%"><i>Iuran ${rp(IURAN)}</i></div>${cols}</div>
    <div class="xl">${months.map(m => `<span>${shortM(m)}</span>`).join("")}</div>
    <div class="scroll"><table><tr><th>Tanggal</th><th>Bulan iuran</th><th class="n">Nominal</th><th>Keterangan</th><th>Bukti</th></tr>` +
    (own.map(t => `<tr><td>${fd(t.date)}</td><td>${mLabel(t.month)}</td><td class="n">${rp(t.amount)}</td><td>${esc(t.note)}</td>
      <td>${t.hasProof ? (isEditor ? `<button class="btn ghost sm" onclick="showProof('${t.id}')">Lihat</button>` : "✓") : "—"}</td></tr>`).join("")
      || `<tr><td colspan="5" class="hint">Belum ada pembayaran tercatat.</td></tr>`) + `</table></div>`;
}

function renderHist() {
  const proof = t => t.hasProof ? (isEditor ? `<button class="btn ghost sm" onclick="showProof('${t.id}')">Lihat</button>` : "✓") : "—";
  const act = t => isEditor ? `<td style="white-space:nowrap"><button class="btn ghost sm" onclick="editTx('${t.id}')">Ubah</button> <button class="btn danger" onclick="delTx('${t.id}')">Hapus</button></td>` : "";
  const th = isEditor ? "<th></th>" : "";
  if (!txLoaded) {
    const msg = loadErr ? `Gagal memuat data (${loadErr}). Periksa Firestore Rules lalu muat ulang.` : "Memuat data…";
    ["histIn", "histOut"].forEach(id => $(id).innerHTML = `<tr><td class="hint">${esc(msg)}</td></tr>`);
    $("histInSum").textContent = ""; $("histOutSum").textContent = ""; return;
  }
  const ins = txs.filter(t => t.type === "pemasukan"), outs = txs.filter(t => t.type === "pengeluaran");
  $("histInSum").innerHTML = `<b>${ins.length}</b> transaksi · total <b class="in">${rp(ins.reduce((s, t) => s + val(t), 0))}</b>`;
  $("histOutSum").innerHTML = `<b>${outs.length}</b> transaksi · total <b class="out">${rp(outs.reduce((s, t) => s + t.amount, 0))}</b>`;
  $("histIn").innerHTML = `<tr><th>Tanggal</th><th>Bulan</th><th>Nama</th><th>NIM</th><th class="n">Nominal</th><th>Keterangan</th><th>Bukti</th>${th}</tr>` +
    (ins.map(t => `<tr><td>${fd(t.date)}</td><td>${mLabel(t.month)}</td><td>${esc(t.nama) || "—"}</td><td>${esc(t.nim)}</td>
      <td class="n ${t.koreksi ? "out" : "in"}">${t.koreksi ? "−" : ""}${rp(t.amount)}</td>
      <td>${t.koreksi ? `<span class="tag no">koreksi</span> ` : ""}${esc(t.note)}</td><td>${proof(t)}</td>${act(t)}</tr>`).join("")
      || `<tr><td colspan="8" class="hint">Belum ada pemasukan.</td></tr>`);
  $("histOut").innerHTML = `<tr><th>Tanggal</th><th>Bulan</th><th class="n">Nominal</th><th>Keterangan</th><th>Bukti</th>${th}</tr>` +
    (outs.map(t => `<tr><td>${fd(t.date)}</td><td>${mLabel(t.month)}</td><td class="n out">${rp(t.amount)}</td>
      <td>${t.nama ? esc(t.nama) + " — " : ""}${esc(t.note)}</td><td>${proof(t)}</td>${act(t)}</tr>`).join("")
      || `<tr><td colspan="6" class="hint">Belum ada pengeluaran.</td></tr>`);
}

function renderEditors() {
  $("edList").innerHTML = editors.map(m => `<li>${esc(m)}<button class="btn danger" onclick="delEditor('${esc(m)}')">Cabut</button></li>`).join("") || `<li class="hint">Belum ada editor.</li>`;
}

function downloadCsv(type, name) {
  const head = ["bulan", "tanggal", "nama", "nim", "nominal", "keterangan"];
  const csv = [head, ...txs.filter(t => t.type === type).map(t => [t.month, t.date || "", t.nama, t.nim, val(t), t.note])]
    .map(r => r.map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
  const el = document.createElement("a");
  el.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); el.download = name; el.click();
}
$("btnCsvIn").onclick = () => downloadCsv("pemasukan", "pemasukan-kas-sains-data.csv");
$("btnCsvOut").onclick = () => downloadCsv("pengeluaran", "pengeluaran-kas-sains-data.csv");