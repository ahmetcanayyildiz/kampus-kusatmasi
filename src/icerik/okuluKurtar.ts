// OKULU KURTAR: hikâyenin ana görevi (yaklaşık 5 dakika)
// Mekik inip silahlar gelince başlar. Akış: hocanın mesajı → üç enerji kaynağı → mekiğin içi → komutan → kapanış.
// Mesajları, dalgaları, canları ve transkripti buradan değiştirin; oyun motoruna dokunmanız gerekmez.
// Alanların anlamı src/icerik/tipler.ts dosyasında "KurtarmaGorevi" başlığının altında yazar.
//
// "Şahin Hoca" gerçek bir hocadır ve adının kullanılmasına izin vermiştir. Yüzü, soyadı ya da fotoğrafı eklenmez.
import type { KurtarmaGorevi } from './tipler';

export const okuluKurtar: KurtarmaGorevi = {
  ad: 'Okulu Kurtar',
  hoca: 'Şahin Hoca',
  ilkMesaj: 'Evlat, okulu kurtarman gerekiyor. Başarırsan seni bütün derslerden geçireceğim.',

  // Mekiği koruyan üç enerji kaynağı, sırayla
  kaynaklar: [
    {
      ad: 'DMF Önü', yer: [-15, 45], yaricap: 16, can: 260,
      yazi: 'DMF’nin yanındaki enerji kaynağını yok et.',
      dalgalar: [{ kosucu: 3 }, { cimci: 3, kosucu: 1 }],
      odul: { can: 30, enerji: 40 },
      kirilinca: 'Güzel. Bunu vize yerine sayıyorum.',
    },
    {
      ad: 'Otopark', yer: [140, 8], yaricap: 22, can: 300,
      yazi: 'Otoparktaki enerji kaynağını yok et.',
      varinca: 'Otoparkta yer bulduysan zaten mucize. Devam et.',
      dalgalar: [{ dron: 2, cimci: 3 }, { guvenlikci: 2, bocek: 3 }],
      odul: { can: 40, enerji: 40 },
      kirilinca: 'İki oldu. Çan eğrisi senden yana.',
    },
    {
      ad: 'Yurt Avlusu', yer: [65, 176], yaricap: 20, can: 340,
      yazi: 'Yurt avlusundaki son kaynağı yok et.',
      varinca: 'Yurttakileri uyandırma. Gerçi final haftası, kimse uyumuyor.',
      dalgalar: [{ otomat: 1, kosucu: 3 }, { goz: 2, muhafiz: 1, bocek: 2 }],
      odul: { can: 50, enerji: 50 },
      kirilinca: 'Kalkan indi! Mekiğe gir. Geç kalanı yok yazarım, ona göre.',
    },
  ],
  mekikYazisi: 'Mekiğin kalkanı indi. Arkasındaki ışıklı rampadan içeri gir.',

  komutan: {
    ad: 'Komutan Zevrak',
    can: 1500,          // iki aşamanın toplamı; ikinci aşama can yarıya inince başlar
    kalkan: 180,        // birinci aşamadaki enerji kalkanı
    hasar: 0.7,         // saldırılarının çarpanı: 0.5 kolay, 1 zor; her bayılmada kendiliğinden biraz azalır
    cagri: 2,           // ikinci aşamada her çağrıda gelen koşucu sayısı (iki kez çağırır)
    yazi: 'Komutanı yen. Kalkanını arkadan vurarak ya da savuşturarak kır.',
    yazi2: 'Zırhı parçalandı! Yer dalgasının üstünden zıpla.',
    ikinciAsama: 'Bu da bütünlemeye kaldı evlat, bitir şunu!',
  },

  sonMesaj: 'Aferin evlat, bütün derslerden geçtin.',
  tersKose: 'Yalnız devamsızlıktan kalmışsın, yaz okulunda görüşürüz.',
  // [kod, ders, AKTS, harf notu]: ders kodları ve AKTS'ler hayalidir. Final sahnesinin süresi 6 satıra göre ayarlı;
  // ders adı yaklaşık 30 harfi geçerse kartta ikinci satıra kayar.
  transkript: [
    ['BİL 101', 'Programlamaya Giriş', 6, 'AA'],
    ['BİL 102', 'C ile Programlama', 6, 'AA'],
    ['BİL 201', 'Java ile Programlama', 6, 'AA'],
    ['BİL 203', 'Veri Yapıları ve Algoritmalar', 7, 'AA'],
    ['BİL 305', 'Veritabanı Sistemleri', 5, 'AA'],
    ['BİL 499', 'Bitirme Projesi', 8, 'AA'],
  ],
  damga: 'DEVAMSIZ',
  kapanis: ['KAMPÜS KURTARILDI.', 'DÖNEM KURTARILAMADI.'],
};
