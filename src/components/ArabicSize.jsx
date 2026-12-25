import React, {useEffect, useState} from 'react';
import {useApp} from '../lib/context';
import {readValue, saveValue} from '../lib/storage';

export default function ArabicSize() {
  const {language} = useApp();
  const labels = {ms: ['Saiz tulisan Arab', 'Kecilkan tulisan Arab', 'Besarkan tulisan Arab', 'Tetap semula', 'Pilihan saiz tidak dapat disimpan.'], en: ['Arabic text size', 'Decrease Arabic text size', 'Increase Arabic text size', 'Reset', 'Text size could not be saved.'], id: ['Ukuran tulisan Arab', 'Perkecil tulisan Arab', 'Perbesar tulisan Arab', 'Atur ulang', 'Ukuran tidak dapat disimpan.']}[language];
  const [size, setSize] = useState(() => Math.max(0.8, Math.min(2, Number(readValue('sm-arabic-font', '1')) || 1)));
  const [error, setError] = useState(false);
  useEffect(() => {document.documentElement.style.setProperty('--sm-arabic-scale', String(size)); setError(!saveValue('sm-arabic-font', String(size)));}, [size]);
  const change = delta => setSize(value => Math.max(0.8, Math.min(2, Math.round((value + delta) * 10) / 10)));
  return <div className="sm-arabic-control" role="group" aria-label={labels[0]}><span>{labels[0]}</span><button aria-label={labels[1]} disabled={size <= 0.8} onClick={() => change(-0.1)}>−</button><output aria-live="polite">{Math.round(size * 100)}%</output><button aria-label={labels[2]} disabled={size >= 2} onClick={() => change(0.1)}>+</button><button aria-label={labels[3]} title={labels[3]} onClick={() => setSize(1)}>↺</button>{error && <small role="status">{labels[4]}</small>}</div>;
}
