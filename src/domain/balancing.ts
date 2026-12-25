import type { LBModel } from './types';

export interface BalancingResult {
  taktSec: number;
  totalCT: number;
  theoretical: number; // theoretical labor (workers)
  actualWorkers: number;
  efficiencyPct: number;
  balanceLossPct: number;
  vaCT: number;
  nvaCT: number;
  nnvaCT: number;
}

/** Yamazumi summary: takt = available time / demand; theoretical labor = total CT / takt. */
export function computeBalancing(model: LBModel): BalancingResult {
  const totalCT = model.stations.reduce((a, s) => a + (Number(s.ct) || 0), 0);
  const sumKind = (k: string) => model.stations.filter((s) => s.kind === k).reduce((a, s) => a + (Number(s.ct) || 0), 0);
  const actualWorkers = model.stations.reduce((a, s) => a + (Number(s.workers) || 0), 0);
  const taktSec = model.demand > 0 && model.availMin > 0 ? (model.availMin * 60) / model.demand : 0;
  const theoretical = taktSec > 0 ? totalCT / taktSec : 0;
  const efficiencyPct = actualWorkers > 0 ? Math.min(100, (theoretical / actualWorkers) * 100) : 0;
  return {
    taktSec: Math.round(taktSec * 10) / 10,
    totalCT: Math.round(totalCT * 10) / 10,
    theoretical: Math.round(theoretical * 100) / 100,
    actualWorkers,
    efficiencyPct: Math.round(efficiencyPct * 10) / 10,
    balanceLossPct: Math.round((100 - efficiencyPct) * 10) / 10,
    vaCT: sumKind('VA'),
    nvaCT: sumKind('NVA'),
    nnvaCT: sumKind('NNVA'),
  };
}

/** First kwRule whose keyword appears in text (case-insensitive) -> mode code, else null. */
export function suggestMode(text: string, rules: Array<{ keyword: string; mode: string }> | undefined): string | null {
  const hay = text.toLowerCase();
  for (const r of rules ?? []) {
    if (r.keyword.trim() && hay.includes(r.keyword.trim().toLowerCase())) return r.mode;
  }
  return null;
}
