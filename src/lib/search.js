import {getGuides, getSteps} from './guides';
import {getDuas} from './prayers';
import references from '../generated/references.json';
import {plainText} from './articles';

export const searchCategories = ['guides', 'prayers', 'faq', 'references', 'articles'];
export function normalizeSearch(value) {
  return String(value).normalize('NFD').replace(/[\u0300-\u036f\u064b-\u065f\u0670\u06d6-\u06ed]/g, '').toLocaleLowerCase().replace(/['’‘`]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
}
export function buildSearchIndex(language, posts, translate) {
  const modules = [['checklist', 'Checklist', 'persediaan barang senarai semak'], ['miqat', 'Miqat & Peta', references.phase2Miqat.flat().join(' ')], ['ilm', 'Rukun & Wajib Umrah', references.smIlmTopics.map(topic => topic.title + ' ' + plainText(topic.content)).join(' ')], ['language', 'Bahasa', 'language english indonesia']];
  const guides = getGuides(language);
  return [
    ...getSteps(language).map((step, index) => ({category: 'guides', title: step[0], text: step.join(' ') + ' ' + guides[index].join(' '), route: 'step', id: index})),
    ...getDuas(language).map(dua => ({category: 'prayers', title: dua.title, text: [dua.title, dua.ms, dua.ar, dua.rumi, 'doa zikir'].join(' '), route: 'dua', prayer: dua.title})),
    ...(references.smFaqTranslations[language] || references.phase2Faq).map(([title, answer], index) => ({category: 'faq', title, text: title + ' ' + answer, route: 'faq', id: index})),
    ...modules.map(([route, title, text]) => ({category: 'references', title: translate(title), text: title + ' ' + text, route})),
    ...posts.map(post => ({category: 'articles', title: post.title, text: post.title + ' ' + post.labels.join(' ') + ' ' + plainText(post.html), route: 'article', id: post.id})),
  ].map((result, order) => ({...result, order, normalizedTitle: normalizeSearch(result.title), normalizedText: normalizeSearch(result.text)}));
}
export function findSearchResults(index, query) {
  const needle = normalizeSearch(query);
  if (!needle) return [];
  const tokens = needle.split(' ');
  return index.filter(result => tokens.every(token => result.normalizedText.includes(token))).map(result => ({...result, score: (result.normalizedTitle === needle ? 100 : result.normalizedTitle.includes(needle) ? 50 : 0) + tokens.filter(token => result.normalizedTitle.includes(token)).length * 10})).sort((a, b) => b.score - a.score || a.order - b.order);
}
