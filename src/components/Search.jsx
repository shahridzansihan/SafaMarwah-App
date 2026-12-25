import React, {useDeferredValue, useEffect, useMemo, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {useApp} from '../lib/context';
import {buildSearchIndex, findSearchResults, searchCategories} from '../lib/search';
const labels={
 ms:{all:'Semua',guides:'Panduan',prayers:'Doa',faq:'FAQ',references:'Rujukan',articles:'Artikel',results:'hasil',more:'Lihat semua',none:'Tiada hasil carian. Cuba kata kunci lain.',loading:'Artikel sedang dimuatkan; hasil artikel akan muncul apabila tersedia.',failed:'Artikel belum dapat dimuatkan. Hasil panduan dan doa masih boleh dicari.'},
 en:{all:'All',guides:'Guides',prayers:'Prayers',faq:'FAQ',references:'References',articles:'Articles',results:'results',more:'View all',none:'No results. Try another keyword.',loading:'Articles are loading; matching articles will appear when available.',failed:'Articles could not be loaded. Guides and prayers can still be searched.'},
 id:{all:'Semua',guides:'Panduan',prayers:'Doa',faq:'FAQ',references:'Rujukan',articles:'Artikel',results:'hasil',more:'Lihat semua',none:'Tidak ada hasil. Coba kata kunci lain.',loading:'Artikel sedang dimuat; hasil artikel akan muncul saat tersedia.',failed:'Artikel belum dapat dimuat. Panduan dan doa tetap dapat dicari.'},
};
export default function Search(){
 const {t,language,posts,navigate,setSearchOpen,setPrayerSearch,articlesLoaded,articleError}=useApp();
 const words=labels[language];
 const [query,setQuery]=useState(''),[category,setCategory]=useState('all');
 const deferredQuery=useDeferredValue(query);
 const index=useMemo(()=>buildSearchIndex(language,posts,t),[language,posts,t]);
 const results=useMemo(()=>findSearchResults(index,deferredQuery),[index,deferredQuery]);
 const groups=useMemo(()=>Object.fromEntries(searchCategories.map(name=>[name,results.filter(result=>result.category===name)])),[results]);
 const dialog=useRef(null);
 useEffect(()=>{const previous=document.activeElement;dialog.current.querySelector('input')?.focus();document.body.classList.add('sm-search-open');return()=>{document.body.classList.remove('sm-search-open');previous?.focus();};},[]);
 function choose(result){if(result.prayer)setPrayerSearch(result.prayer);setSearchOpen(false);navigate(result.route,result.id);}
 function onKeyDown(event){
  if(event.key==='Escape'){event.preventDefault();setSearchOpen(false);}
  if(event.key!=='Tab')return;
  const controls=[...dialog.current.querySelectorAll('button,input')],first=controls[0],last=controls[controls.length-1];
  if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
  else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
 }
 const hasQuery=!!query.trim();
 const shownCategories=category==='all'?searchCategories:[category];
 return createPortal(<div className="sm-search-overlay is-open" id="sm-search-modal" role="presentation" onClick={event=>{if(event.target===event.currentTarget)setSearchOpen(false);}}><section ref={dialog} className="sm-search-dialog" role="dialog" aria-modal="true" aria-labelledby="sm-search-title" onKeyDown={onKeyDown}>
  <div className="sm-search-head"><div><span className="sm-search-eyebrow">SAFAMARWAH</span><h2 id="sm-search-title">{t('Cari Panduan')}</h2><p>{t('Temui panduan, doa dan maklumat umrah dengan mudah.')}</p></div><button className="sm-search-close" aria-label={t('Tutup carian')} onClick={()=>setSearchOpen(false)}>×</button></div>
  <form className="sm-search-form" onSubmit={event=>event.preventDefault()}><label htmlFor="sm-search-query">{t('Kata kunci carian')}</label><div className="sm-search-field"><span aria-hidden="true">⌕</span><input id="sm-search-query" type="search" placeholder={t('Contoh: tawaf, doa, miqat...')} autoComplete="off" value={query} onChange={event=>setQuery(event.target.value)} required/></div><button type="submit" className="sm-search-submit">{t('Cari Sekarang')} →</button></form>
  <div className="sm-search-suggestions"><span>{t('Carian popular')}</span><div>{['tawaf','doa','miqat'].map(word=><button key={word} onClick={()=>{setQuery(word);setCategory('all');}}>{t(word)}</button>)}</div></div>
  {hasQuery&&<><div className="sm-search-categories" role="group" aria-label={language==='en'?'Search categories':'Kategori carian'}>{['all',...searchCategories].map(name=><button type="button" key={name} aria-pressed={category===name} onClick={()=>setCategory(name)}>{words[name]} <span>{name==='all'?results.length:groups[name].length}</span></button>)}</div><p className="sm-search-count" role="status">{category==='all'?results.length:groups[category].length} {words.results}</p>
  <div className="sm-react-search-results" aria-busy={query!==deferredQuery}>{shownCategories.map(name=>{const matches=groups[name];if(!matches.length)return null;const visible=category==='all'?matches.slice(0,5):matches;return <section className="sm-search-result-group" key={name} aria-label={words[name]}><h3>{words[name]} <span>({matches.length})</span></h3>{visible.map(result=><button type="button" key={result.order} onClick={()=>choose(result)}><span>{result.title}</span><span aria-hidden="true">›</span></button>)}{visible.length<matches.length&&<button className="sm-search-see-all" onClick={()=>setCategory(name)}>{words.more} · {words[name]} ({matches.length})</button>}</section>;})}{!results.some(result=>category==='all'||result.category===category)&&<p className="sm-search-empty">{words.none}</p>}</div>
  {(category==='all'||category==='articles')&&(!articlesLoaded||articleError)&&<p className="sm-search-source-note">{articleError?words.failed:words.loading}</p>}</>}
 </section></div>,document.body);
}
