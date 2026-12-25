import React from 'react';
import {useEffect, useState} from 'react';
import {useApp} from '../lib/context';
import {getGuides, getSteps} from '../lib/guides';
import {getDuas} from '../lib/prayers';
import ArabicSize from '../components/ArabicSize';
import {readJSON, saveValue} from '../lib/storage';
import Html from '../components/Html';
import {DuaCard} from './Prayers';

export default function Guides({index, complete = false}) {
  const {language, t, navigate} = useApp();
  const [tab, setTab] = useState('guide');
  const steps = getSteps(language);
  const last = readJSON('sm-last-guide-step', null, value => Number.isInteger(value) && value >= 0 && value < 8);
  const [saveError, setSaveError] = useState(false);
  useEffect(() => {if (Number.isInteger(index) && index >= 0 && index < 8) setSaveError(!saveValue('sm-last-guide-step', JSON.stringify(index)));}, [index]);
  const resumeLabel = {ms: 'Sambung bacaan terakhir', en: 'Resume last reading', id: 'Lanjutkan bacaan terakhir'}[language];

  if (complete) return <><div className="page-head sm-master-header"><button className="back" onClick={() => navigate('steps')}>←</button><h1>{t('Umrah Selesai')}</h1></div><article className="card" style={{textAlign: 'center', padding: '45px 24px'}}><div style={{fontSize: '3rem'}}>✓</div><h2>{t('Panduan Selesai Dibaca')}</h2><p>{t('Anda telah selesai membaca lapan langkah panduan. Ini bukan pengesahan kesahan Umrah. Pastikan semua rukun dan wajib telah dipenuhi serta rujuk mutawif jika ada keraguan. Semoga Allah menerima ibadah anda.')}</p><button className="primary" onClick={() => navigate('steps')}>{t('Kembali ke Panduan')}</button></article></>;
  if (index === undefined) return <>
    <div className="page-head sm-master-header sm-v46-master-heading"><button className="back" onClick={() => navigate('home')} aria-label={t('Kembali')}>←</button><h1>{t('Panduan Umrah')}</h1></div>
    <div className="sm51-page-hero"><span>{t('Panduan Lengkap')}</span><h2>Umrah</h2><p>{t('Langkah demi langkah, bersama panduan ibadah yang mudah diikuti.')}</p></div>
    {last !== null && <button className="sm-resume primary" onClick={() => navigate('step', last)}>{resumeLabel}: {steps[last][0]} →</button>}
    <div className="steps">{steps.map(([title, subtitle], i) => <button key={i} className="step" onClick={() => navigate('step', i)}><img className="step-thumb" src="./kaaba.jpg" alt="" loading="lazy"/><span className="num">{String(i + 1).padStart(2, '0')}</span><span className="step-copy"><strong>{title}</strong><small>{subtitle}</small></span><span className="arrow">›</span></button>)}</div>
    <div className="notice sm-umrah-guide-note">{t('Panduan ringkas ini bukan pengganti kursus Umrah atau bimbingan mutawif. Rukun dan wajib Umrah perlu dipenuhi; rujuk pembimbing bagi kes khas.')}</div>
  </>;
  const content = getGuides(language)[index];
  if (!content) return null;
  const related = {1: [7], 2: [9], 3: [6, 0], 4: [0], 5: [10], 7: [3]}[index] || [];
  const duas = getDuas(language);
  return <>
    <section className="sm-step-banner"><span className="sm-step-banner__eyebrow">{t('Panduan Umrah')} · {t('Langkah')} {index + 1} {t('daripada 8')}</span><h1>{content[0]}</h1></section>
    <p className="muted">{t('Langkah')} {index + 1} {t('daripada 8')} · {Math.round((index + 1) / 8 * 100)}%</p>
    <div className="progress-line"><span style={{width: (index + 1) / 8 * 100 + '%'}}/></div>
    {saveError && <p role="status">{t('Ruang simpanan peranti tidak mencukupi.')}</p>}
    <ArabicSize/>
    <div className="step-tabs">{[['guide', 'Panduan'], ['dua', 'Niat & Doa'], ['note', 'Nota Penting']].map(([id, label]) => <button key={id} className={tab === id ? 'active' : ''} onClick={() => setTab(id)}>{t(label)}</button>)}</div>
    {tab === 'guide' && <div className="step-panel" id="step-panel"><h2>{content[0]}</h2><p><Html html={content[1]}/></p></div>}
    {tab === 'dua' && <div id="step-related">{related.length ? related.map(i => <DuaCard key={i} dua={duas[i]}/>) : <div className="notice">{t('Tiada bacaan khusus yang diwajibkan untuk langkah ini. Boleh berdoa dan berzikir dengan bacaan yang baik.')}</div>}</div>}
    {tab === 'note' && <div className="notice" id="step-note"><Html html={content[2]}/></div>}
    <div className="navbtns sm-step-navigation"><button className="secondary" aria-label={t('Kembali ke Panduan Umrah')} onClick={() => navigate('steps')}>←</button><button className="primary" aria-label={t(index === 7 ? 'Selesai panduan' : 'Langkah seterusnya')} onClick={() => navigate(index === 7 ? 'done' : 'step', index + 1)}>{index === 7 ? '✓' : '→'}</button></div>
  </>;
}
