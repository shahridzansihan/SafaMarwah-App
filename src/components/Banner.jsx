import React from 'react';
import {useApp} from '../lib/context';
export default function Banner({title, subtitle, eyebrow = 'Panduan & Alat Jemaah', back = 'home'}) {
  const {t, navigate} = useApp();
  return <>{back !== 'home' && <button type="button" className="back" onClick={() => navigate(back)} aria-label={t('Kembali')}>←</button>}<section className="sm51-page-hero sm-subpage-master-hero" aria-label={t(title)}>
    <span>{t(eyebrow)}</span><h2>{t(title)}</h2>{subtitle && <p>{t(subtitle)}</p>}
  </section></>;
}
