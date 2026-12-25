import React, {useCallback, useEffect, useRef, useState} from 'react';
import {useApp} from '../lib/context';
import {checkOffline, prepareOffline} from '../lib/offline';

const copy = {
  ms: {ready: 'Panduan sedia digunakan offline', bundled: 'Panduan disertakan dalam app', checking: 'Menyemak panduan offline…', preparing: 'Sedang menyediakan panduan offline…', updating: 'Simpanan offline sedang dikemas kini', incomplete: 'Simpanan panduan belum lengkap', unavailable: 'Panduan offline belum dapat disahkan', unsupported: 'Simpanan offline tidak disokong pelayar ini', online: 'Sambungan peranti tersedia', offline: 'Peranti tanpa sambungan', details: 'Maklumat offline', retry: 'Semak semula', available: 'Panduan Umrah, doa, checklist, FAQ, miqat serta rukun dan wajib boleh dibuka tanpa internet selepas simpanan lengkap.', internet: 'Artikel baharu, terjemahan artikel, pautan peta dan waktu solat terkini memerlukan internet. Waktu solat tersimpan dipaparkan bersama tarikhnya.', prepare: 'Buka app dengan sambungan internet sehingga panduan selesai disimpan. Simpanan boleh hilang jika data pelayar dipadam.', refresh: 'Jika kemas kini belum tersedia, tutup semua tetingkap app dan buka semula.'},
  en: {ready: 'Guides are ready offline', bundled: 'Guides are included in this app', checking: 'Checking offline guides…', preparing: 'Preparing offline guides…', updating: 'Updating saved offline guides', incomplete: 'Offline guides are not fully saved', unavailable: 'Offline availability is not yet confirmed', unsupported: 'This browser does not support offline storage', online: 'Device connection available', offline: 'Device is offline', details: 'Offline information', retry: 'Check again', available: 'Umrah guides, prayers, checklist, FAQ, Miqat and religious references work without internet once fully saved.', internet: 'New articles, article translations, map links and current prayer times need internet. Saved prayer times show their date.', prepare: 'Open the app with internet until the guides are saved. Clearing browser data may remove saved guides.', refresh: 'If an update is not available yet, close all app windows and reopen.'},
  id: {ready: 'Panduan siap digunakan offline', bundled: 'Panduan disertakan dalam aplikasi', checking: 'Memeriksa panduan offline…', preparing: 'Menyiapkan panduan offline…', updating: 'Memperbarui panduan offline', incomplete: 'Panduan belum tersimpan lengkap', unavailable: 'Ketersediaan offline belum dapat dipastikan', unsupported: 'Peramban ini tidak mendukung penyimpanan offline', online: 'Koneksi perangkat tersedia', offline: 'Perangkat tanpa koneksi', details: 'Informasi offline', retry: 'Periksa lagi', available: 'Panduan Umrah, doa, daftar periksa, FAQ, miqat serta rukun dan wajib dapat dibuka tanpa internet setelah tersimpan lengkap.', internet: 'Artikel baru, terjemahan artikel, tautan peta dan jadwal salat terkini memerlukan internet. Jadwal tersimpan menampilkan tanggalnya.', prepare: 'Buka aplikasi dengan internet sampai panduan selesai disimpan. Menghapus data peramban dapat menghapus simpanan.', refresh: 'Jika pembaruan belum tersedia, tutup semua jendela aplikasi dan buka kembali.'},
};
export default function OfflineStatus({compact = false}) {
  const {language} = useApp();
  const words = copy[language];
  const [state, setState] = useState('checking');
  const [online, setOnline] = useState(navigator.onLine);
  const alive = useRef(false), pending = useRef(false);
  const refresh = useCallback(async () => {
    if (pending.current) return;
    pending.current = true;
    const result = await checkOffline();
    pending.current = false;
    if (alive.current) setState(result.state);
  }, []);
  useEffect(() => {
    alive.current = true;
    const update = () => {setOnline(navigator.onLine); refresh();};
    const visible = () => {if (!document.hidden) refresh();};
    refresh();
    const timer = setInterval(refresh, 10000);
    navigator.serviceWorker?.addEventListener('controllerchange', refresh);
    window.addEventListener('online', update); window.addEventListener('offline', update);
    document.addEventListener('visibilitychange', visible);
    return () => {alive.current = false; clearInterval(timer); navigator.serviceWorker?.removeEventListener('controllerchange', refresh); window.removeEventListener('online', update); window.removeEventListener('offline', update); document.removeEventListener('visibilitychange', visible);};
  }, [refresh]);
  const ready = ['ready', 'bundled'].includes(state);
  async function retry() {
    if (!ready && online) {
      setState('preparing');
      const result = await prepareOffline();
      if (alive.current) setState(result.state);
    } else refresh();
  }
  return <section className={'sm-offline-status' + (compact ? ' is-compact' : '')} aria-label={words.details} data-offline-state={state}>
    <div className="sm-offline-summary"><span className={'sm-offline-icon' + (ready ? ' is-ready' : '')} aria-hidden="true">{ready ? '✓' : online ? '↓' : '!'}</span><div><strong role="status">{words[state]}</strong><small>{online ? words.online : words.offline}</small></div></div>
    <details><summary>{words.details}</summary><div className="sm-offline-details"><p>{words.available}</p><p>{words.internet}</p>{!ready && <p>{words.prepare}</p>}{state === 'updating' && <p>{words.refresh}</p>}<button type="button" onClick={retry}>{!ready && online ? language === 'en' ? 'Save offline guides' : language === 'id' ? 'Simpan panduan offline' : 'Simpan panduan offline' : words.retry}</button></div></details>
  </section>;
}
