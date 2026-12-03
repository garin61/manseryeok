import type { EarthlyBranch, FiveElement, FourPillars } from '../types';
import { ELEMENT_CONTROLS, ELEMENT_GENERATES } from '../constants';
import { getHeavenlyStemElement, getEarthlyBranchElement } from '../elements';
import type { AdvancedMingliAnalysis, AnalysisOptions, BranchRelation, ElementCounts, StrengthLevel, UsefulGodAnalysis } from './types';

const ELEMENTS: FiveElement[] = ['목', '화', '토', '금', '수'];
const MONTH_SEASON: Record<EarthlyBranch, FiveElement> = {
  인:'목', 묘:'목', 진:'토', 사:'화', 오:'화', 미:'토',
  신:'금', 유:'금', 술:'토', 해:'수', 자:'수', 축:'토',
};
const EMPTY_COUNTS = (): ElementCounts => ({ 목:0, 화:0, 토:0, 금:0, 수:0 });
const positions = ['year','month','day','hour'] as const;

function add(map: ElementCounts, element: FiveElement, amount: number): void { map[element] += amount; }
function isSameOrGenerating(source: FiveElement, target: FiveElement): boolean {
  return source === target || ELEMENT_GENERATES[source] === target;
}
function classify(score: number): StrengthLevel {
  if (score <= -7) return 'very-weak';
  if (score <= -2) return 'weak';
  if (score <  3) return 'balanced';
  if (score < 8) return 'strong';
  return 'very-strong';
}

export function countElements(pillars: FourPillars, options: AnalysisOptions = {}) {
  const counts = EMPTY_COUNTS();
  const weighted = EMPTY_COUNTS();
  const stemWeight = options.weights?.stem ?? 1;
  const branchWeight = options.weights?.branch ?? 1;
  const monthWeight = options.weights?.monthBranch ?? 2;
  for (const key of positions) {
    const pillar = pillars[key];
    const stemElement = getHeavenlyStemElement(pillar.heavenlyStem);
    const branchElement = getEarthlyBranchElement(pillar.earthlyBranch);
    add(counts, stemElement, 1); add(counts, branchElement, 1);
    add(weighted, stemElement, stemWeight);
    add(weighted, branchElement, key === 'month' ? monthWeight : branchWeight);
  }
  return { counts, weighted };
}

export function analyzeStrength(pillars: FourPillars) {
  const dayElement = getHeavenlyStemElement(pillars.day.heavenlyStem);
  const seasonElement = MONTH_SEASON[pillars.month.earthlyBranch];
  const monthCommand = isSameOrGenerating(seasonElement, dayElement) ? '득령' : '실령';
  let support = 0; let drain = 0;
  for (const key of positions) {
    const p = pillars[key];
    for (const el of [getHeavenlyStemElement(p.heavenlyStem), getEarthlyBranchElement(p.earthlyBranch)]) {
      if (el === dayElement || ELEMENT_GENERATES[el] === dayElement) support += 1;
      else drain += 1;
    }
  }
  const score = support - drain + (monthCommand === '득령' ? 3 : -3);
  const level = classify(score);
  return {
    score, level, support, drain, monthCommand,
    explanation: [`월지 계절 오행(${seasonElement}) 기준 ${monthCommand}`, `일간 지원 요소 ${support}개, 소모·제어 요소 ${drain}개`, `간이 균형 점수 ${score}점`],
  };
}

const PAIRS: Array<[BranchRelation['kind'], EarthlyBranch, EarthlyBranch]> = [
  ['충','자','오'],['충','축','미'],['충','인','신'],['충','묘','유'],['충','진','술'],['충','사','해'],
  ['육합','자','축'],['육합','인','해'],['육합','묘','술'],['육합','진','유'],['육합','사','신'],['육합','오','미'],
  ['파','자','유'],['파','축','진'],['파','인','해'],['파','묘','오'],['파','사','신'],['파','미','술'],
  ['해','자','미'],['해','축','오'],['해','인','사'],['해','묘','진'],['해','신','해'],['해','유','술'],
];
export function detectBranchRelations(pillars: FourPillars): BranchRelation[] {
  const entries = positions.map(position => ({ position, branch: pillars[position].earthlyBranch }));
  const result: BranchRelation[] = [];
  for (let i=0;i<entries.length;i++) for(let j=i+1;j<entries.length;j++) {
    const a=entries[i], b=entries[j];
    for (const [kind,left,right] of PAIRS) {
      if ((a.branch===left && b.branch===right)||(a.branch===right && b.branch===left)) {
        result.push({kind,branches:[a.branch,b.branch],positions:[a.position,b.position]});
      }
    }
  }
  const trines: Array<[EarthlyBranch,EarthlyBranch,EarthlyBranch]> = [
    ['신','자','진'],['해','묘','미'],['인','오','술'],['사','유','축'],
  ];
  for (const triple of trines) {
    const found=entries.filter(e=>triple.includes(e.branch));
    if (new Set(found.map(e=>e.branch)).size===3) result.push({kind:'삼합',branches:found.map(e=>e.branch),positions:found.map(e=>e.position)});
  }
  return result;
}

function chooseUsefulGods(pillars: FourPillars, strength: ReturnType<typeof analyzeStrength>): UsefulGodAnalysis {
  const day = getHeavenlyStemElement(pillars.day.heavenlyStem);
  const strong = strength.level === 'strong' || strength.level === 'very-strong';
  const candidates = strong
    ? ELEMENTS.filter(e => ELEMENT_CONTROLS[day] === e || ELEMENT_GENERATES[day] === e)
    : ELEMENTS.filter(e => e === day || ELEMENT_GENERATES[e] === day);
  const yongsin = candidates[0] ?? day;
  const huisin = candidates.find(e => e !== yongsin) ?? ELEMENT_GENERATES[yongsin];
  const gisin = ELEMENTS.find(e => e !== yongsin && e !== huisin && (strong ? e===day || ELEMENT_GENERATES[e]===day : e!==day && ELEMENT_GENERATES[day]!==e)) ?? ELEMENT_CONTROLS[yongsin];
  return {
    method:'elementary-balance-v1', yongsin, huisin, gisin, candidates,
    confidence:'low',
    explanation:[
      '오행 개수와 월지 계절, 일간의 생극 관계만 사용하는 1차 후보 산출입니다.',
      '격국·조후·통근·투간·합화·공망·지장간의 왕쇠를 종합한 전통 용신 판정은 아직 적용하지 않았습니다.',
    ],
  };
}

export function analyzeMingli(pillars: FourPillars, options: AnalysisOptions = {}): AdvancedMingliAnalysis {
  return {
    elementScore: countElements(pillars, options),
    strength: analyzeStrength(pillars),
    relations: detectBranchRelations(pillars),
    usefulGods: chooseUsefulGods(pillars, analyzeStrength(pillars)),
    limitations:[
      '본 모듈은 전통 명리학의 여러 학파 중 하나를 확정적으로 구현한 것이 아닌 초기 분석 휴리스틱입니다.',
      '격국·조후·지장간 기반 신강약·용신은 별도 규칙 데이터와 교차 검증을 거쳐 후속 구현해야 합니다.',
      '합화·형의 세부 규칙, 방합, 원진, 귀문관살 및 신살은 이 버전의 분석 범위에 포함되지 않습니다.',
    ],
  };
}
