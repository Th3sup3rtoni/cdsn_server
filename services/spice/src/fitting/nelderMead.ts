export type CostFn = (params: number[]) => number;

/**
 * Оптимизатор Нелдера-Мида (downhill simplex) — безградиентный локальный метод.
 * Строит симплекс из n+1 точек и итерационно уменьшает его, отражая, расширяя
 * или сжимая худшую вершину. Хорошо работает для малого числа параметров (2-4).
 *
 * @param fn - целевая функция (принимает вектор параметров, возвращает скаляр)
 * @param start - начальное приближение (вектор параметров)
 * @param options.maxIter - максимум итераций (по умолчанию 1000)
 * @param options.tol - порог сходимости по разбросу стоимости (по умолчанию 1e-8)
 * @param options.step - начальный шаг построения симплекса (по умолчанию 0.1)
 * @returns { params, cost, iterations } — лучший найденный вектор параметров
 */
export function nelderMead(
  fn: CostFn,
  start: number[],
  options: { maxIter?: number; tol?: number; step?: number } = {}
): { params: number[]; cost: number; iterations: number } {
  const { maxIter = 1000, tol = 1e-8, step = 0.1 } = options;
  const n = start.length;

  // Build initial simplex
  let simplex: number[][] = [start.slice()];
  for (let i = 0; i < n; i++) {
    const v = start.slice();
    v[i] += step * (Math.abs(v[i]) > 1e-10 ? v[i] : 1);
    simplex.push(v);
  }

  let costs = simplex.map(fn);
  let iter = 0;

  const sort = () => {
    const idx = costs.map((c, i) => i).sort((a, b) => costs[a] - costs[b]);
    simplex = idx.map((i) => simplex[i]);
    costs = idx.map((i) => costs[i]);
  };

  const centroid = (exclude: number): number[] => {
    const c = new Array(n).fill(0);
    for (let i = 0; i <= n; i++) {
      if (i === exclude) continue;
      for (let j = 0; j < n; j++) c[j] += simplex[i][j] / n;
    }
    return c;
  };

  const reflect = (c: number[], x: number[], alpha: number): number[] =>
    c.map((ci, j) => ci + alpha * (ci - x[j]));

  while (iter < maxIter) {
    sort();
    if (costs[n] - costs[0] < tol) break;

    const c = centroid(n);
    const xr = reflect(c, simplex[n], 1);
    const fr = fn(xr);

    if (fr < costs[0]) {
      const xe = reflect(c, simplex[n], 2);
      const fe = fn(xe);
      simplex[n] = fe < fr ? xe : xr;
      costs[n] = fe < fr ? fe : fr;
    } else if (fr < costs[n - 1]) {
      simplex[n] = xr;
      costs[n] = fr;
    } else {
      const xc = reflect(c, simplex[n], -0.5);
      const fc = fn(xc);
      if (fc < costs[n]) {
        simplex[n] = xc;
        costs[n] = fc;
      } else {
        // Shrink
        for (let i = 1; i <= n; i++) {
          simplex[i] = simplex[0].map((s, j) => s + 0.5 * (simplex[i][j] - s));
          costs[i] = fn(simplex[i]);
        }
      }
    }
    iter++;
  }

  sort();
  return { params: simplex[0], cost: costs[0], iterations: iter };
}
