// GÖREVLER
// Görevler bu listedeki sırayla oynanır. Biri bitince birkaç saniye sonra sıradaki başlar; hepsi bitince
// oyuncu serbestçe dolaşır. Yeni bir görev eklemek için listenin sonuna bir { ... } bloğu daha yazın.
// Alanların anlamı src/icerik/tipler.ts dosyasında, "Gorev" başlığının altında yazar.
//
// Yerler iki türlü yazılır:
//   [x, z]           metre cinsinden bir nokta. Oyunda H tuşuna basın: yardım kartında durduğunuz yerin x ve z değeri yazar.
//   { bina: 'SFL' }  o binanın önündeki en yakın yol ya da kaldırım noktası.
import type { Gorev } from './tipler';

export const gorevler: Gorev[] = [];
