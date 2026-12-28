// Company documents: stored with access rights, cut into passages, and found by words, by meaning, or both.
import {randomBytes} from "node:crypto";
import {terms} from "../../src/core/search.mjs";
import {systemPrompt} from "./ai-prompts.mjs";
import {chunk,extract} from "./extract.mjs";
const indexWords=text=>{const t=terms(text);return [...t.words,...[...t.marks].map(m=>`syn${m.slice(1)}`)].join(" ");};
// The rights are part of every query. A passage from a document that a person may not read is never loaded.
const ALLOWED="d.status='approved' AND (?=1 OR d.audience='[]' OR EXISTS(SELECT 1 FROM json_each(d.audience) a WHERE a.value=?))";
export function createDocuments({all,run,ai,log=()=>{}}){
  async function index(documentId,name,buffer){
    const {type,sections}=await extract(name,buffer),parts=chunk(sections);let vectors=null;try{vectors=await ai.embed(parts.map(p=>`${p.section}\n${p.text}`));}catch(error){log(error);}
    return {type,parts,save(){for(const [i,p] of parts.entries()){const {lastInsertRowid}=run("INSERT INTO document_chunks(document_id,position,section,text,embedding) VALUES(?,?,?,?,?)",documentId,i,p.section,p.text,vectors?Buffer.from(vectors[i].buffer):null);run("INSERT INTO chunk_index(rowid,words) VALUES(?,?)",lastInsertRowid,indexWords(`${p.section} ${p.text}`));}}};
  }
  function drop(documentId){for(const row of all("SELECT id FROM document_chunks WHERE document_id=?",documentId))run("DELETE FROM chunk_index WHERE rowid=?",row.id);run("DELETE FROM document_chunks WHERE document_id=?",documentId);}
  async function find(question,{department="",everything=false,limit=6}={}){
    const rights=[everything?1:0,department],t=terms(question),wanted=[...new Set([...t.words.filter(w=>w.length>1),...[...t.marks].map(m=>`syn${m.slice(1)}`)])].slice(0,24),fields="c.id,c.document_id documentId,c.section,c.text,d.title,d.version,d.updated_at updatedAt,d.review_at reviewAt";
    const byWords=wanted.length?all(`SELECT ${fields} FROM chunk_index JOIN document_chunks c ON c.id=chunk_index.rowid JOIN documents d ON d.id=c.document_id WHERE chunk_index MATCH ? AND ${ALLOWED} ORDER BY bm25(chunk_index) LIMIT 30`,wanted.map(w=>`"${w.replace(/"/g,"")}"`).join(" OR "),...rights):[];
    let byMeaning=[];
    if(ai.hasEmbeddings()){try{const [v]=await ai.embed([question]);byMeaning=all(`SELECT ${fields},c.embedding FROM document_chunks c JOIN documents d ON d.id=c.document_id WHERE c.embedding IS NOT NULL AND ${ALLOWED}`,...rights).map(({embedding,...row})=>{const e=new Float32Array(embedding.buffer.slice(embedding.byteOffset,embedding.byteOffset+embedding.byteLength));let score=0;for(let i=0;i<e.length&&i<v.length;i++)score+=e[i]*v[i];return {...row,score};}).filter(r=>r.score>.25).sort((a,b)=>b.score-a.score).slice(0,30);}catch(error){log(error);}}
    // Reciprocal rank fusion: a passage that both searches like comes first.
    const points=new Map();for(const list of [byWords,byMeaning])list.forEach((row,i)=>{const p=points.get(row.id)||{row,score:0};p.score+=1/(60+i);points.set(row.id,p);});
    return [...points.values()].sort((a,b)=>b.score-a.score).slice(0,limit).map(({row:{score:_,...row}})=>row);
  }
  async function answer({userId,question,passages,signal}){
    if(!ai.enabled()||!passages.length)return "";const nonce=randomBytes(6).toString("hex");
    const result=await ai.complete({userId,signal,tool:"documents",system:systemPrompt("documents",{nonce}),messages:[{role:"user",content:`PASSAGES-${nonce}\n${passages.map((p,i)=>`[${i+1}] ${p.title}${p.section?`, ${p.section}`:""}\n${p.text}`).join("\n\n")}\nPASSAGES-${nonce}\n\nQuestion: ${question}`}]});
    // An answer without a valid reference is not shown: the passages speak for themselves.
    const cited=[...result.text.matchAll(/\[(\d{1,2})\]/g)].map(m=>Number(m[1]));return cited.length&&cited.every(n=>n>=1&&n<=passages.length)?result.text:"";
  }
  return {index,drop,find,answer};
}
