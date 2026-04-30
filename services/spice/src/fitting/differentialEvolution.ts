export type CostFn = (params: number[]) => number;

/** Настройки алгоритма дифференциальной эволюции. */
export interface DEOptions {
  /** Границы поиска для каждого параметра: [[lo, hi], ...] */
  bounds: [number, number][];
  /** Размер популяции (по умолчанию 20, минимум 4) */
  popSize?: number;
  /** Максимальное число поколений (по умолчанию 500) */
  maxIter?: number;
  /** Масштабирующий фактор мутации F ∈ (0, 2] (по умолчанию 0.8) */
  F?: number;
  /** Вероятность кроссинговера CR ∈ [0, 1] (по умолчанию 0.9) */
  CR?: number;
  /** Порог сходимости по разбросу стоимости (по умолчанию 1e-8) */
  tol?: number;
}

/**
 * Дифференциальная эволюция — глобальный стохастический оптимизатор.
 * На каждой итерации для каждого индивида популяции генерируется пробный вектор
 * через мутацию (DE/rand/1) и кроссинговер; если пробный вектор лучше — заменяет текущий.
 * Алгоритм реализован с нуля без внешних зависимостей.
 *
 * @param fn - целевая функция
 * @param options - параметры алгоритма (обязательно bounds)
 * @returns { params, cost, iterations } — лучший найденный вектор параметров
 */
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
