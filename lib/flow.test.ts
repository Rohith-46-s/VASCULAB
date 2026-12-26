import { describe, expect, it } from 'vitest';
import { calculateFlow } from './flow';
import { inputFromMm, percentageChange, sensitivity } from './experiment';

describe('Poiseuille educational flow model', () => {
  it('converts SI inputs using R = 8 μ L / (π r⁴) and Q = ΔP / R', () => {
    const r = calculateFlow({ radiusM: 0.004, lengthM: 0.08, viscosityPaS: 0.0035, pressureDifferencePa: 1333 });
    expect(r.resistancePaSM3).toBeCloseTo(2785211.504, 3);
    expect(r.flowM3S).toBeCloseTo(0.0004785992, 10);
  });
  it('rejects nonphysical inputs', () => {
    expect(() => calculateFlow({ radiusM: 0, lengthM: 1, viscosityPaS: 1, pressureDifferencePa: 1 })).toThrow();
    expect(() => calculateFlow({ radiusM: 1, lengthM: -1, viscosityPaS: 1, pressureDifferencePa: 1 })).toThrow();
    expect(() => calculateFlow({ radiusM: 1, lengthM: 1, viscosityPaS: 0, pressureDifferencePa: 1 })).toThrow();
    expect(() => calculateFlow({ radiusM: 1, lengthM: 1, viscosityPaS: 1, pressureDifferencePa: -1 })).toThrow();
  });
  it('rejects values that overflow or underflow the equation',()=>{
    expect(()=>calculateFlow({radiusM:Number.MIN_VALUE,lengthM:1,viscosityPaS:1,pressureDifferencePa:1})).toThrow(/stable numeric range/);
    expect(()=>calculateFlow({radiusM:Number.MAX_VALUE,lengthM:1,viscosityPaS:1,pressureDifferencePa:1})).toThrow(/stable numeric range/);
  });
  it('converts millimeters to SI meters without changing viscosity or pressure units',()=>{
    expect(inputFromMm(4,80,.0035,1333)).toEqual({radiusM:.004,lengthM:.08,viscosityPaS:.0035,pressureDifferencePa:1333});
  });
  it('captures fourth-power radius sensitivity deterministically',()=>{
    const base={radiusM:.004,lengthM:.08,viscosityPaS:.0035,pressureDifferencePa:1000};
    const points=sensitivity(base,'radiusM',[.004,.008]);
    expect(points[1].resistancePaSM3).toBeCloseTo(points[0].resistancePaSM3/16,5);
    expect(points[1].flowM3S).toBeCloseTo(points[0].flowM3S*16,8);
  });
  it('returns undefined rather than dividing by a zero baseline',()=>expect(percentageChange(0,2)).toBeNull());
});
