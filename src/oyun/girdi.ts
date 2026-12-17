// Klavye ve fare girdisi
import { useArayuz } from '../durum';
const basili = new Set<string>();
const birKez = new Set<string>();
export const fare = { dx: 0, dy: 0 };
// Fare tuşları (çatışma): yalnızca fare kilitliyken (oyun içinde bakarken) sayılır; ilk tık yalnızca kilitler.
const fareBasili = new Set<number>();
const fareBirKez = new Set<number>();
export const fareTus = (t: number) => fareBasili.has(t);
/** Bu karede basıldı mı (tüketir). 0 sol, 2 sağ */
export const fareBasildi = (t: number) => fareBirKez.delete(t);

export const tus = (kod: string, diger?: string) => basili.has(kod) || (diger !== undefined && basili.has(diger));
/** Bu karede basıldı mı (tüketir) */
export const basildi = (kod: string) => birKez.delete(kod);
// Asansör aynı basışı yürümeye de aktarmasın. Tekrar eden keydown'lar da yutulur.
const katTuslari = new Set<string>();
export function katTusu(kod:string){
  if(basili.has(kod))katTuslari.add(kod);
  basili.delete(kod);
}
export const herhangiTus = { sayac: 0 };

let kuruldu = false;
/** bilerek: kilidi oyun açtı (harita, final); değilse oyuncu Esc'ye basmıştır */
export const kilit = { bilerek: false, tuval: null as HTMLElement | null };
export function girdiKur(tuval: HTMLElement) {
  if (kuruldu) return;
  kuruldu = true;
  kilit.tuval = tuval;
  const oyunTuslari = new Set(['KeyT','Backspace','KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'ShiftLeft', 'ShiftRight', 'KeyM', 'KeyN', 'KeyP', 'KeyH', 'KeyG', 'KeyR', 'KeyE',
    // çatışma: 1-4 silah, Q sonraki silah, F saldırı, V blok / ikincil atış, C atılma (E bitirici)
    'Digit1', 'Digit2', 'Digit3', 'Digit4', 'KeyQ', 'KeyF', 'KeyV', 'KeyC']);
  const odakta = () => {
    const { faz, buyukHarita, durdu } = useArayuz.getState();
    return faz === 'oyun' && !buyukHarita && !durdu;
  };
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || !oyunTuslari.has(e.code)) return;
    if (!odakta() || e.target instanceof HTMLButtonElement) return;
    e.preventDefault();
    if(katTuslari.has(e.code))return;
    if (!e.repeat) { birKez.add(e.code); herhangiTus.sayac++; }
    basili.add(e.code);
  });
  window.addEventListener('keyup', (e) => { basili.delete(e.code);katTuslari.delete(e.code); });
  let surukle = false;
  const dur = () => { katTuslari.clear(); surukle = false; girdiTemizle(); };
  window.addEventListener('blur', dur);
  document.addEventListener('visibilitychange', dur);
  document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement) fareBasili.clear(); });
  tuval.addEventListener('contextmenu', (e) => e.preventDefault());
  tuval.addEventListener('mousedown', (e) => {
    if (!odakta()) return;
    if (document.pointerLockElement === tuval) { fareBasili.add(e.button); fareBirKez.add(e.button); }
    if (e.button !== 0) return;
    surukle = true;
    if (document.pointerLockElement !== tuval) tuval.requestPointerLock?.()?.catch?.(() => {});
  });
  window.addEventListener('mouseup', (e) => { surukle = false; fareBasili.delete(e.button); });
  window.addEventListener('mousemove', (e) => {
    if (odakta() && (document.pointerLockElement === tuval || surukle)) {
      fare.dx += e.movementX; fare.dy += e.movementY;
    }
  });
}
export const fareyiBirak = () => { if (document.pointerLockElement) { kilit.bilerek = true; document.exitPointerLock(); } };
/** Duraklatmadan dönünce fareyi yeniden kilitler. Tarayıcı Esc'den sonraki ilk saniyede izin vermez: bir kez daha denenir. */
export function fareyiKilitle(tekrar = true) {
  const { faz, buyukHarita, durdu, telefon } = useArayuz.getState();
  if (faz !== 'oyun' || buyukHarita || durdu || telefon || document.pointerLockElement) return;
  (kilit.tuval?.requestPointerLock?.() as Promise<void> | undefined)?.catch?.(() => { if (tekrar) setTimeout(() => fareyiKilitle(false), 1400); });
}

export const girdiTemizle = () => { basili.clear(); birKez.clear(); fareBasili.clear(); fareBirKez.clear(); fare.dx = fare.dy = 0; };
