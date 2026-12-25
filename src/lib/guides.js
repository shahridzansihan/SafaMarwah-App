import data from '../generated/guides.json';
export function getGuides(language) {return language==='en'?data.smContentEn:language==='id'?data.smContentId:data.content;}
export function getSteps(language) {return language==='en'?data.smGuideStepsEn:language==='id'?data.smGuideStepsId:data.steps;}
