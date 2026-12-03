import type { EarthlyBranch, FiveElement, FourPillars } from '../types';
import { ELEMENT_CONTROLS, ELEMENT_GENERATES } from '../constants';
import { getHeavenlyStemElement, getEarthlyBranchElement } from '../elements';

export type ElementCounts = Record<FiveElement, number>;
export type StrengthLevel = 'very-weak' | 'weak' | 'balanced' | 'strong' | 'very-strong';
export type RelationKind = '충' | '형' | '파' | '해' | '육합' | '삼합' | '방합';
export interface BranchRelation { kind: RelationKind; branches: EarthlyBranch[]; positions: string[]; }
export interface ElementScore { counts: ElementCounts; weighted: ElementCounts; }
export interface StrengthAnalysis {
  score: number;
  level: StrengthLevel;
  support: number;
  drain: number;
  monthCommand: '득령' | '실령';
  explanation: string[];
}
export interface UsefulGodAnalysis {
  method: 'elementary-balance-v1';
  yongsin: FiveElement;
  huisin: FiveElement;
  gisin: FiveElement;
  candidates: FiveElement[];
  confidence: 'low' | 'medium';
  explanation: string[];
}
export interface AdvancedMingliAnalysis {
  elementScore: ElementScore;
  strength: StrengthAnalysis;
  relations: BranchRelation[];
  usefulGods: UsefulGodAnalysis;
  limitations: string[];
}
export interface AnalysisOptions { weights?: Partial<Record<'stem' | 'branch' | 'monthBranch', number>>; }
export type PillarsInput = Pick<FourPillars, 'year' | 'month' | 'day' | 'hour'>;
