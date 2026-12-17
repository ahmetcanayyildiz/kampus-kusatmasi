// src/icerik/ klasöründeki dosyaların biçimleri. Oyunu genişletirken çoğunlukla yalnızca bu klasördeki
// listelere yeni satırlar eklersiniz; bu dosya her satırda hangi alanların olduğunu anlatır.

/**
 * Kampüsteki bir yer. İki türlü yazılır:
 * - `[x, z]`: metre cinsinden nokta. x doğuya, z güneye doğru büyür; (0, 0) kampüsün ortasıdır.
 *   Oyunda H tuşuna basın: yardım kartının altında o an durduğunuz yerin x ve z değeri yazar.
 * - `{ bina: 'SFL' }`: o binanın önündeki en yakın yol ya da kaldırım noktası.
 *   Bina etiketlerinin listesi AGENTS.md dosyasındadır (LMF, DMF, AMF, DK, SFL, KAFE, YEMEK, SPOR SALONU...).
 */
export type Yer = [number, number] | { bina: string };

/** Bir görev. Görevler listedeki sırayla oynanır. */
export interface Gorev {
  /** Görevin adı. Afişlerde büyük harfle yazılır. */
  ad: string;
  /**
   * Görevin başladığı yer: orada sarı bir halka çıkar, oyuncu halkaya girince görev başlar.
   * Yazmazsanız görev, bir önceki görev bittikten birkaç saniye sonra kendiliğinden başlar.
   */
  baslangic?: Yer;
  /** Halkaya giderken görev kutusunda yazan cümle. Yazmazsanız: "Sarı halkaya yürü". */
  baslangicYazisi?: string;
  /** Görev başlarken ekranın ortasında çıkan afişin alt satırı. */
  afis: string;
  /** Yolda uğranacak bir yer (isteğe bağlı). Örnek: önce kafeden kahve al, sonra hedefe götür. */
  ugrak?: {
    yer: Yer;
    /** Uğrak yerine giderken görev kutusunda yazan cümle */
    yazi: string;
    /** Uğrak yerine varınca çıkan afişin başlığı ve alt satırı */
    afis: string;
    afisAlt?: string;
    /** Uğraktan sonra oyuncunun başının üstünde taşınan şey. Şimdilik yalnızca 'kahve'. */
    tasinan?: 'kahve';
  };
  /** Görevin bittiği yer: orada ışık huzmesi yanar. */
  hedef: Yer;
  /** Hedefe giderken görev kutusunda yazan cümle. Yazmazsanız: "Işık huzmesine git". */
  hedefYazisi?: string;
  /** Süre sınırı, saniye. Yazmazsanız sınır yoktur. */
  sure?: number;
}

/** Konuşan bir öğrenci. Yolu tek noktaysa orada durur; birden çok noktaysa noktalar arasında gidip gelir. */
export interface Kisi {
  /** Konuşma kutusunda görünen ad */
  ad: string;
  /** Karakter modeli: 'female-a' ile 'female-f' arası ya da 'male-a' ile 'male-f' arası (public/varliklar/karakter/) */
  model: string;
  /** Yürüdüğü noktalar, [x, z] */
  yol: [number, number][];
  /** Oyuncu yanına gelince söylediği cümle */
  soz: string;
}

/** Kendi görselinizle bir afiş panosu. Görsel public/ogrenci/ klasöründe durur. */
export interface Afis {
  /** public/ogrenci/ içindeki dosyanın adı, örneğin 'afisim.png' (png, jpg ya da webp) */
  resim: string;
  /** Panonun durduğu yer, [x, z] */
  yer: [number, number];
  /** Afişin yüzünün baktığı yön, derece: 0 kuzey, 90 doğu, 180 güney, 270 batı */
  yon: number;
  /** Afişin genişliği, metre. Yüksekliği görselin en-boy oranından hesaplanır. */
  genislik: number;
}

