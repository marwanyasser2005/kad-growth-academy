import {team,can,signedIn} from './team.mjs';
import {T} from './store.mjs';
import {lessonCard,track,specialization} from './content.mjs';
export const staffOnly=()=>typeof document!=='undefined'&&Boolean(document.querySelector('meta[name="kad-staff"]'));
export const allows=id=>!staffOnly()||!!team.user?.pathway?.courses.includes(id);
export function blocked({row,params:{id,kind,ref}}){
 if(!staffOnly()||!signedIn())return false;
 const p=row.pattern;
 if(['/lesson/:id','/play/:id'].includes(p))return !allows(lessonCard(id)?.academy);
 if(p==='/academies/:id')return !allows(id);
 if(p==='/tracks/:id')return track(id)?.lessons.some(i=>!allows(lessonCard(i)?.academy));
 if(p==='/specializations/:id')return specialization(id)?.courses.some(x=>!allows(x));
 if(p==='/test/:kind/:ref')return !allows(['lesson','review'].includes(kind)?lessonCard(ref.split('.')[0])?.academy:ref.split('.')[0]);
 return false;
}
export const positionsLink=()=>`<a class="kad-path" href="#/positions"><b>${T('My position & courses','وظيفتي ودوراتي')}</b><span>${can('people')||can('admin')?T('Manage employee paths','إدارة مسارات الموظفين'):T('View my next steps','اعرض خطواتي التالية')}</span></a>`;
