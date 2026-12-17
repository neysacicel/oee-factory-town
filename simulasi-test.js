// Simulasi uji untuk public/factory-town.html (tanpa browser, tanpa server).
// Cara pakai (dari folder oee-rescue):   node simulasi-test.js
// Script game dijalankan dengan "browser tiruan" (stub). Yang dicek:
//   1) script tidak error saat dimuat (mis. variabel dipakai sebelum dideklarasikan)
//   2) init berhasil memuat data level dan membuat kota
//   3) render() dan build() berjalan tanpa error
// Catatan: ini TIDAK menggambar 3D sungguhan, jadi tampilan tetap perlu dicek di browser.
const vm = require('vm'), fs = require('fs'), path = require('path');

const file = process.argv[2] || path.join(__dirname, 'public', 'factory-town.html');
const html = fs.readFileSync(file, 'utf8');
const m = html.match(/<script>([\s\S]*?)<\/script>/);
if (!m) { console.log('GAGAL: tag <script> tidak ditemukan di', file); process.exit(1); }

// Objek tiruan: bisa dipanggil, dibuat dengan new, dan semua propertinya juga tiruan
const mk = () => {
  const f = function () {};
  const p = new Proxy(f, {
    get(t, k) {
      if (k === Symbol.toPrimitive || k === 'valueOf' || k === 'toString') return () => 1;
      if (typeof k === 'symbol' || k === 'then') return undefined;
      if (k === 'length') return 0;
      if (k === 'filter' || k === 'map') return () => [];
      return p;
    },
    set() { return true; }, apply() { return p; }, construct() { return p; }, has() { return true; },
  });
  return p;
};

const levels = [1, 2, 3].map((i) => ({
  id: i, level: i, mesin: 'Mesin ' + i, tipe: i === 2 ? 'Packing' : 'CNC',
  terbuka: i < 3, bintang: 0, oee: null, data: {}, deskripsi: '',
}));

const ctx = {
  console, innerWidth: 1280, innerHeight: 720, addEventListener() {}, Date, Math, JSON, Object, Set, Promise, Number, String, Array, Error,
  document: { body: mk(), createElement: () => mk(), querySelector: () => mk(), querySelectorAll: () => [] },
  window: {}, devicePixelRatio: 1, confirm: () => true,
  localStorage: { getItem: () => null, setItem() {} },
  ResizeObserver: class { observe() {} },
  requestAnimationFrame() {}, setInterval() {}, setTimeout() {}, clearTimeout() {},
  fetch: async () => ({ ok: true, json: async () => ({ pemain: { id: 1, nama: 'Tester' }, levels, perbaikan: [] }) }),
};
vm.createContext(ctx);

const ok = (t) => console.log('✅', t), gagal = (t, e) => { console.log('❌', t, '→', e.message); process.exitCode = 1; };

try {
  vm.runInContext(m[1] + '\n;globalThis.__cek=(c)=>eval(c);', ctx, { filename: 'factory-town.html' });
  ok('Script dimuat tanpa error');
} catch (e) { gagal('Script dimuat', e); process.exit(1); }

setTimeout(() => {
  try {
    const tiles = vm.runInContext('JSON.stringify(S.tiles)', ctx);
    ok('Init selesai, kota: ' + tiles);
  } catch (e) { gagal('Init (S belum terbentuk, kemungkinan error di tengah init)', e); return; }
  try { vm.runInContext('buildStatic()', ctx); ok('buildStatic() berhasil (pulau, jalan, kolam tergambar)'); }
  catch (e) { gagal('buildStatic()', e); }
  try { vm.runInContext('frame(1000);frame(2000)', ctx); ok('frame() berhasil (bangunan, gelembung, kendaraan tergambar)'); }
  catch (e) { gagal('frame()', e); }
  try { vm.runInContext("sel='6,3';build('gudang',0);hud()", ctx); ok('build(gudang) berhasil, bangunan sekarang: ' + vm.runInContext('Object.keys(S.tiles).length', ctx)); }
  catch (e) { gagal('build()', e); }
  try { vm.runInContext('produce(1)', ctx); ok('produce() berhasil'); }
  catch (e) { gagal('produce()', e); }
  try { vm.runInContext("claimGift();showMisi();showOrders()", ctx); ok('Hadiah harian, misi, dan pesanan berhasil'); }
  catch (e) { gagal('Hadiah/misi/pesanan', e); }
}, 300);
