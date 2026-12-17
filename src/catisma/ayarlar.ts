// Çatışma ayarları: oynanış sayıları tek yerden değiştirilir.
// Sistemler "NOVA RIFT" projesinden uyarlandı: silahlar, vuruş hissi, düşman yapay zekâsı,
// arena dalgaları, küreler, stil sayacı ve efektler.

export const CATISMA = {
  oyuncu: {
    can: 100,
    enerji: 100,
    enerjiDolum: 16,      // enerji/sn (kısa beklemeden sonra)
    dolumGecikme: 0.9,
    hasarSonrasiKoruma: 0.15,
    yaricap: 0.45,
    gogus: 1.2,           // vuruş noktası: ayaktan yükseklik (m)
  },
  // Atılma (C): kısa, hızlı kaçış; süresince hasar almaz.
  atilma: { sure: 0.22, hiz: 17, koruma: 0.3, bekleme: 0.55, enerji: 0, sarj: 2, sarjDolum: 1.6 },
  // Vuruş hissi (Doom tarzı): hitstop (kısa donma) ve kamera sarsıntısı. Süreler gerçek zaman saniyesi.
  his: {
    donmaOlcek: 0.03,
    donmaMaks: 0.14,
    yakinDonma: [0.045, 0.06] as [number, number],
    savusturmaDonma: 0.12,
    yakinSarsinti: [0.16, 0.24] as [number, number],
    uzakIsabetSarsinti: 0.04,
    oyuncuHasarSarsinti: [0.22, 0.012] as [number, number],
    agirDarbe: 20,
    oldurmeDonma: 0.05,
    // Uzak silah isabeti (mermi çeşidine göre): donma (sn), sarsıntı, isabet efekti (pixelfx) ve boyu (m), ses gücü
    isabet: {
      atis: { donma: 0.03, sarsinti: 0.07, fx: 'vurus-turuncu', boy: 1.3, ses: 0.8 },
      sacma: { donma: 0.06, sarsinti: 0.16, fx: 'vurus-turuncu', boy: 1.9, ses: 1 },
      plazma: { donma: 0.016, sarsinti: 0.035, fx: 'vurus-camgobegi', boy: 1.1, ses: 0.55 },
      sarjli: { donma: 0.1, sarsinti: 0.3, fx: 'vurus-kritik', boy: 2.8, ses: 1 },
    } as Record<string, { donma: number; sarsinti: number; fx: string; boy: number; ses: number }>,
  },
  sarsinti: { sonum: 1.7, maksAci: 0.045, maksKayma: 0.08, frekans: 22 },
  // Ölen düşmanın saçtığı can/enerji küreleri.
  kure: { deger: 5, yakinCarpan: 1.5, sendelemeCarpan: 2, miknatis: 3.4, miknatisHiz: 14, toplama: 0.9, omur: 14, enCok: 60 },
  // Seri ve stil sayacı.
  stil: { seriPenceresi: 3, enCokCarpan: 5, sonum: 4, hasarCezasi: 14 },
  // Düşman saldırganlığı: aynı anda en çok bu kadar yakın dövüşçü vurur; biri fark edince bu yarıçaptaki grup da gelir.
  yz: { enCokYakinSaldiran: 2, uyariYaricap: 30, kusatmaMenzil: 10 },
  // Bayılma: can bitince ekran kararır, oyuncu bu süreden sonra nizamiye içinde yeniden kalkar.
  bayilma: { sure: 2.6 },
  // Aynı anda sahnedeki en çok düşman (kare hızı için).
  enCokDusman: 28,
};

export const rad = (d: number) => (d * Math.PI) / 180;
