import dictionaries from '../generated/labels.json';

export function translate(text, language) {
  if (language === 'ms' || !text.trim()) return text;
  const translated = dictionaries[language]?.[text.trim()];
  return translated ? text.replace(text.trim(), translated) : text;
}
