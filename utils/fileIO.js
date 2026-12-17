// Operasi file asynchronous memakai fs.promises (async/await)
const fs = require('fs').promises;
const path = require('path');

const DATA_DIR = path.join(__dirname, '..', 'data');
const EXPORT_DIR = path.join(DATA_DIR, 'export');

/** Membaca daftar level dari data/levels.json */
async function bacaLevel() {
  const teks = await fs.readFile(path.join(DATA_DIR, 'levels.json'), 'utf8');
  return JSON.parse(teks);
}

function keCSV(rows) {
  if (!rows.length) return '';
  const kolom = Object.keys(rows[0]);
  const esc = (v) => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  return [kolom.join(','), ...rows.map((r) => kolom.map((k) => esc(r[k])).join(','))].join('\n');
}

/** Menulis hasil permainan ke data/export/hasil_<nama>.csv|json dan mengembalikan path file */
async function eksporHasil(rows, format, namaPemain) {
  await fs.mkdir(EXPORT_DIR, { recursive: true });
  const aman = String(namaPemain).replace(/[^a-z0-9]+/gi, '_') || 'pemain';
  const file = path.join(EXPORT_DIR, `hasil_${aman}.${format}`);
  const isi = format === 'csv' ? keCSV(rows) : JSON.stringify(rows, null, 2);
  await fs.writeFile(file, isi, 'utf8');
  return file;
}

module.exports = { bacaLevel, eksporHasil, keCSV };
