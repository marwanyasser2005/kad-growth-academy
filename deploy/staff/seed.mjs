import {groups} from '../../src/core/positions.mjs';
const literal=v=>"'"+v.replaceAll("'","''")+"'";
console.log('insert into public.kad_positions values '+groups.flatMap(g=>g.jobs.map(j=>'('+[j.id,g.id,j.ar,j.en,g.source].map(literal).join(',')+')')).join(',\n')+' on conflict(id) do update set label_ar=excluded.label_ar,label_en=excluded.label_en,department=excluded.department,origin=excluded.origin;');
