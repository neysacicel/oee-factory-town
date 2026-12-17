const { Mesin, Shift } = require('../models');
const fileIO = require('./fileIO');

/**
 * Mengisi data level dari data/levels.json.
 * timpa = true -> data level yang sudah ada ikut diperbarui (reset ke bawaan).
 */
async function seedLevel({ timpa = false } = {}) {
  if (!timpa && (await Shift.count()) > 0) return 0;
  const levels = await fileIO.bacaLevel();
  for (const l of levels) {
    const [mesin] = await Mesin.findOrCreate({ where: { nama: l.mesin }, defaults: { tipe: l.tipe } });
    const data = {
      judul: l.judul,
      deskripsi: l.deskripsi,
      mesinId: mesin.id,
      waktuTersedia: l.waktuTersedia,
      downtime: l.downtime,
      hentiLain: l.hentiLain,
      outputTotal: l.outputTotal,
      waktuSiklusIdeal: l.waktuSiklusIdeal,
      produkBagus: l.produkBagus,
    };
    const [shift, dibuat] = await Shift.findOrCreate({ where: { level: l.level }, defaults: data });
    if (!dibuat && timpa) await shift.update(data);
  }
  return levels.length;
}

module.exports = { seedLevel };
