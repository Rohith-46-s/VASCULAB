import type { ExperimentRecord } from './experiment';
const DB_NAME='vasculab-local';const DB_VERSION=4;const STORE='experiments';const PROJECTS='projects';const BIOLAB='biolabRuns';const ANATOMY_ASSETS='anatomyAssets';
function openDb():Promise<IDBDatabase>{return new Promise((resolve,reject)=>{if(typeof indexedDB==='undefined'){reject(new Error('IndexedDB is unavailable in this browser.'));return}const request=indexedDB.open(DB_NAME,DB_VERSION);request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains(STORE))db.createObjectStore(STORE,{keyPath:'id'});if(!db.objectStoreNames.contains(PROJECTS))db.createObjectStore(PROJECTS,{keyPath:'id'});if(!db.objectStoreNames.contains(BIOLAB))db.createObjectStore(BIOLAB,{keyPath:'id'});if(!db.objectStoreNames.contains(ANATOMY_ASSETS))db.createObjectStore(ANATOMY_ASSETS,{keyPath:'id'})};request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error??new Error('Could not open local experiment storage.'))})}
export async function listExperiments():Promise<ExperimentRecord[]>{const db=await openDb();try{return await new Promise((resolve,reject)=>{const request=db.transaction(STORE,'readonly').objectStore(STORE).getAll();request.onsuccess=()=>resolve((request.result as ExperimentRecord[]).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)));request.onerror=()=>reject(request.error)})}finally{db.close()}}
export async function putExperiment(record:ExperimentRecord):Promise<void>{const db=await openDb();try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction(STORE,'readwrite');tx.objectStore(STORE).put(record);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error??new Error('Experiment save was cancelled.'))})}finally{db.close()}}
export async function renameExperiment(id:string,name:string):Promise<ExperimentRecord>{const records=await listExperiments();const record=records.find(r=>r.id===id);if(!record)throw new Error('Saved experiment was not found.');const updated={...record,name:name.trim()||record.name,updatedAt:new Date().toISOString()};await putExperiment(updated);return updated}
export async function duplicateExperiment(id:string):Promise<ExperimentRecord>{const records=await listExperiments();const record=records.find(r=>r.id===id);if(!record)throw new Error('Saved experiment was not found.');const copy={...record,id:crypto.randomUUID(),name:`${record.name} copy`,createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()};await putExperiment(copy);return copy}
export async function deleteExperiment(id:string):Promise<void>{const db=await openDb();try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction(STORE,'readwrite');tx.objectStore(STORE).delete(id);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error)})}finally{db.close()}}
export async function deleteAllExperiments():Promise<void>{const db=await openDb();try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction(STORE,'readwrite');tx.objectStore(STORE).clear();tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error)})}finally{db.close()}}
export async function listProjects<T>():Promise<T[]>{const db=await openDb();try{return await new Promise((resolve,reject)=>{const request=db.transaction(PROJECTS,'readonly').objectStore(PROJECTS).getAll();request.onsuccess=()=>resolve(request.result as T[]);request.onerror=()=>reject(request.error)})}finally{db.close()}}
export async function putProject<T extends {id:string}>(project:T):Promise<void>{const db=await openDb();try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction(PROJECTS,'readwrite');tx.objectStore(PROJECTS).put(project);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error??new Error('Project save was cancelled.'))})}finally{db.close()}}
export async function deleteProject(id:string):Promise<void>{const db=await openDb();try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction(PROJECTS,'readwrite');tx.objectStore(PROJECTS).delete(id);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error)})}finally{db.close()}}
export async function deleteAllLocalData():Promise<void>{const db=await openDb();try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction([STORE,PROJECTS,BIOLAB,ANATOMY_ASSETS],'readwrite');tx.objectStore(STORE).clear();tx.objectStore(PROJECTS).clear();tx.objectStore(BIOLAB).clear();tx.objectStore(ANATOMY_ASSETS).clear();tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error)})}finally{db.close()}}
export type BioLabRun={id:string;workspace:'pharmacology'|'molecular';title:string;createdAt:string;inputs:Record<string,unknown>;outputs:Record<string,unknown>};
export async function listBioLabRuns():Promise<BioLabRun[]>{const db=await openDb();try{return await new Promise((resolve,reject)=>{const request=db.transaction(BIOLAB,'readonly').objectStore(BIOLAB).getAll();request.onsuccess=()=>resolve((request.result as BioLabRun[]).sort((a,b)=>b.createdAt.localeCompare(a.createdAt)));request.onerror=()=>reject(request.error)})}finally{db.close()}}
export async function putBioLabRun(run:BioLabRun):Promise<void>{const db=await openDb();try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction(BIOLAB,'readwrite');tx.objectStore(BIOLAB).put(run);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error??new Error('BioLab run save was cancelled.'))})}finally{db.close()}}
export async function deleteBioLabRun(id:string):Promise<void>{const db=await openDb();try{await new Promise<void>((resolve,reject)=>{const tx=db.transaction(BIOLAB,'readwrite');tx.objectStore(BIOLAB).delete(id);tx.oncomplete=()=>resolve();tx.onerror=()=>reject(tx.error)})}finally{db.close()}}