/** OpenStreetMap'te olmayan, sizin eklediğiniz bir bina. */
export interface YeniBina {
  /** Ekranda, radarda ve tabelada görünen ad */
  ad: string;
  /** Kısa etiket (büyük harf), görevlerde { bina: '...' } ile bu etiketi kullanırsınız */
  etiket: string;
  /** Binanın ortası, [x, z] */
  merkez: [number, number];
  /** Doğu-batı ve kuzey-güney ölçüsü, metre (döndürmeden önce) */
  en: number;
  boy: number;
  /** Döndürme açısı, derece (isteğe bağlı) */
  aci?: number;
  /** Kat sayısı */
  kat: number;
  /** Görünüş: binalar.json içindeki "gorunumler" adlarından biri: akademik, dk, yurt, turuncu, mavi, bordo, lojman, sosyal, kafe, spor, diger */
  gorunum: string;
  /** Harita ve radardaki rengi, örneğin '#e6dcc6' (isteğe bağlı) */
  renk?: string;
}

/** Çatışmadaki düşman türleri (ayrıntıları src/catisma/dusmanTipleri.ts dosyasında). */
export type DusmanTuru = 'kosucu' | 'goz' | 'titan' | 'muhafiz' | 'bocek' | 'dron' | 'guvenlikci' | 'cimci' | 'otomat';

/**
 * Bir arena (src/icerik/catismalar.ts). Oyuncu `tetik` yarıçapına girince enerji duvarı arenayı kapatır,
 * düşmanlar dalga dalga ışınla iner; son dalga yenilince duvar kalkar ve ödül küreleri düşer.
 */
export interface Arena {
  /** Arenanın adı: başlarken ve biterken afişte yazar. */
  ad: string;
  /** Arenanın ortası. Açık bir alan seçin (otopark, saha, meydan). */
  yer: Yer;
  /** Duvarın yarıçapı (metre). Varsayılan 20. */
  yaricap?: number;
  /** Oyuncu ortaya bu kadar yaklaşınca arena başlar (metre). Varsayılan yaricap - 4. */
  tetik?: number;
  /** Dalgalar sırayla gelir; her dalga bir tür → sayı listesidir. Örnek: [{ kosucu: 4 }, { kosucu: 3, goz: 2 }] */
  dalgalar: Partial<Record<DusmanTuru, number>>[];
  /** Arena bitince düşen can ve enerji (küre olarak). */
  odul?: { can?: number; enerji?: number };
}

/** Ana görevdeki bir enerji kaynağı: çevresindeki dalgalar yenilince kalkanı düşer, oyuncu onu kırar. */
export interface EnerjiKaynagi {
  ad: string;
  yer: Yer;
  /** Enerji duvarının yarıçapı (metre) */
  yaricap: number;
  /** Kaynağın dayanıklılığı */
  can: number;
  /** Kaynağa giderken görev kutusunda yazan cümle */
  yazi: string;
  dalgalar: Partial<Record<DusmanTuru, number>>[];
  odul?: { can?: number; enerji?: number };
  /** Hocanın mesajları: kaynağın yanına varınca (isteğe bağlı) ve kaynak kırılınca */
  varinca?: string;
  kirilinca: string;
}

/** "Okulu Kurtar" ana görevi (src/icerik/okuluKurtar.ts). */
export interface KurtarmaGorevi {
  ad: string;
  /** Mesajları gönderen kişi */
  hoca: string;
  ilkMesaj: string;
  kaynaklar: EnerjiKaynagi[];
  mekikYazisi: string;
  komutan: {
    ad: string; can: number; kalkan: number;
    /** Saldırılarının hasar çarpanı */
    hasar: number;
    cagri: number; yazi: string; yazi2: string; ikinciAsama: string;
  };
  sonMesaj: string;
  tersKose: string;
  /** [kod, ders adı, AKTS, harf notu] */
  transkript: [string, string, number, string][];
  damga: string;
  kapanis: [string, string];
}

/** Kampüste dolaşan düşman grubu. Oyuncu yaklaşınca fark eder; yenilen grup bir süre sonra yeniden çıkar. */
export interface Devriye {
  tur: DusmanTuru;
  sayi: number;
  yer: Yer;
}
