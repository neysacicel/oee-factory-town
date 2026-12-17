const express = require('express');
const router = express.Router();
const { Pemain, Shift, Mesin, Percobaan } = require('../models');
const GameEngine = require('../classes/GameEngine');
const MentorAI = require('../classes/MentorAI');
const fileIO = require('../utils/fileIO');
const { seedLevel } = require('../utils/seed');
const stat = require('../utils/statistik');

const engine = new GameEngine();
const mentor = new MentorAI();

const balik = (res, url, pesan) =>
  res.redirect(pesan ? `${url}${url.includes('?') ? '&' : '?'}pesan=${encodeURIComponent(pesan)}` : url);

const semuaShift = () =>
  Shift.findAll({ include: [{ model: Mesin, as: 'mesin' }], order: [['level', 'ASC']] });

/** Menyusun semua data yang dibutuhkan halaman hasil dari satu percobaan. */
async function bangunHasil(percobaan) {
  const shift = percobaan.shift;
  const mesinObj = engine.buatMesin(shift, shift.mesin);
  const simulasi = engine.simulasiSemua(mesinObj);
  const terbaik = engine.cariPerbaikanTerbaik(simulasi);
  const pilihan = simulasi.find((s) => s.kunci === percobaan.perbaikan);
  const sebelum = mesinObj.ringkasan();
  const sesudah = pilihan.mesinBaru.ringkasan();
  const skor = engine.hitungSkor({
    tebakan: percobaan.tebakanOEE,
    oeeAktual: sebelum.oee,
    dampakPilihan: pilihan.dampak,
    dampakTerbaik: terbaik.dampak,
  });
  const r = (x) => Math.round(x * 100) / 100;
  const ringkasanAI = {
    namaMesin: shift.mesin.nama,
    tipe: shift.mesin.tipe,
    sebelum,
    tebakan: percobaan.tebakanOEE,
    pilihan: pilihan.nama,
    pilihanKunci: pilihan.kunci,
    dampakPilihan: r(pilihan.dampak),
    terbaik: terbaik.nama,
    terbaikKunci: terbaik.kunci,
    dampakTerbaik: r(terbaik.dampak),
    statusOEE: engine.statusOEE(sebelum.oee),
  };
  return {
    percobaan, shift, mesinObj, sebelum, sesudah, skor, ringkasanAI,
    simulasi: simulasi.map((s) => ({ ...s, dampak: r(s.dampak), oeeSesudah: r(s.oeeSesudah) })),
    terbaikKunci: terbaik.kunci,
    pilihanKunci: pilihan.kunci,
    statusOEE: engine.statusOEE(sebelum.oee),
    worldClass: GameEngine.WORLD_CLASS,
    mentor: null,
  };
}

const ambilPercobaan = (id) =>
  Percobaan.findByPk(id, { include: [{ model: Shift, as: 'shift', include: [{ model: Mesin, as: 'mesin' }] }] });

// ---------- Home ----------
router.get('/klasik', async (req, res, next) => {
  try {
    const shifts = await semuaShift();
    let status = null;
    let ringkas = null;
    if (req.pemain) {
      const perc = await Percobaan.findAll({ where: { pemainId: req.pemain.id } });
      status = stat.statusLevel(shifts, perc);
      ringkas = stat.ringkasPemain(perc, shifts.length);
    }
    const papan = await stat.leaderboard(Pemain, Percobaan, shifts.length);
    res.render('home', { shifts, status, ringkas, papan: papan.slice(0, 5) });
  } catch (e) { next(e); }
});

router.post('/mulai', async (req, res, next) => {
  try {
    const nama = (req.body.nama || '').trim().slice(0, 30);
    if (!nama) return balik(res, '/', 'Nama tidak boleh kosong.');
    const [p] = await Pemain.findOrCreate({ where: { nama } });
    res.cookie('pemainId', p.id, { maxAge: 30 * 24 * 3600 * 1000, httpOnly: true });
    res.redirect('/');
  } catch (e) { next(e); }
});

router.post('/keluar', (req, res) => {
  res.clearCookie('pemainId');
  res.redirect('/');
});

// ---------- Main level ----------
router.get('/level/:id', async (req, res, next) => {
  try {
    if (!req.pemain) return balik(res, '/', 'Masukkan nama pemain dulu.');
    const shifts = await semuaShift();
    const shift = shifts.find((s) => s.id === Number(req.params.id));
    if (!shift) return balik(res, '/', 'Level tidak ditemukan.');
    const perc = await Percobaan.findAll({ where: { pemainId: req.pemain.id } });
    const status = stat.statusLevel(shifts, perc);
    if (!status[shift.id].terbuka) return balik(res, '/', 'Level masih terkunci. Selesaikan level sebelumnya.');
    const mesinObj = engine.buatMesin(shift, shift.mesin);
    res.render('level', { shift, mesinObj, perbaikan: engine.daftarPerbaikan });
  } catch (e) { next(e); }
});

