// CRUD lengkap untuk model Shift (data level permainan)
const express = require('express');
const router = express.Router();
const { Mesin, Shift } = require('../models');

const kolomAngka = ['level', 'waktuTersedia', 'downtime', 'hentiLain', 'outputTotal', 'waktuSiklusIdeal', 'produkBagus'];

function ambilData(body) {
  const d = { judul: (body.judul || '').trim(), deskripsi: (body.deskripsi || '').trim(), mesinId: Number(body.mesinId) };
  kolomAngka.forEach((k) => { d[k] = parseFloat(String(body[k]).replace(',', '.')); });
  return d;
}

function validasi(d) {
  if (!d.judul) return 'Judul wajib diisi.';
  if (kolomAngka.some((k) => Number.isNaN(d[k]))) return 'Semua kolom angka wajib diisi dengan angka.';
  if (d.waktuTersedia <= 0 || d.waktuSiklusIdeal <= 0) return 'Waktu tersedia dan waktu siklus harus lebih dari 0.';
  if (d.downtime < 0 || d.hentiLain < 0) return 'Waktu henti tidak boleh negatif.';
  if (d.downtime + d.hentiLain > d.waktuTersedia) return 'Total waktu henti melebihi waktu tersedia.';
  if (d.produkBagus > d.outputTotal) return 'Produk bagus tidak boleh lebih banyak dari output total.';
  if (d.outputTotal < 0 || d.produkBagus < 0) return 'Output tidak boleh negatif.';
  return null;
}

const tampilForm = async (res, shift, aksi, judul, error) =>
  res.render('shift/form', { shift, aksi, judul, error, daftarMesin: await Mesin.findAll({ order: [['nama', 'ASC']] }) });

router.get('/', async (req, res, next) => {
  try {
    const shifts = await Shift.findAll({ include: [{ model: Mesin, as: 'mesin' }], order: [['level', 'ASC']] });
    res.render('shift/index', { shifts });
  } catch (e) { next(e); }
});

router.get('/baru', async (req, res, next) => {
  try {
    const terakhir = (await Shift.max('level')) || 0;
    await tampilForm(res, { level: terakhir + 1, judul: '', deskripsi: '', waktuTersedia: 480, downtime: 0, hentiLain: 0,
      outputTotal: 0, waktuSiklusIdeal: 1, produkBagus: 0 }, '/shift', 'Tambah Shift', null);
  } catch (e) { next(e); }
});

router.post('/', async (req, res, next) => {
  try {
    const d = ambilData(req.body);
    const err = validasi(d);
    if (err) return tampilForm(res, d, '/shift', 'Tambah Shift', err);
    try {
      await Shift.create(d);
      res.redirect('/shift?pesan=' + encodeURIComponent('Shift ditambahkan.'));
    } catch (e) {
      await tampilForm(res, d, '/shift', 'Tambah Shift', 'Gagal menyimpan (nomor level mungkin sudah dipakai): ' + e.message);
    }
  } catch (e) { next(e); }
});

router.get('/:id/ubah', async (req, res, next) => {
  try {
    const shift = await Shift.findByPk(req.params.id);
    if (!shift) return res.redirect('/shift?pesan=' + encodeURIComponent('Shift tidak ditemukan.'));
    await tampilForm(res, shift, `/shift/${shift.id}`, 'Ubah Shift', null);
  } catch (e) { next(e); }
});

router.post('/:id', async (req, res, next) => {
  try {
    const shift = await Shift.findByPk(req.params.id);
    if (!shift) return res.redirect('/shift?pesan=' + encodeURIComponent('Shift tidak ditemukan.'));
    const d = ambilData(req.body);
    const err = validasi(d);
    if (err) return tampilForm(res, d, `/shift/${shift.id}`, 'Ubah Shift', err);
    try {
      await shift.update(d);
      res.redirect('/shift?pesan=' + encodeURIComponent('Shift diperbarui.'));
    } catch (e) {
      await tampilForm(res, d, `/shift/${shift.id}`, 'Ubah Shift', 'Gagal menyimpan: ' + e.message);
    }
  } catch (e) { next(e); }
});

router.post('/:id/hapus', async (req, res, next) => {
  try {
    const shift = await Shift.findByPk(req.params.id);
    if (shift) await shift.destroy();
    res.redirect('/shift?pesan=' + encodeURIComponent('Shift dihapus.'));
  } catch (e) { next(e); }
});

module.exports = router;
