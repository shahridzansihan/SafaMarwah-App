import React from 'react';
import {useEffect, useMemo, useState} from 'react';
import {useApp} from '../lib/context';
import {readValue, saveValue} from '../lib/storage';
import {cleanArticle, plainText, translatePublicArticle} from '../lib/articles';
import Html from '../components/Html';

function Bookmark({post, className = 'sm-home-bookmark'}) {
  const {t} = useApp();
  const [saved, setSaved] = useState(() => readValue('sm-bookmark-' + post.id, 'false') === 'true');
  return <button className={className} aria-label={t(saved ? 'Buang artikel daripada simpanan' : 'Simpan artikel')} aria-pressed={saved} onClick={() => {saveValue('sm-bookmark-' + post.id, String(!saved)); setSaved(value => !value);}}><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><path d="M6 3h12v18l-6-4-6 4z"/></svg></button>;
}
function useTranslatedPost(post, full = false) {
  const {language} = useApp();
  const [result, setResult] = useState({key: '', post});
  const key = `${language}|${post.id}|${full}`;
  useEffect(() => {
    if (language === 'ms') return;
    let alive = true;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), full ? 30000 : 7000);
    translatePublicArticle(post, language, controller.signal, full)
      .then(value => {if (alive) setResult({key, post: value});})
      .catch(() => {if (alive) setResult({key, post, failed: true});})
      .finally(() => clearTimeout(timer));
    return () => {alive = false; controller.abort(); clearTimeout(timer);};
  }, [post, language, full, key]);
  return language === 'ms' ? {post} : result.key === key ? result : {post, pending: true};
}
function ArticleTile({post}) {
  const {language, navigate} = useApp();
  const {post: translated} = useTranslatedPost(post);
  let date = '';
  try {if (post.date) date = new Intl.DateTimeFormat(language === 'en' ? 'en-GB' : language === 'id' ? 'id-ID' : 'ms-MY', {day: 'numeric', month: 'short', year: 'numeric'}).format(new Date(post.date));} catch { /* Invalid public feed date: omit it. */ }
  return <article className="sm-home-editorial-card"><button className="sm-article-tile" data-sm-article-id={post.id} onClick={() => navigate('article', post.id)}>{post.pic && <span className="sm-home-cover"><img className="sm-article-cover" loading="lazy" alt="" src={post.pic}/><span className="sm-home-category">{post.labels[0] || 'Panduan'}</span></span>}<span className="sm-article-tile-copy"><strong>{translated.title}</strong><span className="sm-article-meta">{post.avatar ? <img className="sm-author-avatar" src={post.avatar} alt="" loading="lazy" referrerPolicy="no-referrer"/> : <span className="sm-author-avatar sm-author-fallback" aria-hidden="true">✦</span>}<span className="sm-article-author">{post.author}</span>{date && <span className="sm-article-date">· {date}</span>}</span></span></button><Bookmark post={post}/></article>;
}
export function ArticleList({home = false}) {
  const {posts, articleError, articlesLoaded, t, navigate, retryArticles} = useApp();
  const [query, setQuery] = useState('');
  const filtered = home ? posts.slice(0, 3) : posts.filter(post => (post.title + ' ' + post.labels.join(' ') + ' ' + plainText(post.html)).toLowerCase().includes(query.toLowerCase()));
  const results = <>{filtered.map(post => <ArticleTile key={post.id} post={post}/>)}{!filtered.length && <p className="sm-article-empty">{t(articleError ? 'Artikel tidak dapat dimuatkan. Pastikan feed Blogger dibuka kepada umum dan sambungan internet tersedia.' : posts.length ? 'Tiada artikel sepadan.' : articlesLoaded ? 'Belum ada artikel diterbitkan.' : 'Memuatkan artikel…')}{articleError && <button className="sm-articles-link" onClick={retryArticles}>{t('Cuba lagi')}</button>}</p>}</>;
  if (home) return <section id="sm-articles-home" aria-label={t('Artikel terkini')} style={{background: 'none', border: 0, boxShadow: 'none', padding: '0 13px', margin: '24px 0', width: '100%'}}><div className="sm-articles-head"><h2>{t('Artikel Terkini')}</h2><button className="sm-articles-link" onClick={() => navigate('articles')}>{t('Lihat Semua ›')}</button></div><div className="sm-articles-grid" id="sm-articles-home-grid">{results}</div></section>;
  return <section id="sm-articles-content"><section className="sm-articles-kaaba-banner" aria-label={t('Banner Artikel dan Ilmu')}><span className="sm-articles-kaaba-eyebrow">{t('Perkongsian Ilmu')}</span><h2>{t('Artikel & Ilmu')}</h2><p>{t('Panduan, inspirasi dan pengetahuan untuk perjalanan ibadah anda.')}</p></section><input className="sm-article-search" id="sm-article-search" placeholder={t('Cari artikel...')} aria-label={t('Cari artikel')} value={query} onChange={event => setQuery(event.target.value)}/><div className="sm-articles-grid" id="sm-articles-results">{results}</div></section>;
}
export function ArticleReader({id}) {
  const {posts, t, navigate, articleError} = useApp();
  const post = posts.find(post => post.id === id);
  if (!post) return <section id="sm-articles-content"><p className="sm-article-empty">{t(articleError ? 'Artikel tidak dapat dimuatkan.' : posts.length ? 'Artikel tidak ditemui.' : 'Memuatkan artikel…')}</p><button className="sm-articles-link" onClick={() => navigate('articles')}>{t('← Semua Artikel')}</button></section>;
  return <Reader key={id} post={post}/>;
}
function Reader({post}) {
  const {t, navigate} = useApp();
  const {post: translated, pending, failed} = useTranslatedPost(post, true);
  const article = useMemo(() => cleanArticle(post.html), [post.html]);
  const [shared, setShared] = useState('');
  async function share() {
    const url = post.url || location.href;
    try {
      if (navigator.share) await navigator.share({title: post.title, url});
      else if (navigator.clipboard) {await navigator.clipboard.writeText(url); setShared(t('Pautan artikel disalin'));}
      else setShared(url);
    } catch { /* The user can cancel the native share dialog. */ }
  }
  return <section id="sm-articles-content"><button className="sm-articles-link" onClick={() => navigate('articles')}>{t('← Semua Artikel')}</button>{pending && <p className="sm-article-language-note" role="status">{t('Menyediakan terjemahan automatik artikel…')}</p>}{failed && <p role="status">{t('Terjemahan tidak tersedia. Kandungan asal dipaparkan.')}</p>}<article className="sm-article-reader sm-single-v3"><header className="sm-single-header"><div className="sm-single-eyebrow"><span>{t('ARTIKEL & ILMU')}</span><Bookmark post={post} className="sm-single-bookmark"/></div><h1 className="sm-single-title">{translated.title}</h1><div className="sm-reader-byline"><span className="sm-reader-author">{post.avatar ? <img className="sm-reader-avatar" src={post.avatar} alt="" referrerPolicy="no-referrer"/> : <span className="sm-reader-avatar sm-reader-avatar-fallback" aria-hidden="true">✦</span>}<span className="sm-reader-author-name">{post.author}</span></span><span className="sm-reader-date">· {post.date.slice(0, 10)}</span></div></header>{article.cover && <div className="sm-single-cover"><img src={article.cover} alt=""/></div>}<div id="sm-article-body"><Html html={translated.translatedHtml || article.html}/></div><footer className="sm-single-footer"><span>SafaMarwah · {t('Artikel & Ilmu')}</span><div className="sm-single-actions"><button className="sm-single-share" aria-label={t('Kongsi artikel')} onClick={share}><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.7 10.7 6.6-4.4M8.7 13.3l6.6 4.4"/></svg></button></div></footer><p role="status">{shared}</p></article></section>;
}
