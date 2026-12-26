import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import { deleteAllExperiments, deleteExperiment, deleteAllLocalData, deleteProject, duplicateExperiment, listBioLabRuns, deleteBioLabRun, putBioLabRun, listExperiments, listProjects, putExperiment, putProject, renameExperiment } from './experiment-store';
import { makeExperiment, inputFromMm } from './experiment';

const create=()=>makeExperiment({name:'IndexedDB run',description:'Persistence test',researchQuestion:'Can local records reopen?',baseline:inputFromMm(4,80,.0035,1000),modified:inputFromMm(3,80,.0035,1000),mesh:null,inputSource:'User specified'});
afterEach(async()=>{await deleteAllLocalData()});
describe('local experiment persistence',()=>{
 it('saves, loads, renames, duplicates, reopens and deletes records',async()=>{
  const first=create();await putExperiment(first);expect((await listExperiments()).map(r=>r.id)).toContain(first.id);
  const renamed=await renameExperiment(first.id,'Renamed run');expect(renamed.name).toBe('Renamed run');
  const copy=await duplicateExperiment(first.id);expect(copy.id).not.toBe(first.id);expect(copy.name).toBe('Renamed run copy');
  const reopened=(await listExperiments()).find(r=>r.id===copy.id);expect(reopened?.baselineResult.flowM3S).toBe(first.baselineResult.flowM3S);
  await deleteExperiment(first.id);expect((await listExperiments()).map(r=>r.id)).toEqual([copy.id]);
 });
 it('clears every saved record',async()=>{await putExperiment(create());await putExperiment(create());await deleteAllExperiments();expect(await listExperiments()).toEqual([])});
 it('stores, reopens, deletes project snapshots and clears all local data',async()=>{const project={id:'project-1',name:'Portable project'};await putProject(project);expect(await listProjects<typeof project>()).toEqual([project]);await deleteProject(project.id);expect(await listProjects()).toEqual([]);await putProject(project);await putExperiment(create());await deleteAllLocalData();expect(await listProjects()).toEqual([]);expect(await listExperiments()).toEqual([])});
 it('stores, reloads, deletes and clears BioLab experiment history',async()=>{const run={id:'bio-1',workspace:'molecular' as const,title:'Synthetic PCR',createdAt:'2026-12-26T00:00:00.000Z',inputs:{cycles:24,template:'ATGC'},outputs:{productLength:4,simulated:true}};await putBioLabRun(run);expect(await listBioLabRuns()).toEqual([run]);await deleteBioLabRun(run.id);expect(await listBioLabRuns()).toEqual([]);await putBioLabRun(run);await deleteAllLocalData();expect(await listBioLabRuns()).toEqual([])});
});
