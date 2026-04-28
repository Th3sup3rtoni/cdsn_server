export type CostFn = (params: number[]) => number;

export interface DEOptions {
  bounds: [number, number][];
  popSize?: number;
  maxIter?: number;
  F?: number;
  CR?: number;
  tol?: number;
}

export function differentialEvolution(
  fn: CostFn,
  options: DEOptions
): { params: number[]; cost: number; iterations: number } {
  const { bounds, popSize = 20, maxIter = 500, F = 0.8, CR = 0.9, tol = 1e-8 } = options;
  const n = bounds.length;
  const NP = Math.max(popSize, 4);

  const rand = (lo: number, hi: number) => lo + Math.random() * (hi - lo);
  const randInt = (hi: number) => Math.floor(Math.random() * hi);

  // Initialize population
  let pop = Array.from({ length: NP }, () =>
    bounds.map(([lo, hi]) => rand(lo, hi))
  );
  let costs = pop.map(fn);

  let iter = 0;
  while (iter < maxIter) {
    let improved = false;
    for (let i = 0; i < NP; i++) {
      // Pick 3 distinct random indices != i
      let a: number, b: number, c: number;
      do { a = randInt(NP); } while (a === i);
      do { b = randInt(NP); } while (b === i || b === a);
      do { c = randInt(NP); } while (c === i || c === a || c === b);

      const jRand = randInt(n);
      const trial = pop[i].map((xi, j) => {
        if (Math.random() < CR || j === jRand) {
          const v = pop[a][j] + F * (pop[b][j] - pop[c][j]);
          return Math.min(Math.max(v, bounds[j][0]), bounds[j][1]);
        }
        return xi;
      });

      const fc = fn(trial);
      if (fc <= costs[i]) {
        pop[i] = trial;
        costs[i] = fc;
        improved = true;
      }
    }

    const minCost = Math.min(...costs);
    const maxCost = Math.max(...costs);
    if (maxCost - minCost < tol) break;
    if (!improved && iter > 50) break;
    iter++;
  }

  const bestIdx = costs.indexOf(Math.min(...costs));
  return { params: pop[bestIdx], cost: costs[bestIdx], iterations: iter };
}
