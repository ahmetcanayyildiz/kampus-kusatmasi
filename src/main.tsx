import { createRoot } from 'react-dom/client';
import '@fontsource/archivo-black/latin-400.css';
import '@fontsource/archivo-black/latin-ext-400.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-ext-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-ext-500.css';
import '@fontsource/inter/latin-700.css';
import '@fontsource/inter/latin-ext-700.css';
import '@fontsource/dancing-script/latin-700.css'; // Katkılar ekranındaki imza (Türkçe ı bu kümede)
import './stil.css';
import App from './App';

// Yazı tipleri tuval dokularında (tabela, bina harfleri) kullanıldığı için önce yüklenir
const yukle = Promise.all([
  document.fonts.load('400 24px "Archivo Black"', 'IŞİĞÜÖÇ'),
  document.fonts.load('400 24px "Inter"', 'IŞİĞÜÖÇ'),
  document.fonts.load('500 24px "Inter"', 'IŞİĞÜÖÇ'),
  document.fonts.load('700 24px "Inter"', 'IŞİĞÜÖÇ'),
]).catch(() => undefined);
Promise.race([yukle, new Promise((r) => setTimeout(r, 2500))]).then(() => {
  createRoot(document.getElementById('kok')!).render(<App />);
});
