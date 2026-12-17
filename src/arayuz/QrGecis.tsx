import { useArayuz } from '../durum';
import { telefonuCikar } from '../oyun/telefonGecis';

export function QrIstem() {
  const yakin = useArayuz((s) => s.qrYakin);
  const onayli = useArayuz((s) => s.qrOnayli);
  const telefon = useArayuz((s) => s.telefon);
  if (!yakin || onayli || telefon) return null;
  return (
    <div className="qr-istemler">
      <button className="istem qr-istem" onClick={telefonuCikar}><kbd>E</kbd>Telefonu okut</button>
    </div>
  );
}

/** Yanına gelinen kişinin sözü (nizamiyedeki güvenlik görevlisi) */
export function Konusma() {
  const k = useArayuz((s) => s.konusma);
  const istem = useArayuz((s) => s.qrYakin && !s.telefon && !s.qrOnayli);
  if (!k) return null;
  return <div key={k.soz} className={`konusma ${istem ? 'konusma-ust' : ''}`} role="status"><b>{k.ad}</b>{k.soz}</div>;
}
