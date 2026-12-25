import data from '../data/content.json';

const names = ['smExtraLabels', 'smI18n', 'smReligiousText', 'smDynamicText', 'smHomepageLabels', 'smGuideLabels', 'smPrayerPageLabels', 'smCoverageLabels', 'smArticleButtonLabels', 'smHomepageFullLabels'];
const dictionaries = Object.fromEntries(['en', 'id'].map(lang => [lang, Object.assign({}, ...names.map(name => data[name]?.[lang] || {}))]));
export function translate(text, language) {
  if (language === 'ms' || !text.trim()) return text;
  const translated = dictionaries[language]?.[text.trim()];
  return translated ? text.replace(text.trim(), translated) : text;
}
export function getGuides(language) {
  return language === 'en' ? data.smContentEn : language === 'id' ? data.smContentId : data.content;
}
export function getSteps(language) {
  return language === 'en' ? data.smGuideStepsEn : language === 'id' ? data.smGuideStepsId : data.steps;
}
export function getDuas(language) {
  return data.duas.map((dua, index) => {
    const translated = data.smDuaTranslations[language]?.[index];
    return translated ? {...dua, title: translated[0], ms: translated[1]} : dua;
  });
}
