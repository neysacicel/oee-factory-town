/**
 * Class induk Perbaikan. Tiap turunan meng-override terapkan() (polymorphism).
 * Semua perbaikan memakai aturan yang sama: menutup 50% dari kerugian komponen terkait.
 */
const FAKTOR = 0.5;

class Perbaikan {
  constructor(kunci, nama, deskripsi) {
    this.kunci = kunci;
    this.nama = nama;
    this.deskripsi = deskripsi;
  }

  /** Mengembalikan objek Mesin baru setelah perbaikan. */
  terapkan(mesin) {
    throw new Error('Method terapkan() harus di-override oleh class turunan.');
  }

  hitungDampak(mesin) {
    const baru = this.terapkan(mesin);
    const sebelum = mesin.hitungOEE() * 100;
    const sesudah = baru.hitungOEE() * 100;
    return {
      kunci: this.kunci,
      nama: this.nama,
      deskripsi: this.deskripsi,
      oeeSebelum: sebelum,
      oeeSesudah: sesudah,
      dampak: sesudah - sebelum,
      mesinBaru: baru,
    };
  }
}

class PerbaikanDowntime extends Perbaikan {
  constructor() {
    super('downtime', 'Kurangi Downtime', 'Waktu berhenti mesin dipangkas 50%, mesin jadi lebih lama berjalan.');
  }
  terapkan(mesin) {
    const wjLama = mesin.hitungWaktuJalan();
    const lajuAktual = wjLama > 0 ? mesin.outputTotal / wjLama : 0; // unit per menit
    const rasioBagus = mesin.outputTotal > 0 ? mesin.produkBagus / mesin.outputTotal : 0;
    const ubah = {
      downtime: mesin.downtime * (1 - FAKTOR),
      hentiLain: mesin.tipe === 'CNC' ? mesin.hentiLain * (1 - FAKTOR) : mesin.hentiLain,
    };
    const wjBaru = mesin.salin(ubah).hitungWaktuJalan();
    const outputBaru = lajuAktual * wjBaru;
    return mesin.salin({ ...ubah, outputTotal: outputBaru, produkBagus: outputBaru * rasioBagus });
  }
}

class PerbaikanKecepatan extends Perbaikan {
  constructor() {
    super('kecepatan', 'Percepat Mesin', 'Selisih antara kecepatan aktual dan kecepatan ideal ditutup 50%.');
  }
  terapkan(mesin) {
    const wj = mesin.hitungWaktuJalan();
    const outputMaks = mesin.waktuSiklusIdeal > 0 ? wj / mesin.waktuSiklusIdeal : mesin.outputTotal;
    const selisih = Math.max(0, outputMaks - mesin.outputTotal);
    const outputBaru = mesin.outputTotal + selisih * FAKTOR;
    const rasioBagus = mesin.outputTotal > 0 ? mesin.produkBagus / mesin.outputTotal : 0;
    return mesin.salin({ outputTotal: outputBaru, produkBagus: outputBaru * rasioBagus });
  }
}

class PerbaikanCacat extends Perbaikan {
  constructor() {
    super('cacat', 'Kurangi Produk Cacat', 'Jumlah produk cacat dipangkas 50%.');
  }
  terapkan(mesin) {
    const cacat = Math.max(0, mesin.outputTotal - mesin.produkBagus);
    return mesin.salin({ produkBagus: mesin.produkBagus + cacat * FAKTOR });
  }
}

module.exports = { Perbaikan, PerbaikanDowntime, PerbaikanKecepatan, PerbaikanCacat };