export type AnatomyAssetOrigin = 'generated' | 'imported' | 'reference';
export type AnatomyAssetRecord = {
  id: string;
  name: string;
  notes: string;
  origin: AnatomyAssetOrigin;
  format: 'glb' | 'stl';
  byteLength: number;
  data: ArrayBuffer;
  thumbnailDataUrl: string | null;
  modelId: string | null;
  modelName: string | null;
  inputMode: 'text-to-3d' | 'image-to-3d' | null;
  prompt: string | null;
  sourceCitation: string | null;
  license: string | null;
  disclaimer: string | null;
  createdAt: string;
  updatedAt: string;
};

export async function listAnatomyAssets(): Promise<AnatomyAssetRecord[]> {
  const db = await openDb();
  try {
    return await new Promise((resolve, reject) => {
      const request = db.transaction(ANATOMY_ASSETS, 'readonly').objectStore(ANATOMY_ASSETS).getAll();
      request.onsuccess = () =>
        resolve((request.result as AnatomyAssetRecord[]).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)));
      request.onerror = () => reject(request.error);
    });
  } finally {
    db.close();
  }
}

export async function getAnatomyAsset(id: string): Promise<AnatomyAssetRecord | null> {
  const db = await openDb();
  try {
    return await new Promise((resolve, reject) => {
      const request = db.transaction(ANATOMY_ASSETS, 'readonly').objectStore(ANATOMY_ASSETS).get(id);
      request.onsuccess = () => resolve((request.result as AnatomyAssetRecord | undefined) ?? null);
      request.onerror = () => reject(request.error);
    });
  } finally {
    db.close();
  }
}

export async function putAnatomyAsset(asset: AnatomyAssetRecord): Promise<void> {
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(ANATOMY_ASSETS, 'readwrite');
      tx.objectStore(ANATOMY_ASSETS).put(asset);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error ?? new Error('Anatomy asset save was cancelled.'));
    });
  } finally {
    db.close();
  }
}

export async function updateAnatomyAsset(
  id: string,
  patch: { name?: string; notes?: string }
): Promise<AnatomyAssetRecord> {
  const existing = await getAnatomyAsset(id);
  if (!existing) throw new Error('Saved anatomy asset was not found.');
  const updated: AnatomyAssetRecord = {
    ...existing,
    name: patch.name !== undefined ? patch.name.trim().slice(0, 120) || existing.name : existing.name,
    notes: patch.notes !== undefined ? patch.notes.slice(0, 2000) : existing.notes,
    updatedAt: new Date().toISOString(),
  };
  await putAnatomyAsset(updated);
  return updated;
}

export async function deleteAnatomyAsset(id: string): Promise<void> {
  const db = await openDb();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(ANATOMY_ASSETS, 'readwrite');
      tx.objectStore(ANATOMY_ASSETS).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}