router.post('/level/:id', async (req, res, next) => {
  try {
    if (!req.pemain) return balik(res, '/', 'Masukkan nama pemain dulu.');
    const shift = await Shift.findByPk(req.params.id, { include: [{ model: Mesin, as: 'mesin' }] });
    if (!shift) return balik(res, '/', 'Level tidak ditemukan.');

    const tebakan = parseFloat(String(req.body.tebakan).replace(',', '.'));
    const mesinObj = engine.buatMesin(shift, shift.mesin);
    const simulasi = engine.simulasiSemua(mesinObj);
    const pilihan = simulasi.find((s) => s.kunci === req.body.perbaikan);
    if (Number.isNaN(tebakan) || tebakan < 0 || tebakan > 100 || !pilihan) {
      return balik(res, `/level/${shift.id}`, 'Isi tebakan OEE (0-100) dan pilih satu perbaikan.');
    }
    const terbaik = engine.cariPerbaikanTerbaik(simulasi);
    const oeeAktual = mesinObj.ringkasan().oee;
    const skor = engine.hitungSkor({
      tebakan, oeeAktual, dampakPilihan: pilihan.dampak, dampakTerbaik: terbaik.dampak,
    });
    const p = await Percobaan.create({
      pemainId: req.pemain.id,
      shiftId: shift.id,
      tebakanOEE: tebakan,
      perbaikan: pilihan.kunci,
      perbaikanTerbaik: terbaik.kunci,
      oeeSebelum: oeeAktual,
      oeeSesudah: pilihan.mesinBaru.ringkasan().oee,
      skor: skor.total,
      bintang: skor.bintang,
    });
    res.redirect('/hasil/' + p.id);
  } catch (e) { next(e); }
});

// ---------- Hasil + Mentor AI ----------
router.get('/hasil/:id', async (req, res, next) => {
  try {
    const p = await ambilPercobaan(req.params.id);
    if (!p || !req.pemain || p.pemainId !== req.pemain.id) return balik(res, '/', 'Hasil tidak ditemukan.');
    res.render('hasil', await bangunHasil(p));
  } catch (e) { next(e); }
});

router.post('/hasil/:id/mentor', async (req, res, next) => {
  try {
    const p = await ambilPercobaan(req.params.id);
    if (!p || !req.pemain || p.pemainId !== req.pemain.id) return balik(res, '/', 'Hasil tidak ditemukan.');
    const data = await bangunHasil(p);
    data.mentor = await mentor.mintaAnalisis(data.ringkasanAI);
    res.render('hasil', data);
  } catch (e) { next(e); }
});

// ---------- Leaderboard ----------
router.get('/leaderboard', async (req, res, next) => {
  try {
    const jumlah = await Shift.count();
    const papan = await stat.leaderboard(Pemain, Percobaan, jumlah);
    res.render('leaderboard', { papan });
  } catch (e) { next(e); }
});

// ---------- Ekspor hasil (fs.promises) ----------
router.get('/export/:format', async (req, res, next) => {
  try {
    const format = req.params.format;
    if (!['csv', 'json'].includes(format)) return balik(res, '/', 'Format tidak dikenal.');
    if (!req.pemain) return balik(res, '/', 'Masukkan nama pemain dulu.');
    const perc = await Percobaan.findAll({
      where: { pemainId: req.pemain.id },
      include: [{ model: Shift, as: 'shift' }],
      order: [['createdAt', 'ASC']],
    });
    const rows = perc.map((p) => ({
      pemain: req.pemain.nama,
      level: p.shift.level,
      tebakanOEE: p.tebakanOEE,
      oeeSebelum: p.oeeSebelum,
      oeeSesudah: p.oeeSesudah,
      perbaikanDipilih: p.perbaikan,
      perbaikanTerbaik: p.perbaikanTerbaik,
      skor: p.skor,
      bintang: p.bintang,
      waktu: p.createdAt.toISOString(),
    }));
    const file = await fileIO.eksporHasil(rows, format, req.pemain.nama);
    res.download(file, `hasil_oee_rescue.${format}`);
  } catch (e) { next(e); }
});

// ---------- Impor level dari data/levels.json (fs.promises) ----------
router.post('/muat-level', async (req, res, next) => {
  try {
    const n = await seedLevel({ timpa: true });
    balik(res, '/shift', `${n} level dimuat ulang dari data/levels.json.`);
  } catch (e) { next(e); }
});

module.exports = router;
