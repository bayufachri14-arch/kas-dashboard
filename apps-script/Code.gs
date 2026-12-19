/**
 * Kas Sains Data — penghubung Google Sheet <-> Dashboard (Firestore)
 *
 * Dashboard -> Sheet : tab "Data Ringkasan", "Data Pemasukan", "Data Pengeluaran", "Data Rekap", "Data Mahasiswa"
 *                      diperbarui otomatis (tab ini hanya dibaca, jangan diedit).
 * Sheet -> Dashboard : isi baris baru di tab "Input Dashboard"; otomatis terkirim ke dashboard.
 * Tab lama Anda (Pemasukan, Buku Besar) TIDAK disentuh.
 */
const PROJECT_ID = 'uang-kas-sains-data-2026';
const EVERY_MINUTES = 1; // boleh 1, 5, 10, 15, atau 30
const SH = { input: 'Input Dashboard', masuk: 'Data Pemasukan', keluar: 'Data Pengeluaran', rekap: 'Data Rekap', ring: 'Data Ringkasan', mhs: 'Data Mahasiswa' };
const BASE = 'https://firestore.googleapis.com/v1/projects/' + PROJECT_ID + '/databases/(default)/documents';
const RP = '"Rp"#,##0';

/* ---------------- Menu ---------------- */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Kas Dashboard')
    .addItem('1. Tempel kunci Firebase', 'setKey')
    .addItem('2. Mulai sinkron otomatis', 'mulai')
    .addSeparator()
    .addItem('Sinkronkan sekarang', 'sinkronSekarang')
    .addItem('Hentikan sinkron otomatis', 'berhenti')
    .addToUi();
}

function setKey() {
  const ui = SpreadsheetApp.getUi();
  const r = ui.prompt('Kunci Firebase', 'Buka file .json kunci, salin SEMUA isinya, lalu tempel di sini:', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  try {
    const j = JSON.parse(r.getResponseText());
    if (!j.private_key || !j.client_email) throw new Error('ini bukan file kunci service account');
    PropertiesService.getScriptProperties().setProperty('SA_JSON', JSON.stringify(j));
    ui.alert('Kunci tersimpan. Lanjut ke menu "2. Mulai sinkron otomatis".');
  } catch (e) { ui.alert('Gagal: ' + e.message); }
}

function mulai() {
  const p = PropertiesService.getScriptProperties();
  if (!p.getProperty('SA_JSON')) return SpreadsheetApp.getUi().alert('Tempel kunci Firebase dulu (menu 1).');
  pull_();
  setupInput_();
  p.setProperty('SIG', signature_());
  berhenti_();
  ScriptApp.newTrigger('autoSync').timeBased().everyMinutes(EVERY_MINUTES).create();
  SpreadsheetApp.getActive().toast('Sinkron otomatis aktif (setiap ' + EVERY_MINUTES + ' menit).', 'Kas Dashboard', 8);
}

function berhenti() { berhenti_(); SpreadsheetApp.getActive().toast('Sinkron otomatis dihentikan.', 'Kas Dashboard', 5); }
function berhenti_() { ScriptApp.getProjectTriggers().forEach(t => { if (t.getHandlerFunction() === 'autoSync') ScriptApp.deleteTrigger(t); }); }

function sinkronSekarang() { sync_(true); SpreadsheetApp.getActive().toast('Selesai disinkronkan.', 'Kas Dashboard', 5); }
function autoSync() { sync_(false); }

function sync_(force) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return;
  try {
    push_(); // Sheet -> Dashboard
    const sig = signature_(); // cek perubahan murah (agar kuota baca Firestore hemat)
    const p = PropertiesService.getScriptProperties();
    if (force || sig !== p.getProperty('SIG') || !SpreadsheetApp.getActive().getSheetByName(SH.masuk)) {
      pull_(); // Dashboard -> Sheet
      p.setProperty('SIG', sig);
    }
  } finally { lock.releaseLock(); }
}

