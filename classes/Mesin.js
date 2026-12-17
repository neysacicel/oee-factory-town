/**
 * Class induk Mesin.
 * Menyimpan data satu shift dan menghitung komponen OEE.
 *   Availability = waktu jalan / waktu tersedia
 *   Performance  = (output x waktu siklus ideal) / waktu jalan   (maks 100%)
 *   Quality      = produk bagus / output total
 *   OEE          = Availability x Performance x Quality
 */
class Mesin {
  constructor(data = {}) {
    this.nama = data.nama || 'Mesin';
    this.waktuTersedia = Number(data.waktuTersedia) || 0;
    this.downtime = Number(data.downtime) || 0;
    this.hentiLain = Number(data.hentiLain) || 0;
    this.outputTotal = Number(data.outputTotal) || 0;
    this.waktuSiklusIdeal = Number(data.waktuSiklusIdeal) || 0;
    this.produkBagus = Number(data.produkBagus) || 0;
  }

  get tipe() { return 'Umum'; }

  // Method yang di-override oleh class turunan (polymorphism)
  labelHentiLain() { return 'Henti lain (menit)'; }
  penjelasanKerugian() { return 'Kerugian mesin umum.'; }
  totalHenti() { return this.downtime; }

  hitungWaktuJalan() {
    return Math.max(0, this.waktuTersedia - this.totalHenti());
  }

  hitungAvailability() {
    if (this.waktuTersedia <= 0) return 0;
    return this.hitungWaktuJalan() / this.waktuTersedia;
  }

  hitungPerformance() {
    const wj = this.hitungWaktuJalan();
    if (wj <= 0) return 0;
    return Math.min(1, (this.outputTotal * this.waktuSiklusIdeal) / wj);
  }

  hitungQuality() {
    if (this.outputTotal <= 0) return 0;
    return Math.min(1, this.produkBagus / this.outputTotal);
  }

  hitungOEE() {
    return this.hitungAvailability() * this.hitungPerformance() * this.hitungQuality();
  }

  /** Mengembalikan komponen dengan nilai terendah. */
  komponenTerlemah() {
    const k = [
      { kunci: 'availability', nilai: this.hitungAvailability() },
      { kunci: 'performance', nilai: this.hitungPerformance() },
      { kunci: 'quality', nilai: this.hitungQuality() },
    ];
    return k.reduce((a, b) => (b.nilai < a.nilai ? b : a));
  }

  /** Ringkasan dalam persen (0-100). */
  ringkasan() {
    const r = (x) => Math.round(x * 10000) / 100;
    return {
      availability: r(this.hitungAvailability()),
      performance: r(this.hitungPerformance()),
      quality: r(this.hitungQuality()),
      oee: r(this.hitungOEE()),
    };
  }

  /** Membuat salinan mesin (tipe class sama) dengan sebagian data diubah. */
  salin(ubah = {}) {
    return new this.constructor({
      nama: this.nama,
      waktuTersedia: this.waktuTersedia,
      downtime: this.downtime,
      hentiLain: this.hentiLain,
      outputTotal: this.outputTotal,
      waktuSiklusIdeal: this.waktuSiklusIdeal,
      produkBagus: this.produkBagus,
      ...ubah,
    });
  }
}

/** Mesin CNC: waktu setup/ganti tool dihitung sebagai kerugian Availability. */
class MesinCNC extends Mesin {
  get tipe() { return 'CNC'; }
  labelHentiLain() { return 'Waktu setup & ganti tool (menit)'; }
  totalHenti() { return this.downtime + this.hentiLain; }
  penjelasanKerugian() {
    return `Total henti ${this.totalHenti()} menit (breakdown ${this.downtime} + setup ${this.hentiLain}) mengurangi Availability.`;
  }
}

/** Mesin Packing: berhenti kecil (minor stop) menurunkan Performance, bukan Availability. */
class MesinPacking extends Mesin {
  get tipe() { return 'Packing'; }
  labelHentiLain() { return 'Berhenti kecil / minor stop (menit)'; }
  totalHenti() { return this.downtime; }
  penjelasanKerugian() {
    return `Downtime ${this.downtime} menit mengurangi Availability, sedangkan ${this.hentiLain} menit berhenti kecil sudah tercermin dalam turunnya Performance.`;
  }
}

module.exports = { Mesin, MesinCNC, MesinPacking };
