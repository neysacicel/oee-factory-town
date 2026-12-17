// API untuk Factory Town. Semua perhitungan memakai class yang sudah ada
// (GameEngine, Mesin, Perbaikan). Tidak ada rumus baru di sini.
const express = require('express');
const router = express.Router();
const { Shift, Mesin, Percobaan } = require('../models');
const GameEngine = require('../classes/GameEngine');
const MentorAI = require('../classes/MentorAI');
const stat = require('../utils/statistik');

const engine = new GameEngine();
const mentor = new MentorAI();
const r2 = (x) => Math.round(x * 100) / 100;

const semuaShift = () =>
  Shift.findAll({ include: [{ model: Mesin, as: 'mesin' }], order: [['level', 'ASC']] });

router.use((req, res, next) =>
  req.pemain ? next() : res.status(401).json({ error: 'Masukkan nama pemain dulu di menu utama.' }));

// Status kota: data level, status terbuka, bintang, dan OEE terkini (hanya jika sudah didiagnosa)
router.get('/', async (req, res, next) => {
  try {
    const shifts = await semuaShift();
    const perc = await Percobaan.findAll({ where: { pemainId: req.pemain.id } });
    const status = stat.statusLevel(shifts, perc);
    const terbaik = stat.terbaikPerShift(perc);
    const levels = shifts.map((s) => {
      const m = engine.buatMesin(s, s.mesin);
      const st = status[s.id];
      const t = terbaik.get(s.id);
      return {
        id: s.id, level: s.level, judul: s.judul, deskripsi: s.deskripsi,
        mesin: s.mesin.nama, tipe: s.mesin.tipe,
        data: {
          waktuTersedia: s.waktuTersedia, downtime: s.downtime, hentiLain: s.hentiLain,
          outputTotal: s.outputTotal, waktuSiklusIdeal: s.waktuSiklusIdeal, produkBagus: s.produkBagus,
        },
        labelHentiLain: m.labelHentiLain(),
        penjelasan: m.penjelasanKerugian(),
        terbuka: st.terbuka, dimainkan: st.dimainkan, bintang: st.bintang, skor: st.skor,
        oee: t ? t.oeeSesudah : null, // OEE hasil perbaikan terbaik pemain
      };
    });
    res.json({
      pemain: { id: req.pemain.id, nama: req.pemain.nama },
      ringkas: stat.ringkasPemain(perc, shifts.length),
      perbaikan: engine.daftarPerbaikan.map((p) => ({ kunci: p.kunci, nama: p.nama, deskripsi: p.deskripsi })),
      levels,
    });
  } catch (e) { next(e); }
});

function ringkasanAI(shift, p, simulasi, terbaik, pilihan, sebelum) {
  return {
    namaMesin: shift.mesin.nama, tipe: shift.mesin.tipe, sebelum,
    tebakan: p.tebakanOEE, pilihan: pilihan.nama, pilihanKunci: pilihan.kunci,
    dampakPilihan: r2(pilihan.dampak), terbaik: terbaik.nama, terbaikKunci: terbaik.kunci,
    dampakTerbaik: r2(terbaik.dampak), statusOEE: engine.statusOEE(sebelum.oee),
  };
}

// Kirim tebakan + perbaikan (logika sama persis dengan POST /level/:id)
router.post('/level/:id', async (req, res, next) => {
  try {
    const shift = await Shift.findByPk(req.params.id, { include: [{ model: Mesin, as: 'mesin' }] });
    if (!shift) return res.status(404).json({ error: 'Level tidak ditemukan.' });
    const shifts = await semuaShift();
    const perc = await Percobaan.findAll({ where: { pemainId: req.pemain.id } });
    if (!stat.statusLevel(shifts, perc)[shift.id].terbuka) {
      return res.status(403).json({ error: 'Level masih terkunci.' });
    }
    const tebakan = parseFloat(String(req.body.tebakan).replace(',', '.'));
    const m = engine.buatMesin(shift, shift.mesin);
    const simulasi = engine.simulasiSemua(m);
    const pilihan = simulasi.find((s) => s.kunci === req.body.perbaikan);
    if (Number.isNaN(tebakan) || tebakan < 0 || tebakan > 100 || !pilihan) {
      return res.status(400).json({ error: 'Isi tebakan OEE (0-100) dan pilih satu perbaikan.' });
    }
    const terbaik = engine.cariPerbaikanTerbaik(simulasi);
    const sebelum = m.ringkasan();
    const sesudah = pilihan.mesinBaru.ringkasan();
    const skor = engine.hitungSkor({
      tebakan, oeeAktual: sebelum.oee, dampakPilihan: pilihan.dampak, dampakTerbaik: terbaik.dampak,
    });
    const pertama = !perc.some((p) => p.shiftId === shift.id);
    const p = await Percobaan.create({
      pemainId: req.pemain.id, shiftId: shift.id, tebakanOEE: tebakan,
      perbaikan: pilihan.kunci, perbaikanTerbaik: terbaik.kunci,
      oeeSebelum: sebelum.oee, oeeSesudah: sesudah.oee, skor: skor.total, bintang: skor.bintang,
    });
    res.json({
      percobaanId: p.id, pertama, tebakan, sebelum, sesudah, skor,
      statusOEE: engine.statusOEE(sebelum.oee), worldClass: GameEngine.WORLD_CLASS,
      pilihanKunci: pilihan.kunci, terbaikKunci: terbaik.kunci,
      simulasi: simulasi.map((s) => ({ kunci: s.kunci, nama: s.nama, oeeSesudah: r2(s.oeeSesudah), dampak: r2(s.dampak) })),
    });
  } catch (e) { next(e); }
});

// Mentor AI (API AI atau cadangan berbasis aturan, sama seperti halaman hasil)
router.post('/mentor/:id', async (req, res, next) => {
  try {
    const p = await Percobaan.findByPk(req.params.id, {
      include: [{ model: Shift, as: 'shift', include: [{ model: Mesin, as: 'mesin' }] }],
    });
    if (!p || p.pemainId !== req.pemain.id) return res.status(404).json({ error: 'Hasil tidak ditemukan.' });
    const m = engine.buatMesin(p.shift, p.shift.mesin);
    const simulasi = engine.simulasiSemua(m);
    const terbaik = engine.cariPerbaikanTerbaik(simulasi);
    const pilihan = simulasi.find((s) => s.kunci === p.perbaikan);
    res.json(await mentor.mintaAnalisis(ringkasanAI(p.shift, p, simulasi, terbaik, pilihan, m.ringkasan())));
  } catch (e) { next(e); }
});

module.exports = router;
