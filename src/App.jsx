import React from 'react';
import {lazy, Suspense, useCallback, useEffect, useMemo, useState} from 'react';
import templates from './data/presentation.json';
import {AppContext} from './lib/context';
import {readValue, saveValue} from './lib/storage';
import {translate} from './lib/i18n';
import {fetchArticles} from './lib/articles';
import Html from './components/Html';
import OfflineStatus from './components/OfflineStatus';
import PrayerTimes from './components/PrayerTimes';
import {ArticleList, ArticleReader} from './pages/Articles';
const Search = lazy(() => import('./components/Search'));
const Guides = lazy(() => import('./pages/Guides'));
const Prayers = lazy(() => import('./pages/Prayers'));
const referencePage = name => lazy(() => import('./pages/References').then(module => ({default: module[name]})));
const Checklist = referencePage('Checklist'), FAQ = referencePage('FAQ'), Miqat = referencePage('Miqat'), Obligations = referencePage('Obligations'), Language = referencePage('Language');

const routes = new Set(['home', 'steps', 'step', 'done', 'dua', 'checklist', 'faq', 'miqat', 'ilm', 'ilm-detail', 'language', 'articles', 'article']);
function currentRoute() {
  const [name = 'home', raw] = location.hash.replace(/^#\/?/, '').split('/');
  if (!routes.has(name)) return {route: 'home'};
  const id = /^\d+$/.test(raw || '') ? Number(raw) : undefined;
  if (name === 'step' && (id === undefined || id > 7)) return {route: 'steps'};
  if (name === 'ilm-detail' && (id === undefined || id > 3)) return {route: 'ilm'};
  if (name === 'article' && id === undefined) return {route: 'articles'};
  return {route: name, id};
}
export default function App() {
  const [locationState, setLocationState] = useState(currentRoute);
  const {route, id} = locationState;
  const [language, setLanguage] = useState(() => {const value = readValue('sm-phase3-lang', 'ms'); return ['ms', 'en', 'id'].includes(value) ? value : 'ms';});
  const [font, setFont] = useState(() => Math.max(0.8, Math.min(1.5, Number(readValue('sm-font', '1')) || 1)));
  const [dark, setDark] = useState(() => readValue('sm-dark', '0') === '1');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [barsHidden, setBarsHidden] = useState(false);
  const [posts, setPosts] = useState([]);
  const [articleError, setArticleError] = useState(false);
  const [articlesLoaded, setArticlesLoaded] = useState(false);
  const [articleAttempt, setArticleAttempt] = useState(0);
  const [prayerSearch, setPrayerSearch] = useState('');
  const navigate = useCallback((name, index) => {
    if (!routes.has(name)) return;
    const hash = '#' + name + (index === undefined ? '' : '/' + index);
    if (location.hash !== hash) location.hash = hash;
    else setLocationState(currentRoute());
    setMenuOpen(false); setSettingsOpen(false); setBarsHidden(false);
    window.scrollTo(0, 0);
  }, []);
  useEffect(() => {
    const change = () => {setLocationState(currentRoute()); setMenuOpen(false); setBarsHidden(false); window.scrollTo(0, 0);};
    window.addEventListener('hashchange', change);
    return () => window.removeEventListener('hashchange', change);
  }, []);
  useEffect(() => {
    document.documentElement.lang = language;
    saveValue('sm-phase3-lang', language);
  }, [language]);
  useEffect(() => {document.documentElement.style.setProperty('--font-scale', String(font)); saveValue('sm-font', String(font));}, [font]);
  useEffect(() => {document.body.classList.toggle('dark', dark); saveValue('sm-dark', dark ? '1' : '0');}, [dark]);
  useEffect(() => {
    document.body.classList.toggle('sm-tablet-nav-open', menuOpen);
    return () => document.body.classList.remove('sm-tablet-nav-open');
  }, [menuOpen]);
  useEffect(() => {
    document.body.classList.toggle('sm-inner-view', route !== 'home');
    document.body.classList.toggle('sm-home-view', route === 'home');
  }, [route]);
  useEffect(() => {
    let lastY = window.scrollY, frame;
    const scroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = null;
        const y = Math.max(0, window.scrollY), delta = y - lastY;
        if (y < 65 || settingsOpen || menuOpen || searchOpen) setBarsHidden(false);
        else if (Math.abs(delta) > 4) setBarsHidden(delta > 0 && y > 130);
        lastY = y;
      });
    };
    window.addEventListener('scroll', scroll, {passive: true});
    return () => {window.removeEventListener('scroll', scroll); if (frame) cancelAnimationFrame(frame);};
  }, [settingsOpen, menuOpen, searchOpen]);
  useEffect(() => {
    const elements = [document.querySelector('.top.home-top'), document.querySelector('.bottom')];
    elements.forEach(element => element?.classList.toggle('sm-scroll-hidden', barsHidden && !settingsOpen && !menuOpen && !searchOpen));
  }, [barsHidden, settingsOpen, menuOpen, searchOpen]);
  useEffect(() => {
    let alive = true;
    setArticleError(false);
    fetchArticles().then(value => {if (alive) {setPosts(value); setArticlesLoaded(true);}}).catch(() => {if (alive) setArticleError(true);});
    return () => {alive = false;};
  }, [articleAttempt]);
  const t = useCallback(text => translate(String(text ?? ''), language), [language]);
  const value = useMemo(() => ({route, id, language, setLanguage, t, navigate, font, dark, setDark, settingsOpen, setSettingsOpen, searchOpen, setSearchOpen, menuOpen, setMenuOpen, posts, articleError, articlesLoaded, prayerSearch, setPrayerSearch,
    changeFont: (delta, reset = false) => setFont(value => reset ? 1 : Math.max(0.8, Math.min(1.5, Math.round((value + delta) * 10) / 10))),
    retryArticles: () => setArticleAttempt(value => value + 1),
  }), [route, id, language, t, navigate, font, dark, settingsOpen, searchOpen, menuOpen, posts, articleError, articlesLoaded, prayerSearch]);
  let page;
  switch (route) {
    case 'steps': page = <Guides/>; break;
    case 'step': page = <Guides key={id} index={id}/>; break;
    case 'done': page = <Guides complete/>; break;
    case 'dua': page = <Prayers/>; break;
    case 'checklist': page = <Checklist/>; break;
    case 'faq': page = <FAQ key={id ?? 'all'} index={id}/>; break;
    case 'miqat': page = <Miqat/>; break;
    case 'ilm': page = <Obligations/>; break;
    case 'ilm-detail': page = <Obligations index={id}/>; break;
    case 'language': page = <Language/>; break;
    case 'articles': page = <ArticleList/>; break;
    case 'article': page = <ArticleReader id={id}/>; break;
    default: page = <><Html html={templates.hero}/><OfflineStatus/><PrayerTimes/><Html html={templates.tools}/><ArticleList home/></>;
  }
  const loading = <p className="sm-page-loading" role="status">{t('Memuatkan halaman…')}</p>;
  return <AppContext.Provider value={value}><div className="app"><Html html={templates.navigation}/><Html html={templates.header}/><main className="main" id="main">{route !== 'home' && <OfflineStatus compact/>}<Suspense fallback={loading}>{page}</Suspense></main><Html html={templates.footer}/></div>{searchOpen && <Suspense fallback={<div className="sm-search-loading" role="status">{t('Menyediakan carian…')}<button onClick={() => setSearchOpen(false)}>{t('Tutup')}</button></div>}><Search/></Suspense>}</AppContext.Provider>;
}
