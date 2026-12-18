// Oyun durumu: arayüz için zustand, her karede değişenler için düz nesne
import { create } from 'zustand';
import { baslangic } from './veri';
import { yuk } from './arazi';

export type Faz = 'baslik' | 'gecis' | 'oyun' | 'inis';
export type GorevDurum = 'bekliyor' | 'suruyor' | 'tamam' | 'basarisiz';

/** Grafik kalitesi. Laboratuvar bilgisayarları için oyun "Düşük" ayarla başlar; G tuşu bir üst ayara geçer.
 *  Kare hızı düşerse oyun ayarı kendisi bir basamak indirir (src/oyun/otomatikGrafik.ts); en alttaki "En düşük" gölgesizdir.
 *  golge: gölge haritasının boyu (0: gölge yok). dusmanGolgesi: düşmanlar gölge haritasına çizilir mi (yoksa yuvarlak taban gölgesi). */
export type Grafik = 'enDusuk' | 'dusuk' | 'normal' | 'yuksek';
export const GRAFIK: Record<Grafik, { ad: string; aciklama: string; dpr: number | [number, number]; golge: number; dusmanGolgesi: boolean; sonraki: Grafik; alti: Grafik | null }> = {
  enDusuk: { ad: 'EN DÜŞÜK', aciklama: 'Zayıf bilgisayarlar için: gölgesiz, en düşük çözünürlük', dpr: 0.6, golge: 0, dusmanGolgesi: false, sonraki: 'dusuk', alti: null },
  dusuk: { ad: 'DÜŞÜK', aciklama: 'Hızlı: düşük çözünürlük, yumuşak gölgeler', dpr: 0.75, golge: 1024, dusmanGolgesi: false, sonraki: 'normal', alti: 'enDusuk' },
  normal: { ad: 'NORMAL', aciklama: 'Tam çözünürlük', dpr: 1, golge: 2048, dusmanGolgesi: true, sonraki: 'yuksek', alti: 'dusuk' },
  yuksek: { ad: 'YÜKSEK', aciklama: 'Keskin ekranlarda tam çözünürlük, keskin gölgeler', dpr: [1, 2], golge: 4096, dusmanGolgesi: true, sonraki: 'enDusuk', alti: 'normal' },
};
const GRAFIK_ANAHTAR = 'sile-hikayeleri-grafik';
const ilkGrafik = (): Grafik => {
  try { const g = localStorage.getItem(GRAFIK_ANAHTAR); if (g === 'enDusuk' || g === 'dusuk' || g === 'normal' || g === 'yuksek') return g; } catch { /* gizli pencere */ }
  return 'dusuk';
};
export const grafikKaydet = (g: Grafik) => { try { localStorage.setItem(GRAFIK_ANAHTAR, g); } catch { /* gizli pencere */ } };

interface Arayuz {
  faz: Faz;
  gezi: boolean;
  /** Hayatta Kal modu (src/catisma/hayattaKal.ts): spor sahasında sonsuz dalgalar */
  hayattaKal: boolean;
  gece: boolean;
  foto: boolean;
  buyukHarita: boolean;
  yardim: boolean;
  /** Esc ile duraklatıldı (src/arayuz/Duraklat.tsx) */
  durdu: boolean;
  nasil: boolean;
  katkilar: boolean;
  /** Oyundaki telefon elde: nizamiyede görevliye gösteriliyor (src/oyun/telefonGecis.ts) */
  telefon: boolean;
  qrYakin: boolean;
  qrOnayli: boolean;
  nizamiyedenGecti: boolean;
  grafik: Grafik;
  gorevNo: number; // Görev sırası 1'den başlar.
  gorevDurum: GorevDurum;
  gorevAsama: number;
  kalan: number;
  afis: null | { ust: string; baslik: string; alt?: string; tur: 'basla' | 'tamam' | 'basarisiz' | 'bilgi'; n: number };
  ipucu: string;
  kart: null | { ad: string; foto?: string };
  /** yanına gelinen kişinin sözü; ekranın altındaki konuşma kutusunda çıkar */
  konusma: null | { ad: string; soz: string };
  ayarla: (p: Partial<Arayuz>) => void;
  afisGoster: (a: Omit<NonNullable<Arayuz['afis']>, 'n'>, sure?: number) => void;
}

let afisSayac = 0;
let afisZaman: ReturnType<typeof setTimeout> | undefined;
export const useArayuz = create<Arayuz>((set) => ({
  faz: 'baslik', gece: false, foto: false, buyukHarita: false, yardim: false, durdu: false, nasil: false, katkilar: false, grafik: ilkGrafik(),
  gezi: false, hayattaKal: false, telefon: false, qrYakin: false, qrOnayli: false, nizamiyedenGecti: false,
  gorevNo: 1, gorevDurum: 'bekliyor', gorevAsama: 0, kalan: 0, afis: null, ipucu: '', kart: null, konusma: null,
  ayarla: (p) => set(p),
  afisGoster: (a, sure = 4200) => {
    const n = ++afisSayac;
    set({ afis: { ...a, n } });
    clearTimeout(afisZaman);
    afisZaman = setTimeout(() => set((s) => (s.afis?.n === n ? { afis: null } : {})), sure);
  },
}));

/** Her karede değişen, React'e bağlı olmayan durum */
export const oyun = {
  oyuncu: { x: baslangic.x, y: 0, zy: yuk(baslangic.x, baslangic.z), z: baslangic.z, vy: 0, yon: baslangic.yon, hiz: 0, yerde: true, anim: 'idle' as string, gorunur: false },
  kamera: { yaw: baslangic.yon, pitch: 0, zemin: yuk(baslangic.x, baslangic.z) },
  hedef: null as null | { x: number; z: number },
  fps: 0,
  kareMs: 0,
  zaman: 0,
  gecisT: 0,
  acilDurumYasi: -1,
  bariyerAcisi: 0,
};
export type Oyun = typeof oyun;
