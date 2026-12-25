import fs from 'node:fs';
const source=JSON.parse(fs.readFileSync('src/data/content.json','utf8'));
const groups={
  guides:['steps','content','smContentEn','smContentId','smGuideStepsEn','smGuideStepsId'],
  prayers:['duas','smDuaTranslations'],
  references:['phaseChecklist','smFaqTranslations','phase2Faq','phase2Miqat','smIlmTopics'],
};
fs.mkdirSync('src/generated',{recursive:true});
for(const [file,keys] of Object.entries(groups))fs.writeFileSync(`src/generated/${file}.json`,JSON.stringify(Object.fromEntries(keys.map(key=>[key,source[key]]))));
const names=['smExtraLabels','smI18n','smReligiousText','smDynamicText','smHomepageLabels','smGuideLabels','smPrayerPageLabels','smCoverageLabels','smArticleButtonLabels','smHomepageFullLabels'];
const labels=Object.fromEntries(['en','id'].map(language=>[language,Object.assign({},...names.map(name=>source[name]?.[language]||{}))]));
fs.writeFileSync('src/generated/labels.json',JSON.stringify(labels));
console.log('Prepared feature content and deduplicated translation dictionaries.');