/* ---------------- Firestore (REST + service account) ---------------- */
function token_() {
  const cache = CacheService.getScriptCache();
  const c = cache.get('tok');
  if (c) return c;
  const raw = PropertiesService.getScriptProperties().getProperty('SA_JSON');
  if (!raw) throw new Error('Kunci Firebase belum ditempel (menu 1).');
  const sa = JSON.parse(raw);
  const now = Math.floor(Date.now() / 1000);
  const b64 = s => Utilities.base64EncodeWebSafe(s).replace(/=+$/, '');
  const head = b64(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = b64(JSON.stringify({ iss: sa.client_email, scope: 'https://www.googleapis.com/auth/datastore',
    aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 }));
  const sig = Utilities.base64EncodeWebSafe(Utilities.computeRsaSha256Signature(head + '.' + claim, sa.private_key)).replace(/=+$/, '');
  const res = UrlFetchApp.fetch('https://oauth2.googleapis.com/token', { method: 'post', muteHttpExceptions: true,
    payload: { grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: head + '.' + claim + '.' + sig } });
  const t = JSON.parse(res.getContentText()).access_token;
  if (!t) throw new Error('Gagal login ke Firebase: ' + res.getContentText().slice(0, 150));
  cache.put('tok', t, 3000);
  return t;
}

function api_(method, path, body) {
  const opt = { method: method, headers: { Authorization: 'Bearer ' + token_() }, muteHttpExceptions: true };
  if (body) { opt.contentType = 'application/json'; opt.payload = JSON.stringify(body); }
  const res = UrlFetchApp.fetch(BASE + path, opt);
  if (res.getResponseCode() >= 300) throw new Error('Firestore ' + res.getResponseCode() + ': ' + res.getContentText().slice(0, 200));
  return JSON.parse(res.getContentText());
}

function decode_(f) {
  const o = {};
  Object.keys(f).forEach(k => {
    const v = f[k];
    o[k] = 'stringValue' in v ? v.stringValue : 'integerValue' in v ? Number(v.integerValue) : 'doubleValue' in v ? v.doubleValue
      : 'booleanValue' in v ? v.booleanValue : 'timestampValue' in v ? v.timestampValue : null;
  });
  return o;
}

function listAll_(coll) {
  const out = []; let tok = '';
  do {
    const r = api_('get', '/' + coll + '?pageSize=300' + (tok ? '&pageToken=' + encodeURIComponent(tok) : ''));
    (r.documents || []).forEach(d => out.push(Object.assign({ id: d.name.split('/').pop() }, decode_(d.fields || {}))));
    tok = r.nextPageToken || '';
  } while (tok);
  return out;
}

// Tanda perubahan: jumlah dokumen + total createdAtMs (murah, ~1 pembacaan per koleksi).
// Hanya SATU kolom yang dijumlahkan, karena menjumlahkan dua kolom sekaligus butuh index khusus di Firestore.
function signature_() {
  try {
    const q = (c, aggs) => api_('post', ':runAggregationQuery', { structuredAggregationQuery: {
      structuredQuery: { from: [{ collectionId: c }] }, aggregations: aggs } });
    const read = (r, keys) => {
      const f = (r[0] && r[0].result && r[0].result.aggregateFields) || {};
      return keys.map(k => { const v = f[k] || {}; return v.integerValue || v.doubleValue || 0; }).join('/');
    };
    const t = q('transactions', [{ alias: 'n', count: {} }, { alias: 'm', sum: { field: { fieldPath: 'createdAtMs' } } }]);
    const s = q('students', [{ alias: 'n', count: {} }]);
    return read(t, ['n', 'm']) + '|' + read(s, ['n']);
  } catch (e) {
    // Cadangan: kalau Firestore menolak pengecekan ini, sinkron penuh tiap 10 menit (hemat kuota).
    if (!/index/i.test(String(e.message))) throw e;
    return 'fb-' + Math.floor(Date.now() / 600000);
  }
}

/* ---------------- Dashboard -> Sheet ---------------- */
const val_ = t => (t.koreksi ? -t.amount : t.amount);

function buildTables_(students, txs, stamp) {
  const key = t => t.date || ((t.month || '') + '-15');
  const sorted = txs.slice().sort((a, b) => key(b).localeCompare(key(a)) || (b.createdAtMs || 0) - (a.createdAtMs || 0));
  const months = Array.from(new Set(sorted.map(t => t.month))).filter(Boolean).sort();
  const sumBy = f => sorted.filter(f).reduce((s, t) => s + val_(t), 0);
  const add = a => a.reduce((x, y) => x + y, 0);
  const inn = sumBy(t => t.type === 'pemasukan'), out = sumBy(t => t.type === 'pengeluaran');

  const ring = [['KAS SAINS DATA — RINGKASAN'], ['Saldo kas', inn - out], ['Total pemasukan', inn], ['Total pengeluaran', out],
    ['Terakhir sinkron: ' + stamp], [], ['Bulan', 'Pemasukan', 'Pengeluaran', 'Selisih']];
  months.forEach(m => {
    const i = sumBy(t => t.month === m && t.type === 'pemasukan'), o = sumBy(t => t.month === m && t.type === 'pengeluaran');
    ring.push([m, i, o, i - o]);
  });

  const bukti = t => (t.hasProof ? 'Ada' : '');
  const masuk = [['Tanggal', 'Bulan iuran', 'NIM', 'Nama', 'Nominal', 'Keterangan', 'Dicatat oleh', 'Bukti', 'ID']].concat(
    sorted.filter(t => t.type === 'pemasukan').map(t => [t.date || '', t.month || '', t.nim || '', t.koreksi ? '(koreksi)' : (t.nama || ''), val_(t), t.note || '', t.by || '', bukti(t), t.id]));
  const keluar = [['Tanggal', 'Bulan', 'Keterangan', 'Nominal', 'Dicatat oleh', 'Bukti', 'ID']].concat(
    sorted.filter(t => t.type === 'pengeluaran').map(t => [t.date || '', t.month || '', t.note || '', t.amount, t.by || '', bukti(t), t.id]));

  const rek = [['NIM', 'Nama'].concat(months, ['Total'])];
  students.forEach(s => {
    const per = months.map(m => sumBy(t => t.type === 'pemasukan' && !t.koreksi && t.nim === s.nim && t.month === m));
    rek.push([s.nim, s.nama].concat(per, [add(per)]));
  });
  const kor = months.map(m => sumBy(t => t.koreksi && t.month === m));
  rek.push(['', 'Koreksi'].concat(kor, [add(kor)]));
  rek.push(['', 'TOTAL PEMASUKAN'].concat(months.map(m => sumBy(t => t.type === 'pemasukan' && t.month === m)), [inn]));
  rek.push(['', 'PENGELUARAN'].concat(months.map(m => sumBy(t => t.type === 'pengeluaran' && t.month === m)), [out]));
  return { ringkasan: ring, pemasukan: masuk, pengeluaran: keluar, rekap: rek };
}

// Menulis tab. Kalau Google Sheets memasang dropdown/validasi otomatis yang menolak data baru,
// bersihkan dulu; jika masih ditolak, buat ulang tab-nya.
function put_(name, rows, o) {
  try { return write_(name, rows, o); }
  catch (e) {
    if (!/valid/i.test(String(e.message))) throw e;
    const ss = SpreadsheetApp.getActive(), old = ss.getSheetByName(name);
    if (old && ss.getSheets().length > 1) ss.deleteSheet(old);
    return write_(name, rows, o);
  }
}

function write_(name, rows, o) {
  o = o || {};
  const ss = SpreadsheetApp.getActive();
  const sh = ss.getSheetByName(name) || ss.insertSheet(name);
  sh.clear();
  sh.getRange(1, 1, sh.getMaxRows(), sh.getMaxColumns()).clearDataValidations();
  const w = Math.max.apply(null, rows.map(r => r.length)), n = rows.length;
  const data = rows.map(r => r.concat(new Array(w - r.length).fill('')));
  if (sh.getMaxRows() < n) sh.insertRowsAfter(sh.getMaxRows(), n - sh.getMaxRows());
  if (sh.getMaxColumns() < w) sh.insertColumnsAfter(sh.getMaxColumns(), w - sh.getMaxColumns());
  sh.getRange(1, 1, 1, w).setNumberFormat('@');
  (o.text || []).forEach(c => sh.getRange(1, c, n, 1).setNumberFormat('@'));
  sh.getRange(1, 1, n, w).setValues(data);
  (o.money || []).forEach(c => sh.getRange(2, c, Math.max(n - 1, 1), 1).setNumberFormat(RP));
  sh.getRange(1, 1, 1, w).setFontWeight('bold');
  (o.bold || []).forEach(r => sh.getRange(r, 1, 1, w).setFontWeight('bold'));
  if (o.freeze) sh.setFrozenRows(1);
  sh.autoResizeColumns(1, w);
  return sh;
}

function pull_() {
  const ss = SpreadsheetApp.getActive();
  const students = listAll_('students').sort((a, b) => String(a.nim).localeCompare(String(b.nim)));
  const txs = listAll_('transactions');
  const stamp = Utilities.formatDate(new Date(), ss.getSpreadsheetTimeZone(), 'dd/MM/yyyy HH:mm');
  const T = buildTables_(students, txs, stamp);
  const w = T.rekap[0].length, mcols = [];
  for (let c = 3; c <= w; c++) mcols.push(c);
  put_(SH.ring, T.ringkasan, { text: [1], money: [2, 3, 4], bold: [7] });
  put_(SH.masuk, T.pemasukan, { text: [1, 2, 3], money: [5], freeze: true });
  put_(SH.keluar, T.pengeluaran, { text: [1, 2], money: [4], freeze: true });
  const lama = ss.getSheetByName('Data Transaksi'); // tab lama (sebelum dipisah) tidak dipakai lagi
  if (lama && ss.getSheets().length > 1) ss.deleteSheet(lama);
  put_(SH.rekap, T.rekap, { text: [1], money: mcols, bold: [T.rekap.length - 2, T.rekap.length - 1, T.rekap.length], freeze: true });
  put_(SH.mhs, [['Mahasiswa']].concat(students.map(s => [s.nim + ' — ' + s.nama])), { text: [1], freeze: true });
}

/* ---------------- Sheet -> Dashboard ---------------- */
function setupInput_() {
  const ss = SpreadsheetApp.getActive();
  const sh = ss.getSheetByName(SH.input) || ss.insertSheet(SH.input, 0);
  sh.getRange(1, 1, 1, 8).setValues([['Tanggal', 'Tipe', 'Nama / NIM', 'Nominal (Rp)', 'Bulan iuran (yyyy-mm, boleh kosong)', 'Keterangan', 'Status', 'ID']])
    .setFontWeight('bold').setBackground('#1d5c7a').setFontColor('#ffffff');
  sh.setFrozenRows(1);
  sh.getRange('A2:A500').setNumberFormat('dd/MM/yyyy');
  sh.getRange('D2:D500').setNumberFormat('#,##0');
  sh.getRange('E2:E500').setNumberFormat('@');
  sh.getRange('B2:B500').setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['pemasukan', 'pengeluaran'], true).setAllowInvalid(false).build());
  const mhs = ss.getSheetByName(SH.mhs);
  if (mhs) sh.getRange('C2:C500').setDataValidation(SpreadsheetApp.newDataValidation()
    .requireValueInRange(mhs.getRange('A2:A200'), true).setAllowInvalid(true).build());
  sh.getRange('G2:H500').setBackground('#eef1f4');
  sh.getRange('J1').setValue('Cara pakai: isi baris baru di bawah header, lalu tunggu ±' + EVERY_MINUTES + ' menit. Status berubah jadi "Terkirim" dan data muncul di dashboard.');
  sh.getRange('J2').setValue('Pemasukan wajib memilih Nama / NIM. Pengeluaran boleh dikosongkan. Baris "Terkirim" tidak bisa diedit; koreksi lewat dashboard.');
  sh.autoResizeColumns(1, 8);
}

