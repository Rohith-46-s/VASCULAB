import { describe, expect, it } from 'vitest';
import { retrieveLearningSources } from './learning-knowledge';

describe('learning knowledge retrieval', () => {
  it('retrieves specific source summaries and source metadata for aortic dissection questions', () => {
    const sources = retrieveLearningSources('How are true and false lumens formed in an aortic dissection?');
    expect(sources.map((source) => source.id)).toContain('aortic-dissection');
    expect(sources[0]?.url).toMatch(/^https:\/\//);
    expect(sources[0]?.section).toBeTruthy();
    expect(sources[0]?.relevance).toBeGreaterThan(0);
  });
  it('returns no invented reference when query terms have no knowledge match', () => {
    expect(retrieveLearningSources('qzxwvv kktpl')).toEqual([]);
  });
  it('ranks Poiseuille material for radius and resistance questions', () => {
    expect(retrieveLearningSources('Why does radius strongly affect Poiseuille resistance?')[0]?.id).toBe('poiseuille');
  });
  it('retrieves molecular biology and pharmacology references for BioLab topics', () => {
    expect(retrieveLearningSources('How does DNA transcription and translation work?').some((source) => source.organization.includes('OpenStax'))).toBe(true);
    expect(retrieveLearningSources('How does albuterol activate the beta2 receptor?').some((source) => source.organization.includes('DailyMed'))).toBe(true);
  });
});
