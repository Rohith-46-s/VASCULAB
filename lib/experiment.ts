import { calculateFlow, type FlowInputs } from './flow';

export const FORMULA_VERSION = 'poiseuille-rigid-cylinder-v1';
export type Scenario = FlowInputs;
export type ScenarioResult = ReturnType<typeof calculateFlow>;
export type MeshReference = { surfaceAreaMm2:number; enclosedVolumeMm3:number|null; boundsMm:[number,number,number] };
export type ExperimentRecord = {
  id:string; name:string; description:string; researchQuestion:string; createdAt:string; updatedAt:string;
  formulaVersion:string; inputSource:string; sourceProjectDescription:string; mesh:MeshReference|null;
  baseline:Scenario; modified:Scenario; baselineResult:ScenarioResult; modifiedResult:ScenarioResult;
  comparison:{resistanceChangePct:number|null;flowChangePct:number|null};
  assumptions:string[]; validationWarnings:string[];
};
export type InputKey=keyof Scenario;

export function inputFromMm(radiusMm:number,lengthMm:number,viscosityPaS:number,pressurePa:number):Scenario {
  const converted={radiusM:radiusMm/1000,lengthM:lengthMm/1000,viscosityPaS,pressureDifferencePa:pressurePa};
  calculateFlow(converted);
  return converted;
}
export function percentageChange(base:number,next:number):number|null { if(!Number.isFinite(base)||!Number.isFinite(next)||base===0)return null;return (next-base)/Math.abs(base)*100; }
export function sensitivity(base:Scenario,key:InputKey,values:number[]){return values.map(value=>{const parameters={...base,[key]:value};const result=calculateFlow(parameters);return {value,resistancePaSM3:result.resistancePaSM3,flowM3S:result.flowM3S,flowMlS:result.flowMlS}})}
export function makeExperiment(input:{name:string;description:string;researchQuestion:string;baseline:Scenario;modified:Scenario;mesh:MeshReference|null;inputSource:string;sourceProjectDescription?:string;id?:string;createdAt?:string}):ExperimentRecord {
  const baselineResult=calculateFlow(input.baseline),modifiedResult=calculateFlow(input.modified);
  const now=new Date().toISOString();
  const validationWarnings=input.mesh?(input.mesh.enclosedVolumeMm3===null?['Mesh is not closed; enclosed volume is unavailable.']:[]):['No reconstructed mesh is attached; geometric inputs remain hypothetical and user-selected.'];
  return {id:input.id??crypto.randomUUID(),name:input.name.trim()||'Untitled experiment',description:input.description.trim(),researchQuestion:input.researchQuestion.trim(),createdAt:input.createdAt??now,updatedAt:now,formulaVersion:FORMULA_VERSION,inputSource:input.inputSource,sourceProjectDescription:input.sourceProjectDescription??'No verified local imaging project attached.',mesh:input.mesh,baseline:input.baseline,modified:input.modified,baselineResult,modifiedResult,comparison:{resistanceChangePct:percentageChange(baselineResult.resistancePaSM3,modifiedResult.resistancePaSM3),flowChangePct:percentageChange(baselineResult.flowM3S,modifiedResult.flowM3S)},assumptions:['Steady flow','Rigid cylindrical vessel','Simplified laminar-flow model','No complex vascular geometry CFD','No patient-specific physiological prediction'],validationWarnings};
}
