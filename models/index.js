const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Mesin = sequelize.define('Mesin', {
  nama: { type: DataTypes.STRING, allowNull: false, unique: true },
  tipe: { type: DataTypes.ENUM('CNC', 'Packing'), allowNull: false, defaultValue: 'CNC' },
});

const Shift = sequelize.define('Shift', {
  level: { type: DataTypes.INTEGER, allowNull: false, unique: true },
  judul: { type: DataTypes.STRING, allowNull: false },
  deskripsi: { type: DataTypes.TEXT, defaultValue: '' },
  waktuTersedia: { type: DataTypes.FLOAT, allowNull: false },
  downtime: { type: DataTypes.FLOAT, allowNull: false },
  hentiLain: { type: DataTypes.FLOAT, allowNull: false, defaultValue: 0 },
  outputTotal: { type: DataTypes.FLOAT, allowNull: false },
  waktuSiklusIdeal: { type: DataTypes.FLOAT, allowNull: false },
  produkBagus: { type: DataTypes.FLOAT, allowNull: false },
});

const Pemain = sequelize.define('Pemain', {
  nama: { type: DataTypes.STRING, allowNull: false, unique: true },
});

const Percobaan = sequelize.define('Percobaan', {
  tebakanOEE: { type: DataTypes.FLOAT, allowNull: false },
  perbaikan: { type: DataTypes.STRING, allowNull: false },
  perbaikanTerbaik: { type: DataTypes.STRING, allowNull: false },
  oeeSebelum: { type: DataTypes.FLOAT, allowNull: false },
  oeeSesudah: { type: DataTypes.FLOAT, allowNull: false },
  skor: { type: DataTypes.FLOAT, allowNull: false },
  bintang: { type: DataTypes.INTEGER, allowNull: false, defaultValue: 0 },
});

// Relasi (one-to-many)
Mesin.hasMany(Shift, { foreignKey: 'mesinId', as: 'shifts', onDelete: 'CASCADE' });
Shift.belongsTo(Mesin, { foreignKey: 'mesinId', as: 'mesin' });

Shift.hasMany(Percobaan, { foreignKey: 'shiftId', as: 'percobaan', onDelete: 'CASCADE' });
Percobaan.belongsTo(Shift, { foreignKey: 'shiftId', as: 'shift' });

Pemain.hasMany(Percobaan, { foreignKey: 'pemainId', as: 'percobaan', onDelete: 'CASCADE' });
Percobaan.belongsTo(Pemain, { foreignKey: 'pemainId', as: 'pemain' });

module.exports = { sequelize, Mesin, Shift, Pemain, Percobaan };
