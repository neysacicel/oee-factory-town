require('dotenv').config();
const path = require('path');
const express = require('express');
const expressLayouts = require('express-ejs-layouts');
const { sequelize, Pemain } = require('./models');
const { seedLevel } = require('./utils/seed');
const app = express();
const PORT = process.env.PORT || 3000;

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.use(expressLayouts);
app.set('layout', 'layout');
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Mengenali pemain dari cookie
app.use(async (req, res, next) => {
  try {
    const m = (req.headers.cookie || '').match(/(?:^|;\s*)pemainId=(\d+)/);
    req.pemain = m ? await Pemain.findByPk(Number(m[1])) : null;
    res.locals.pemain = req.pemain;
    res.locals.pesan = req.query.pesan || null;
    next();
  } catch (e) { next(e); }
});

app.get('/', (req, res) => res.sendFile(path.join(__dirname, 'public', 'factory-town.html')));
app.use('/api/town', require('./routes/api'));
app.use('/mesin', require('./routes/mesin'));
app.use('/shift', require('./routes/shift'));
app.use('/', require('./routes/game'));

app.use((req, res) => {
  res.status(404).render('error', { judul: '404', detail: 'Halaman tidak ditemukan.' });
});
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).render('error', { judul: 'Terjadi kesalahan', detail: err.message });
});

async function mulai() {
  await sequelize.sync();     // membuat tabel jika belum ada
  await seedLevel();          // mengisi 10 level dari data/levels.json (hanya jika kosong)
  app.listen(PORT, () => console.log(`OEE Rescue berjalan di http://localhost:${PORT}`));
}

mulai().catch((e) => {
  console.error('Gagal memulai aplikasi:', e);
  process.exit(1);
});