function push_() {
  const ss = SpreadsheetApp.getActive();
  const sh = ss.getSheetByName(SH.input);
  if (!sh || sh.getLastRow() < 2) return 0;
  const map = {}, mh = ss.getSheetByName(SH.mhs);
  if (mh && mh.getLastRow() > 1) mh.getRange(2, 1, mh.getLastRow() - 1, 1).getValues().forEach(r => {
    const p = String(r[0]).split(' — '); if (p[0]) map[p[0].trim()] = (p[1] || '').trim();
  });
  const tz = ss.getSpreadsheetTimeZone();
  const rows = sh.getRange(2, 1, sh.getLastRow() - 1, 8).getValues();
  let sent = 0;
  rows.forEach((r, i) => {
    const tgl = r[0], tipeRaw = r[1], who = r[2], nomRaw = r[3], bln = r[4], ket = r[5], status = r[6];
    if (String(status).indexOf('Terkirim') === 0) return;
    if (![tgl, tipeRaw, who, nomRaw, ket].some(v => String(v).trim() !== '')) return;
    const put = (s, id) => sh.getRange(i + 2, 7, 1, 2).setValues([[s, id || '']]);
    try {
      const tipe = String(tipeRaw).trim().toLowerCase();
      if (tipe !== 'pemasukan' && tipe !== 'pengeluaran') throw new Error('Tipe harus pemasukan / pengeluaran');
      const amount = typeof nomRaw === 'number' ? nomRaw : parseInt(String(nomRaw).replace(/\D/g, ''), 10);
      if (!(amount > 0)) throw new Error('Nominal belum valid');
      const nim = String(who).split(' — ')[0].trim();
      if (tipe === 'pemasukan' && !map[nim]) throw new Error('Pilih Nama / NIM dari daftar');
      let date;
      if (tgl instanceof Date) date = Utilities.formatDate(tgl, tz, 'yyyy-MM-dd');
      else if (String(tgl).trim() === '') date = Utilities.formatDate(new Date(), tz, 'yyyy-MM-dd');
      else throw new Error('Tanggal tidak dikenali');
      let month = date.slice(0, 7);
      if (bln instanceof Date) month = Utilities.formatDate(bln, tz, 'yyyy-MM');
      else if (String(bln).trim() !== '') {
        if (!/^\d{4}-\d{2}$/.test(String(bln).trim())) throw new Error('Bulan iuran harus yyyy-mm');
        month = String(bln).trim();
      }
      const id = 'sh-' + Utilities.getUuid().replace(/-/g, '').slice(0, 16), now = new Date();
      api_('post', '/transactions?documentId=' + id, { fields: {
        type: { stringValue: tipe }, nim: { stringValue: map[nim] ? nim : '' }, nama: { stringValue: map[nim] || '' },
        amount: { integerValue: String(amount) }, month: { stringValue: month }, date: { stringValue: date },
        note: { stringValue: String(ket).trim() }, by: { stringValue: 'google-sheet' }, source: { stringValue: 'sheet' },
        createdAt: { timestampValue: now.toISOString() }, createdAtMs: { integerValue: String(now.getTime()) } } });
      put('Terkirim', id); sent++;
    } catch (e) { put('Error: ' + e.message); }
  });
  return sent;
}
