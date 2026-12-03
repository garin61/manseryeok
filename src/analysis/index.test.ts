import { describe, expect, it } from 'vitest';
import { analyzeMingli, countElements, detectBranchRelations } from './index';
import type { FourPillars } from '../types';

const sample: FourPillars = {
  year:{heavenlyStem:'갑',earthlyBranch:'자'},
  month:{heavenlyStem:'병',earthlyBranch:'오'},
  day:{heavenlyStem:'무',earthlyBranch:'자'},
  hour:{heavenlyStem:'경',earthlyBranch:'오'},
};

describe('advanced mingli analysis', () => {
  it('counts all eight stem/branch elements', () => {
    const result=countElements(sample);
    expect(Object.values(result.counts).reduce((a,b)=>a+b,0)).toBe(8);
    expect(result.counts.목).toBe(1);
    expect(result.counts.수).toBe(2);
    expect(result.weighted.화).toBeGreaterThan(result.counts.화);
  });
  it('detects branch clash and preserves pillar positions', () => {
    const relations=detectBranchRelations(sample);
    expect(relations).toContainEqual({kind:'충',branches:['자','오'],positions:['year','month']});
    expect(relations.some(r=>r.kind==='충' && r.positions.includes('day'))).toBe(true);
  });
  it('returns a bounded, explicit low-confidence useful-god hypothesis', () => {
    const result=analyzeMingli(sample);
    expect(result.strength.level).toMatch(/very-weak|weak|balanced|strong|very-strong/);
    expect(result.usefulGods.confidence).toBe('low');
    expect(result.usefulGods.method).toBe('elementary-balance-v1');
    expect(result.limitations.length).toBeGreaterThan(0);
  });
});
