import data from '../generated/prayers.json';
export function getDuas(language) {return data.duas.map((dua,index)=>{const translated=data.smDuaTranslations[language]?.[index];return translated?{...dua,title:translated[0],ms:translated[1]}:dua;});}
