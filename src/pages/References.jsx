import React from 'react';
import {useState} from 'react';
import data from '../generated/references.json';
import {useApp} from '../lib/context';
import {readJSON, saveValue} from '../lib/storage';
import Banner from '../components/Banner';
import Html from '../components/Html';

export function Checklist() {
  const {t} = useApp();
  const [done, setDone] = useState(() => readJSON('sm-phase-checks', [], value => Array.isArray(value) && value.every(i => Number.isInteger(i) && i >= 0 && i < data.phaseChecklist.length)));
  const [error, setError] = useState(false);
  function toggle(index) {
    const next = done.includes(index) ? done.filter(i => i !== index) : [...done, index];
    setDone(next); setError(!saveValue('sm-phase-checks', JSON.stringify(next)));
  }
  return <><Banner title="Checklist Persediaan" subtitle="Tandakan persediaan yang sudah selesai. Disimpan pada peranti ini."/>
    <div className="phase-progress" id="phase-progress"><strong>{done.length} / {data.phaseChecklist.length} {t('selesai')}</strong><div className="progress-line"><span style={{width: done.length / data.phaseChecklist.length * 100 + '%'}}/></div></div>
    <div className="phase-checks">{data.phaseChecklist.map((item, index) => <label key={index}><input type="checkbox" data-phase-check={index} checked={done.includes(index)} onChange={() => toggle(index)}/><span>{t(item)}</span></label>)}</div>
    {error && <p role="status">{t('Ruang simpanan peranti tidak mencukupi.')}</p>}
    <div className="notice sm-checklist-guide-note">{t('Senarai ini panduan umum. Keperluan dokumen dan perjalanan perlu disahkan dengan pihak berkaitan.')}</div>
  </>;
}
export function FAQ({index}) {
  const {language, t} = useApp();
  const [query, setQuery] = useState(() => (data.smFaqTranslations[language] || data.phase2Faq)[index]?.[0] || '');
  const questions = (data.smFaqTranslations[language] || data.phase2Faq).filter(item => item.join(' ').toLowerCase().includes(query.toLowerCase()));
  return <><Banner title="Soalan Lazim Umrah" subtitle="Jawapan ringkas untuk pembelajaran, bukan nasihat hukum khusus."/>
    <p className="muted">{t('Jawapan ringkas untuk pembelajaran, bukan nasihat hukum khusus.')}</p><input className="search" id="phase2-search" placeholder={t('Cari soalan atau jawapan...')} aria-label={t('Cari soalan lazim')} value={query} onChange={event => setQuery(event.target.value)}/>
    <div id="phase2-faq-results">{questions.map(([question, answer]) => <details key={question} className="phase2-panel" open={Number.isInteger(index) ? true : undefined}><summary>{question}</summary><p>{answer}</p></details>)}{!questions.length && <p className="muted">{t('Tiada soalan sepadan.')}</p>}</div>
    <div className="notice sm-faq-guide-note">{t('Jika berkaitan kesahan ibadah, dam atau masalah kesihatan, rujuk mutawif dan pihak berkelayakan.')}</div>
  </>;
}
export function Miqat() {
  const {t} = useApp();
  return <><Banner title="Miqat & Peta" subtitle="Kenali miqat berdasarkan laluan perjalanan. Pautan peta memerlukan internet."/>
    <p className="muted">{t('Kenali miqat berdasarkan laluan perjalanan. Pautan peta memerlukan internet dan tidak menentukan miqat secara automatik.')}</p>
    {data.phase2Miqat.map((item, index) => <div key={item[0]} className="phase2-panel sm-miqat-card"><img className="sm-miqat-photo" src={'./assets/miqat/' + ['bir-ali.jpg', 'juhfah.jpg', 'qarn-al-manazil.jpg', 'yalamlam.jpg', 'dzat-irq.jpg'][index]} alt={t('Gambar lokasi miqat')} loading="lazy" decoding="async"/><div className="sm-miqat-content"><h2>{t(item[0])}</h2><p>{t(item[1])}</p><p className="sm-miqat-info">{t(item[3])}</p><a className="phase2-maplink" target="_blank" rel="noopener noreferrer" href={'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(item[2])}>{t('Buka carian lokasi dalam peta ↗')}</a></div></div>)}
    <div className="notice sm-miqat-guide-note">{t('Bagi penerbangan terus ke Jeddah/Makkah, pastikan niat ihram dibuat sebelum melepasi miqat yang berkaitan. Sahkan dengan pengendali dan mutawif. Titik carian peta mungkin tidak tepat.')}</div>
  </>;
}
export function Obligations({index}) {
  const {t, navigate} = useApp();
  const topic = data.smIlmTopics[index];
  if (topic) return <><Banner title={topic.title} subtitle={topic.subtitle} eyebrow="Rukun & Wajib Umrah" back="ilm"/><div className="sm-ilm-detail"><Html html={topic.content}/></div><div className="notice sm-rukun-guide-note">{t('Nota fiqh: Kesan pelanggaran, pengecualian, dam dan isu badal umrah perlu dinilai mengikut keadaan. Sahkan dengan mutawif bertauliah atau pihak berautoriti agama sebelum membuat keputusan ibadah.')}</div><div className="sm-ilm-navigation"><button className="sm-ilm-back-button" onClick={() => navigate('ilm')}>← <span>{t('Senarai Tajuk')}</span></button></div></>;
  return <><Banner title="Rukun & Wajib Umrah" subtitle="Rujukan ringkas rukun dan wajib Umrah untuk jemaah."/><div className="steps sm-ilm-topic-list">{data.smIlmTopics.map((item, i) => <button className="step" key={i} onClick={() => navigate('ilm-detail', i)}><span className="num">{String(i + 1).padStart(2, '0')}</span><span className="step-copy"><strong>{t(item.title)}</strong><small>{t(item.subtitle)}</small></span><span className="arrow">›</span></button>)}</div><div className="notice sm-rukun-guide-note">{t('Pilih tajuk untuk membaca penerangan lengkap. Panduan ini tidak menggantikan bimbingan mutawif atau nasihat pihak berautoriti agama.')}</div></>;
}
export function Language() {
  const {language, setLanguage, t} = useApp();
  const intros = {ms: 'Pilih bahasa paparan aplikasi. Sebahagian terjemahan kandungan ibadah masih memerlukan semakan.', en: 'Choose the app display language. Some translations of worship guidance still require review.', id: 'Pilih bahasa tampilan aplikasi. Sebagian terjemahan materi ibadah masih perlu ditinjau.'};
  return <><Banner title="Pilihan Bahasa" subtitle="Pilih bahasa paparan aplikasi."/><p className="muted sm-language-intro">{intros[language]}</p><div className="phase3-lang" role="group" aria-label={t('Pilihan bahasa')}>{[['ms', 'Bahasa Melayu'], ['id', 'Bahasa Indonesia'], ['en', 'English']].map(([code, label]) => <button key={code} className={code === language ? 'active' : ''} aria-pressed={code === language} onClick={() => setLanguage(code)}>{label}</button>)}</div></>;
}
