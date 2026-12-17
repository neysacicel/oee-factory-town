// Fungsi bantu untuk status level, rank, badge, dan leaderboard.

/** Percobaan terbaik per shift (skor tertinggi). */
function terbaikPerShift(percobaan) {
  const peta = new Map();
  for (const p of percobaan) {
    const lama = peta.get(p.shiftId);
    if (!lama || p.skor > lama.skor) peta.set(p.shiftId, p);
  }
  return peta;
}

function namaRank(persen) {
  if (persen >= 80) return 'Master OEE';
  if (persen >= 55) return 'Teknisi Senior';
  if (persen >= 25) return 'Teknisi';
  return 'Teknisi Magang';
}

function ringkasPemain(percobaan, jumlahLevel) {
  const terbaik = terbaikPerShift(percobaan);
  let totalSkor = 0;
  let totalBintang = 0;
  for (const p of terbaik.values()) {
    totalSkor += p.skor;
    totalBintang += p.bintang;
  }
  const maks = Math.max(1, jumlahLevel) * 100;
  const persen = (totalSkor / maks) * 100;

  const badge = [];
  if (percobaan.some((p) => Math.abs(p.tebakanOEE - p.oeeSebelum) <= 1)) {
    badge.push({ ikon: '🎯', nama: 'Mata Elang', info: 'Menebak OEE dengan selisih ≤ 1 poin' });
  }
  if (percobaan.filter((p) => p.perbaikan === p.perbaikanTerbaik).length >= 3) {
    badge.push({ ikon: '🔧', nama: 'Diagnosa Jitu', info: 'Memilih perbaikan terbaik minimal 3 kali' });
  }
  if (percobaan.some((p) => p.bintang === 3)) {
    badge.push({ ikon: '⭐', nama: 'Bintang Tiga', info: 'Meraih 3 bintang di satu level' });
  }
  if (jumlahLevel > 0 && terbaik.size >= jumlahLevel) {
    badge.push({ ikon: '🏭', nama: 'Penyelamat Pabrik', info: 'Menyelesaikan semua level' });
  }

  return {
    totalSkor: Math.round(totalSkor * 100) / 100,
    totalBintang,
    levelSelesai: terbaik.size,
    rank: namaRank(persen),
    badge,
  };
}

/** Status tiap level: terbuka/terkunci, bintang, skor terbaik. */
function statusLevel(shifts, percobaan) {
  const terbaik = terbaikPerShift(percobaan);
  const status = {};
  shifts.forEach((s, i) => {
    const t = terbaik.get(s.id);
    const sebelumnya = i === 0 ? true : terbaik.has(shifts[i - 1].id);
    status[s.id] = {
      terbuka: sebelumnya,
      dimainkan: !!t,
      bintang: t ? t.bintang : 0,
      skor: t ? t.skor : 0,
    };
  });
  return status;
}

async function leaderboard(Pemain, Percobaan, jumlahLevel) {
  const semua = await Pemain.findAll({ include: [{ model: Percobaan, as: 'percobaan' }] });
  return semua
    .map((p) => ({ nama: p.nama, ...ringkasPemain(p.percobaan, jumlahLevel) }))
    .filter((p) => p.levelSelesai > 0)
    .sort((a, b) => b.totalSkor - a.totalSkor);
}

module.exports = { terbaikPerShift, ringkasPemain, statusLevel, leaderboard, namaRank };
