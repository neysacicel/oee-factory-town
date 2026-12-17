const { MesinCNC, MesinPacking } = require('./Mesin');
const { PerbaikanDowntime, PerbaikanKecepatan, PerbaikanCacat } = require('./Perbaikan');

const WORLD_CLASS = 85; // standar OEE kelas dunia (%)

class GameEngine {
  constructor() {
    this.daftarPerbaikan = [new PerbaikanDowntime(), new PerbaikanKecepatan(), new PerbaikanCacat()];
  }

  /** Factory: membuat objek Mesin sesuai tipe (CNC / Packing) dari baris database. */
  buatMesin(shift, mesin) {
    const data = {
      nama: mesin ? mesin.nama : 'Mesin',
      waktuTersedia: shift.waktuTersedia,
      downtime: shift.downtime,
      hentiLain: shift.hentiLain,
      outputTotal: shift.outputTotal,
      waktuSiklusIdeal: shift.waktuSiklusIdeal,
      produkBagus: shift.produkBagus,
    };
    return mesin && mesin.tipe === 'Packing' ? new MesinPacking(data) : new MesinCNC(data);
  }

  /** Simulasi ketiga perbaikan untuk satu mesin. */
  simulasiSemua(mesin) {
    return this.daftarPerbaikan.map((p) => p.hitungDampak(mesin));
  }

  /** Algoritma argmax: perbaikan dengan dampak OEE terbesar. */
  cariPerbaikanTerbaik(simulasi) {
    return simulasi.reduce((a, b) => (b.dampak > a.dampak ? b : a));
  }

  /** 100 poin jika tebakan tepat, berkurang 4 poin untuk tiap 1 poin persen selisih. */
  hitungSkorTebakan(tebakan, oeeAktual) {
    return Math.max(0, 100 - Math.abs(tebakan - oeeAktual) * 4);
  }

  /**
   * Skor level = 30% akurasi tebakan OEE + 70% efisiensi perbaikan.
   * Efisiensi = dampak perbaikan pilihan / dampak perbaikan terbaik x 100.
   */
  hitungSkor({ tebakan, oeeAktual, dampakPilihan, dampakTerbaik }) {
    const skorTebakan = this.hitungSkorTebakan(tebakan, oeeAktual);
    const efisiensi = dampakTerbaik > 0 ? Math.max(0, (dampakPilihan / dampakTerbaik) * 100) : 100;
    const total = 0.3 * skorTebakan + 0.7 * efisiensi;
    let bintang = 0;
    if (total >= 85) bintang = 3;
    else if (total >= 65) bintang = 2;
    else if (total >= 40) bintang = 1;
    const r = (x) => Math.round(x * 100) / 100;
    return { skorTebakan: r(skorTebakan), efisiensi: r(efisiensi), total: r(total), bintang };
  }

  statusOEE(oee) {
    if (oee >= WORLD_CLASS) return 'World Class';
    if (oee >= 60) return 'Rata-rata industri';
    return 'Perlu perbaikan besar';
  }
}

GameEngine.WORLD_CLASS = WORLD_CLASS;
module.exports = GameEngine;
