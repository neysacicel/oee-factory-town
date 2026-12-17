// CRUD lengkap untuk model Mesin
const express = require('express');
const router = express.Router();
const { Mesin, Shift } = require('../models');

router.get('/', async (req, res, next) => {
  try {
    const mesin = await Mesin.findAll({ include: [{ model: Shift, as: 'shifts' }], order: [['id', 'ASC']] });
    res.render('mesin/index', { mesin });
  } catch (e) { next(e); }
});

router.get('/baru', (req, res) => {
  res.render('mesin/form', { mesin: { nama: '', tipe: 'CNC' }, aksi: '/mesin', judul: 'Tambah Mesin', error: null });
});

router.post('/', async (req, res, next) => {
  try {
    await Mesin.create({ nama: (req.body.nama || '').trim(), tipe: req.body.tipe });
    res.redirect('/mesin?pesan=' + encodeURIComponent('Mesin ditambahkan.'));
  } catch (e) {
    res.render('mesin/form', {
      mesin: { nama: req.body.nama, tipe: req.body.tipe }, aksi: '/mesin', judul: 'Tambah Mesin',
      error: 'Gagal menyimpan: ' + (e.errors ? e.errors.map((x) => x.message).join(', ') : e.message),
    });
  }
});

router.get('/:id/ubah', async (req, res, next) => {
  try {
    const mesin = await Mesin.findByPk(req.params.id);
    if (!mesin) return res.redirect('/mesin?pesan=' + encodeURIComponent('Mesin tidak ditemukan.'));
    res.render('mesin/form', { mesin, aksi: `/mesin/${mesin.id}`, judul: 'Ubah Mesin', error: null });
  } catch (e) { next(e); }
});

router.post('/:id', async (req, res, next) => {
  try {
    const mesin = await Mesin.findByPk(req.params.id);
    if (!mesin) return res.redirect('/mesin?pesan=' + encodeURIComponent('Mesin tidak ditemukan.'));
    try {
      await mesin.update({ nama: (req.body.nama || '').trim(), tipe: req.body.tipe });
      res.redirect('/mesin?pesan=' + encodeURIComponent('Mesin diperbarui.'));
    } catch (e) {
      res.render('mesin/form', {
        mesin: { id: mesin.id, nama: req.body.nama, tipe: req.body.tipe }, aksi: `/mesin/${mesin.id}`, judul: 'Ubah Mesin',
        error: 'Gagal menyimpan: ' + (e.errors ? e.errors.map((x) => x.message).join(', ') : e.message),
      });
    }
  } catch (e) { next(e); }
});

router.post('/:id/hapus', async (req, res, next) => {
  try {
    const mesin = await Mesin.findByPk(req.params.id);
    if (mesin) await mesin.destroy();
    res.redirect('/mesin?pesan=' + encodeURIComponent('Mesin dihapus (beserta shift terkait).'));
  } catch (e) { next(e); }
});

module.exports = router;
