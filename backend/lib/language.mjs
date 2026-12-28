// The language of the request that is being answered. SQL reads it through shown_name(name,name_ar,name_en), so every list
// shows people's names in the language of the reader without a second query.
import {AsyncLocalStorage} from "node:async_hooks";
import {nameFor,namesOf} from "../../src/core/names.mjs";
const store=new AsyncLocalStorage();
export const inLanguage=(language,run)=>store.run(language,run);
export const language=()=>store.getStore()||"en";
export const shown=(name,ar,en,wanted=language())=>nameFor(namesOf({name:name||"",ar:ar||"",en:en||""}),wanted);
// For notices, which are stored in both languages.
export const bothNames=user=>({ar:shown(user?.name,user?.name_ar,user?.name_en,"ar"),en:shown(user?.name,user?.name_ar,user?.name_en,"en")});
export const personName=user=>shown(user?.name,user?.name_ar,user?.name_en);
