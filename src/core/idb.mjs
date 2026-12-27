// Durable copy of each learning record. localStorage is the working copy because it is synchronous;
// this copy restores the record when localStorage is cleared or damaged.
const DB_NAME="kad_growth_v2",DB_VERSION=4,SNAPSHOTS="snapshots",PERSONAL="kad-growth.open.v1";
const LEGACY_STORES=["profile","preferences","lessonProgress","videoProgress","quizAttempts","reflections","notes","bookmarks","unitProgress","practices","assessments","capstone","achievements","contentOverrides","metadata"];
// Release 2.1 split one record over many stores and never read them back. Rebuild it once.
export function recordFromLegacy(parts){
  const meta=parts.metadata;if(!meta)return null;
  const overrides=parts.contentOverrides||{};
  return {
    schemaVersion:2,updatedAt:meta.updatedAt||null,migratedFrom:meta.migratedFrom||null,lastLesson:meta.lastLesson||null,issues:meta.issues||[],
    ...(meta.deviceProfileId?{deviceProfileId:meta.deviceProfileId}:{}),
    profile:parts.profile||{},...(parts.preferences||{}),progress:parts.lessonProgress||{},quizDrafts:parts.quizAttempts||{},notes:parts.notes||[],saved:parts.bookmarks||[],
    unitProgress:parts.unitProgress||{},practices:parts.practices||{},assessments:parts.assessments||{},...(parts.capstone?{capstone:parts.capstone}:{}),
    contentOverrides:overrides.content||{},questionOverrides:overrides.questions||{},lessonFlags:overrides.flags||{}
  };
}
function openDb(){
  return new Promise((resolve,reject)=>{
    let request;
    try{const idb=globalThis.indexedDB;if(!idb)throw new Error("IndexedDB is unavailable");request=idb.open(DB_NAME,DB_VERSION);}catch(error){reject(error);return;}
    request.onupgradeneeded=()=>{
      const db=request.result,tx=request.transaction,old=LEGACY_STORES.filter(name=>db.objectStoreNames.contains(name));
      const target=db.objectStoreNames.contains(SNAPSHOTS)?tx.objectStore(SNAPSHOTS):db.createObjectStore(SNAPSHOTS);
      if(!old.length)return;
      const parts={};let waiting=old.length;
      for(const name of old){
        const get=tx.objectStore(name).get("state");
        get.onsuccess=()=>{
          parts[name]=get.result;if(--waiting)return;
          const record=recordFromLegacy(parts);if(record)target.put(record,PERSONAL);
          for(const store of old)db.deleteObjectStore(store);
        };
      }
    };
    request.onsuccess=()=>{request.result.onversionchange=()=>request.result.close();resolve(request.result);};
    request.onerror=()=>reject(request.error||new Error("IndexedDB open failed"));
    request.onblocked=()=>reject(new Error("IndexedDB is in use by another tab"));
  });
}
async function withStore(mode,action){
  const db=await openDb();
  try{
    return await new Promise((resolve,reject)=>{
      const tx=db.transaction(SNAPSHOTS,mode),request=action(tx.objectStore(SNAPSHOTS));
      tx.oncomplete=()=>resolve(request.result);tx.onerror=tx.onabort=()=>reject(tx.error||new Error("IndexedDB failed"));
    });
  }finally{db.close();}
}
export const readSnapshot=async key=>(await withStore("readonly",store=>store.get(key)))||null;
export const writeSnapshot=(key,state)=>withStore("readwrite",store=>store.put(JSON.parse(JSON.stringify(state)),key));
export const deleteSnapshot=key=>withStore("readwrite",store=>store.delete(key));
export async function requestPersistence(){
  try{
    const storage=globalThis.navigator?.storage;if(!storage?.persist)return {supported:false,persisted:null};
    return {supported:true,persisted:await storage.persisted()||await storage.persist()};
  }catch{return {supported:false,persisted:null};}
}
export async function storageHealth(key){
  const health={indexedDB:false,lastSave:null,persistSupported:false,persisted:null,usage:null};
  try{health.lastSave=(await readSnapshot(key))?.updatedAt||null;health.indexedDB=true;}catch{}
  const persist=await requestPersistence();health.persistSupported=persist.supported;health.persisted=persist.persisted;
  try{health.usage=(await globalThis.navigator?.storage?.estimate?.())?.usage??null;}catch{}
  return health;
}
