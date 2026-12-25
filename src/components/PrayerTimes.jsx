import React from 'react';
import {useEffect, useState} from 'react';
import {useApp} from '../lib/context';
import {readJSON, readValue, saveValue} from '../lib/storage';

const cities = [{id: 'makkah', name: 'Makkah', lat: 21.4225, lng: 39.8262}, {id: 'madinah', name: 'Madinah', lat: 24.4672, lng: 39.6111}];
const keys = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
const labels = {ms: ['Subuh', 'Zohor', 'Asar', 'Maghrib', 'Isyak'], id: ['Subuh', 'Zuhur', 'Asar', 'Magrib', 'Isya'], en: keys};
export function saudiDate(now = new Date()) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {timeZone: 'Asia/Riyadh', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'}).formatToParts(now).map(part => [part.type, part.value]));
  return {date: `${parts.year}-${parts.month}-${parts.day}`, api: `${parts.day}-${parts.month}-${parts.year}`, minutes: Number(parts.hour) * 60 + Number(parts.minute)};
}
const validRecord = record => typeof record?.date === 'string' && keys.every(key => /^([01]\d|2[0-3]):[0-5]\d$/.test(record?.times?.[key]));
function loadCached() {return Object.fromEntries(cities.map(city => [city.id, readJSON('sm-prayer-' + city.id, null, validRecord)]));}

export default function PrayerTimes() {
  const {language, t} = useApp();
  const [now, setNow] = useState(() => new Date());
  const [selected, setSelected] = useState(() => readValue('sm-prayer-selected-city', '') === 'madinah' ? 'madinah' : 'makkah');
  const [records, setRecords] = useState(loadCached);
  const [failed, setFailed] = useState({});
  const [refresh, setRefresh] = useState(0);
  const today = saudiDate(now);
  useEffect(() => {const timer = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(timer);}, []);
  useEffect(() => {
    let alive = true;
    const controllers = [], timers = [];
    for (const city of cities) {
      const cached = readJSON('sm-prayer-' + city.id, null, validRecord);
      if (cached?.date === today.date) continue;
      const controller = new AbortController(); controllers.push(controller);
      const timer = setTimeout(() => controller.abort(), 8500); timers.push(timer);
      fetch(`https://api.aladhan.com/v1/timings/${today.api}?latitude=${city.lat}&longitude=${city.lng}&method=4`, {signal: controller.signal, cache: 'no-store'})
        .then(response => {if (!response.ok) throw Error('Prayer API unavailable'); return response.json();})
        .then(data => {
          if (data.code !== 200 || !data.data?.timings) throw Error('Invalid prayer times');
          const times = Object.fromEntries(keys.map(key => [key, String(data.data.timings[key] || '').slice(0, 5)]));
          const record = {date: today.date, times};
          if (!validRecord(record)) throw Error('Invalid prayer times');
          if (alive) {saveValue('sm-prayer-' + city.id, JSON.stringify(record)); setRecords(value => ({...value, [city.id]: record})); setFailed(value => ({...value, [city.id]: false}));}
        })
        .catch(() => {if (alive) setFailed(value => ({...value, [city.id]: true}));})
        .finally(() => clearTimeout(timer));
    }
    return () => {alive = false; controllers.forEach(controller => controller.abort()); timers.forEach(clearTimeout);};
  }, [today.date, today.api, refresh]);
  useEffect(() => {const retry = () => setRefresh(value => value + 1); window.addEventListener('online', retry); return () => window.removeEventListener('online', retry);}, []);
  const locale = language === 'en' ? 'en-GB' : language === 'id' ? 'id-ID' : 'ms-MY';
  return <section className="prayer-widget" aria-labelledby="prayer-heading">
    <div className="prayer-head"><div><span className="prayer-eyebrow">SAFAMARWAH · LIVE PRAYER TIMES</span><h2 id="prayer-heading">{t('Waktu Solat')}</h2><span className="prayer-zone">{t('Waktu Saudi (UTC+3)')}</span></div></div>
    <div className="sm-saudi-clock" aria-label={t('Masa semasa di Arab Saudi')}><span className="sm-saudi-clock-label">{t('WAKTU SEMASA · ARAB SAUDI')}</span><div className="sm-saudi-clock-single"><strong id="sm-clock-saudi">{new Intl.DateTimeFormat('en-GB', {timeZone: 'Asia/Riyadh', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false}).format(now)}</strong></div><small id="sm-saudi-date">{new Intl.DateTimeFormat(locale, {timeZone: 'Asia/Riyadh', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'}).format(now)}</small></div>
    <div className="prayer-city-tabs" role="group" aria-label={t('Pilih bandar waktu solat')}>{cities.map(city => <button key={city.id} id={'prayer-tab-' + city.id} className={selected === city.id ? 'active' : ''} aria-pressed={selected === city.id} onClick={() => {setSelected(city.id); saveValue('sm-prayer-selected-city', city.id);}}>{city.name}</button>)}</div>
    <div className="prayer-cities">{cities.map(city => {
      const record = records[city.id];
      const isToday = record?.date === today.date;
      const next = isToday ? keys.findIndex(key => Number(record.times[key].slice(0, 2)) * 60 + Number(record.times[key].slice(3)) > today.minutes) : -1;
      return <article className="prayer-city" key={city.id} id={'prayer-' + city.id} hidden={selected !== city.id}><h3><span className="prayer-pin">◉</span> {city.name}</h3>{record ? <><div className="prayer-next"><span className="prayer-next-label">{next >= 0 ? (language === 'en' ? 'NEXT PRAYER · ' : language === 'id' ? 'SALAT BERIKUTNYA · ' : 'SOLAT SETERUSNYA · ') + labels[language][next] : t(isToday ? 'Solat hari ini selesai' : 'Waktu tersimpan')}</span>{next >= 0 && <strong className="prayer-next-time">{record.times[keys[next]]} <small>SA</small></strong>}</div><div className="prayer-times">{keys.map((key, index) => <div key={key} className={index === next ? 'is-next' : ''}><span className="prayer-time-symbol" aria-hidden="true">{['☀', '☀', '☀', '◒', '☾'][index]}</span><span>{labels[language][index]}</span><b>{record.times[key]}</b></div>)}</div><small className="prayer-date">{record.date}{!isToday && ' · ' + t('Data tersimpan')}</small></> : <p className="prayer-status">{t(failed[city.id] ? 'Waktu belum tersedia. Sambungkan internet.' : 'Memuat waktu solat…')}</p>}</article>;
    })}<p className="prayer-foot" id="prayer-foot">{t(Object.values(failed).some(Boolean) ? 'Sebahagian waktu menggunakan data tersimpan atau belum tersedia. Waktu Arab Saudi (UTC+3). Semak pengumuman masjid untuk iqamah.' : 'Sumber: AlAdhan · kaedah Umm al-Qura. Waktu Arab Saudi (UTC+3). Waktu iqamah mungkin berbeza.')}</p></div>
  </section>;
}
