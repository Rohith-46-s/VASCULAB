import { describe, expect, it } from 'vitest';
import { makeExperiment, inputFromMm, percentageChange } from './experiment';
import { buildReportText, serializeExperimentCsv, serializeExperimentJson, REPORT_DISCLAIMER } from './report';

function fixture(){return makeExperiment({name:'Radius trial',description:'Hypothetical narrowing',researchQuestion:'How does radius affect flow?',baseline:inputFromMm(4,80,.0035,1333),modified:inputFromMm(3,80,.0035,1333),mesh:{surfaceAreaMm2:2000,enclosedVolumeMm3:5000,boundsMm:[50,20,10]},inputSource:'User-specified radius and length'})}
describe('reproducible experiment and report data',()=>{
 it('stores deterministic baseline and modified outputs with a formula version',()=>{const experiment=fixture();expect(experiment.formulaVersion).toContain('poiseuille');expect(experiment.baselineResult.flowM3S).toBeGreaterThan(experiment.modifiedResult.flowM3S);expect(experiment.mesh?.boundsMm[0]).toBe(50)});
 it('computes percent change and handles zero baselines safely',()=>{expect(percentageChange(2,3)).toBe(50);expect(percentageChange(0,1)).toBeNull()});
 it('exports valid JSON containing exact stored outputs and disclaimer',()=>{const e=fixture(),json=serializeExperimentJson(e),parsed=JSON.parse(json);expect(parsed.experiment.baselineResult.flowM3S).toBe(e.baselineResult.flowM3S);expect(parsed.reportDisclaimer).toBe(REPORT_DISCLAIMER)});
 it('exports baseline and modified CSV values from the calculation record',()=>{const e=fixture(),csv=serializeExperimentCsv(e);expect(csv).toContain(String(e.baselineResult.flowM3S));expect(csv).toContain(String(e.modifiedResult.flowM3S));expect(csv.split('\r\n')).toHaveLength(3)});
 it('includes the scientific outputs and disclaimer in the PDF source text',()=>{const e=fixture(),text=buildReportText(e);expect(text).toContain(String(e.baselineResult.flowM3S));expect(text).toContain(REPORT_DISCLAIMER)});
});
