import React from 'react';
import {useEffect, useState} from 'react';
import {useApp} from '../lib/context';
import ArabicSize from '../components/ArabicSize';
import {getDuas} from '../lib/prayers';

export function DuaCard({dua}) {
  const {t} = useApp();
  return <article className="card"><span className="tag">{t(dua.group)}</span><h2 style={{marginTop: 12}}>{dua.title}</h2><div className="arabic" lang="ar">{dua.ar}</div><p className="translit">{dua.rumi}</p><p className="translation">{dua.ms}</p><p className="muted">{t('Rujukan:')} {dua.src}</p></article>;
}
export default function Prayers() {
  const {language, t, navigate, prayerSearch, setPrayerSearch} = useApp();
  const [query, setQuery] = useState(prayerSearch);
  useEffect(() => {if (prayerSearch) {setQuery(prayerSearch); setPrayerSearch('');}}, [prayerSearch, setPrayerSearch]);
  const [group, setGroup] = useState('Semua');
  const results = getDuas(language).filter(dua => (group === 'Semua' || dua.group === group) && [dua.title, dua.ms, dua.rumi, dua.ar].join(' ').toLocaleLowerCase().includes(query.toLocaleLowerCase()));
  return <>
    <div className="page-head sm-master-header sm-v46-master-heading"><button className="back" onClick={() => navigate('home')} aria-label={t('Kembali')}>←</button><h1>{t('Koleksi Doa')}</h1></div>
    <div className="sm51-page-hero"><span>{t('Himpunan Pilihan')}</span><h2>{t('Doa & Zikir')}</h2><p>{t('Bacaan dan rujukan untuk membantu ibadah anda.')}</p></div>
    <ArabicSize/>
    <input className="search" id="q" placeholder={t('Cari doa atau maksud...')} aria-label={t('Cari doa')} value={query} onChange={event => setQuery(event.target.value)}/>
    <div className="tabs">{['Semua', 'Al-Quran', 'Zikir Sunnah'].map(value => <button key={value} className={group === value ? 'active' : ''} onClick={() => setGroup(value)}>{t(value)}</button>)}</div>
    <div id="results">{results.map(dua => <DuaCard key={dua.src} dua={dua}/>)}{!results.length && <p className="empty">{t('Tiada doa ditemui.')}</p>}</div>
    <div className="notice sm-dua-guide-note">{t('Rujukan doa disediakan untuk pembelajaran. Transliterasi hanyalah bantuan sebutan; utamakan bacaan Arab yang disemak guru. Semakan ilmiah akhir masih diperlukan sebelum dijadikan rujukan rasmi.')}</div>
  </>;
}
