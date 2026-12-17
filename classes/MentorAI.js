/**
 * Mentor AI: meminta analisis dan rekomendasi dari API AI (Anthropic).
 * Jika API key tidak ada atau API gagal, otomatis memakai mentor berbasis aturan.
 */
class MentorAI {
  constructor() {
    this.apiKey = process.env.ANTHROPIC_API_KEY || '';
    this.model = process.env.AI_MODEL || 'claude-sonnet-5-5';
  }

  buatPrompt(r) {
    return `Kamu adalah mentor teknik industri yang ramah. Seorang mahasiswa bermain game diagnosis OEE.
Data shift mesin "${r.namaMesin}" (${r.tipe}):
- Availability ${r.sebelum.availability}%, Performance ${r.sebelum.performance}%, Quality ${r.sebelum.quality}%, OEE ${r.sebelum.oee}%
- Tebakan pemain: ${r.tebakan}%
- Perbaikan dipilih pemain: ${r.pilihan} (dampak ${r.dampakPilihan} poin OEE)
- Perbaikan terbaik sebenarnya: ${r.terbaik} (dampak ${r.dampakTerbaik} poin OEE)
Beri feedback singkat (maksimal 120 kata, bahasa Indonesia sederhana): nilai keputusan pemain, jelaskan kenapa komponen terlemah paling layak diperbaiki, dan beri satu tips untuk level berikutnya.`;
  }

  analisisAturan(r) {
    const benar = r.pilihanKunci === r.terbaikKunci;
    const selisih = Math.abs(r.tebakan - r.sebelum.oee).toFixed(1);
    const bagian = [];
    bagian.push(`OEE mesin ${r.namaMesin} adalah ${r.sebelum.oee}% (${r.statusOEE}). Tebakanmu meleset ${selisih} poin.`);
    if (benar) {
      bagian.push(`Keputusan bagus! Memilih "${r.pilihan}" memberi dampak terbesar, yaitu +${r.dampakPilihan} poin OEE.`);
    } else {
      bagian.push(`Pilihanmu "${r.pilihan}" hanya menaikkan OEE ${r.dampakPilihan} poin, padahal "${r.terbaik}" bisa menaikkan ${r.dampakTerbaik} poin.`);
    }
    bagian.push(`Tips: bandingkan ketiga komponen (A, P, Q). Komponen dengan nilai paling rendah memberi ruang perbaikan terbesar.`);
    return bagian.join(' ');
  }

  async mintaAnalisis(ringkasan) {
    if (!this.apiKey) {
      return { sumber: 'Mentor berbasis aturan', teks: this.analisisAturan(ringkasan) };
    }
    const pengendali = new AbortController();
    const timer = setTimeout(() => pengendali.abort(), 15000);
    try {
      const res = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-api-key': this.apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: this.model,
          max_tokens: 500,
          messages: [{ role: 'user', content: this.buatPrompt(ringkasan) }],
        }),
        signal: pengendali.signal,
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data = await res.json();
      const teks = (data.content || []).filter((b) => b.type === 'text').map((b) => b.text).join('\n').trim();
      if (!teks) throw new Error('Respons kosong');
      return { sumber: 'Mentor AI (' + this.model + ')', teks };
    } catch (e) {
      return {
        sumber: 'Mentor berbasis aturan',
        teks: this.analisisAturan(ringkasan),
        catatan: 'API AI tidak dapat dihubungi (' + e.message + '), jadi dipakai mentor berbasis aturan.',
      };
    } finally {
      clearTimeout(timer);
    }
  }
}

module.exports = MentorAI;
