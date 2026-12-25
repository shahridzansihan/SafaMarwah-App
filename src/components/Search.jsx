import React from 'react';
import {useEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {useApp} from '../lib/context';
import {getGuides, getSteps, getDuas} from '../lib/i18n';
import {plainText} from '../lib/articles';

export default function Search() {
  const {t, language, posts, navigate, setSearchOpen} = useApp();
  const [query, setQuery] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const dialog = useRef(null);
  useEffect(() => {
    const previous = document.activeElement;
    dialog.current.querySelector('input')?.focus();
    document.body.classList.add('sm-search-open');
    return () => {document.body.classList.remove('sm-search-open'); previous?.focus();};
  }, []);
  const needle = query.trim().toLocaleLowerCase();
  const modules = [['checklist', 'Checklist', 'persediaan barang senarai semak'], ['faq', 'FAQ Umrah', 'soalan hukum bantuan'], ['miqat', 'Miqat & Peta', 'lokasi miqat'], ['ilm', 'Rukun & Wajib Umrah', 'rukun wajib larangan syarat'], ['language', 'Bahasa', 'language english indonesia']];
  const results = !needle ? [] : [
    ...getSteps(language).map((step, index) => ({title: step[0], text: step.join(' ') + ' ' + getGuides(language)[index].join(' '), route: 'step', id: index})),
    ...getDuas(language).map(dua => ({title: dua.title, text: [dua.title, dua.ms, dua.ar, dua.rumi, 'doa zikir'].join(' '), route: 'dua'})),
    ...modules.map(([route, title, text]) => ({title: t(title), text: title + ' ' + text, route})),
    ...posts.map(post => ({title: post.title, text: post.title + ' ' + plainText(post.html), route: 'article', id: post.id})),
  ].filter(result => result.text.toLocaleLowerCase().includes(needle)).slice(0, 30);
  function choose(result) {setSearchOpen(false); navigate(result.route, result.id);}
  function onKeyDown(event) {
    if (event.key === 'Escape') {event.preventDefault(); setSearchOpen(false);}
    if (event.key !== 'Tab') return;
    const controls = [...dialog.current.querySelectorAll('button,input')];
    const first = controls[0], last = controls[controls.length - 1];
    if (event.shiftKey && document.activeElement === first) {event.preventDefault(); last.focus();}
    else if (!event.shiftKey && document.activeElement === last) {event.preventDefault(); first.focus();}
  }
  return createPortal(<div className="sm-search-overlay is-open" id="sm-search-modal" role="presentation" onClick={event => {if (event.target === event.currentTarget) setSearchOpen(false);}}><section ref={dialog} className="sm-search-dialog" role="dialog" aria-modal="true" aria-labelledby="sm-search-title" onKeyDown={onKeyDown}><div className="sm-search-head"><div><span className="sm-search-eyebrow">SAFAMARWAH</span><h2 id="sm-search-title">{t('Cari Panduan')}</h2><p>{t('Temui panduan, doa dan maklumat umrah dengan mudah.')}</p></div><button className="sm-search-close" aria-label={t('Tutup carian')} onClick={() => setSearchOpen(false)}>×</button></div><form className="sm-search-form" onSubmit={event => {event.preventDefault(); setSubmitted(true);}}><label htmlFor="sm-search-query">{t('Kata kunci carian')}</label><div className="sm-search-field"><span aria-hidden="true">⌕</span><input id="sm-search-query" type="search" placeholder={t('Contoh: tawaf, doa, miqat...')} autoComplete="off" value={query} onChange={event => {setQuery(event.target.value); setSubmitted(false);}} required/></div><button type="submit" className="sm-search-submit">{t('Cari Sekarang')} →</button></form><div className="sm-search-suggestions"><span>{t('Carian popular')}</span><div>{['tawaf', 'doa', 'miqat'].map(word => <button key={word} onClick={() => {setQuery(word); setSubmitted(true);}}>{t(word)}</button>)}</div></div>{needle && <div className="sm-react-search-results" aria-live="polite">{results.map((result, index) => <button key={index} onClick={() => choose(result)}>{result.title} <span aria-hidden="true">›</span></button>)}{!results.length && submitted && <p>{t('Tiada hasil carian.')}</p>}</div>}</section></div>, document.body);
}
