import { nelderMead } from './nelderMead';
import { differentialEvolution } from './differentialEvolution';
import { getModelFunctions, Point } from './models';

/** Поддерживаемые алгоритмы фитинга SPICE-параметров. */
export type Algorithm = 'nelder-mead' | 'lm' | 'de';

/** Результат фитинга: найденные параметры + метаданные оптимизации. */
export interface FitResult {
  algorithm: Algorithm;
  /** Параметры модели с именами и единицами (например, Is=1e-12 А, n=1.5). */
  params: { name: string; value: number; unit: string }[];
  /** Итоговое значение MSE-ошибки. */
  cost: number;
  /** Число выполненных итераций оптимизатора. */
  iterations: number;
}

/**
 * Запускает фитинг SPICE-параметров по измеренным точкам (v, i).
 * Выбирает алгоритм: 'nelder-mead', 'de' (дифференциальная эволюция),
 * или 'lm' (Левенберг-Марквардт; при ошибке fallback на nelder-mead).
 *
 * @param modelType - тип модели: SHOCKLEY | EBERS_MOLL | MOSFET_L1
 * @param points - массив измеренных точек { v, i }
 * @param algorithm - алгоритм оптимизации
 * @returns FitResult с найденными параметрами
 */
export function fitModel(
  modelType: string,
  points: Point[],
  algorithm: Algorithm
): FitResult {
  const model = getModelFunctions(modelType);
  const { costFn, paramNames, paramUnits, defaultStart, bounds } = model;

  const boundFn = (params: number[]) => costFn(params, points);

  let rawParams: number[];
  let cost: number;
  let iterations: number;

  if (algorithm === 'nelder-mead') {
    const res = nelderMead(boundFn, defaultStart, { maxIter: 2000, tol: 1e-10 });
    rawParams = res.params;
    cost = res.cost;
    iterations = res.iterations;
  } else if (algorithm === 'de') {
    const res = differentialEvolution(boundFn, { bounds, popSize: 30, maxIter: 500 });
    rawParams = res.params;
    cost = res.cost;
    iterations = res.iterations;
  } else if (algorithm === 'lm') {
    try {
      const lmResult = levenbergMarquardt(
        points,
        (x, params) => fitModelPoint(modelType, x, params),
        defaultStart,
        { maxIterations: 500, errorTolerance: 1e-8, gradientDifference: 1e-8, damping: 1.5 }
      );
      rawParams = lmResult.params;
      cost = lmResult.cost;
      iterations = lmResult.iterations;
    } catch {
      const res = nelderMead(boundFn, defaultStart, { maxIter: 2000 });
      rawParams = res.params;
      cost = res.cost;
      iterations = res.iterations;
    }
  } else {
    throw new Error(`Unknown algorithm: ${algorithm}`);
  }

  return {
    algorithm,
    params: paramNames.map((name, i) => ({
      name,
      value: rawParams[i],
      unit: paramUnits[i],
    })),
    cost,
    iterations,
  };
}

/**
 * Реализация метода Левенберга-Марквардта без внешних зависимостей.
 * Строит якобиан через конечные разности, решает (JtJ + λI)δ = Jtr
 * методом Гаусса с частичным выбором ведущего элемента.
 * При успешном шаге λ делится на 3, при неудачном — умножается на 3.
 */
function levenbergMarquardt(
  points: Point[],
  fn: (x: number, params: number[]) => number,
  initialParams: number[],
  opts: { maxIterations: number; errorTolerance: number; gradientDifference: number; damping: number }
): { params: number[]; cost: number; iterations: number } {
  const { maxIterations, errorTolerance, gradientDifference, damping: dampingInit } = opts;
  const n = points.length;
  const m = initialParams.length;
  let params = [...initialParams];
  let lambda = dampingInit;

  const residuals = (p: number[]) => points.map(pt => pt.i - fn(pt.v, p));
  const sse = (r: number[]) => r.reduce((s, v) => s + v * v, 0);

  let r = residuals(params);
  let cost = sse(r);
  let iter = 0;

  for (; iter < maxIterations; iter++) {
    // Jacobian via finite differences
    const J: number[][] = Array.from({ length: n }, () => new Array(m).fill(0));
    for (let j = 0; j < m; j++) {
      const dp = [...params];
      dp[j] += gradientDifference;
      const rp = residuals(dp);
      for (let i = 0; i < n; i++) J[i][j] = (rp[i] - r[i]) / gradientDifference;
    }

    // JtJ and Jtr
    const JtJ: number[][] = Array.from({ length: m }, () => new Array(m).fill(0));
    const Jtr: number[] = new Array(m).fill(0);
    for (let i = 0; i < n; i++) {
      for (let a = 0; a < m; a++) {
        Jtr[a] += J[i][a] * r[i];
        for (let b = 0; b < m; b++) JtJ[a][b] += J[i][a] * J[i][b];
      }
    }

    // (JtJ + lambda*diag) * delta = Jtr  — solve via Gaussian elimination
    const A: number[][] = JtJ.map((row, a) => row.map((v, b) => a === b ? v + lambda * v + 1e-10 : v));
    const rhs = [...Jtr];
    for (let col = 0; col < m; col++) {
      let pivot = col;
      for (let row = col + 1; row < m; row++) if (Math.abs(A[row][col]) > Math.abs(A[pivot][col])) pivot = row;
      [A[col], A[pivot]] = [A[pivot], A[col]];
      [rhs[col], rhs[pivot]] = [rhs[pivot], rhs[col]];
      if (Math.abs(A[col][col]) < 1e-14) continue;
      for (let row = col + 1; row < m; row++) {
        const f = A[row][col] / A[col][col];
        rhs[row] -= f * rhs[col];
        for (let k = col; k < m; k++) A[row][k] -= f * A[col][k];
      }
    }
    const delta = new Array(m).fill(0);
    for (let row = m - 1; row >= 0; row--) {
      let s = rhs[row];
      for (let k = row + 1; k < m; k++) s -= A[row][k] * delta[k];
      delta[row] = Math.abs(A[row][row]) > 1e-14 ? s / A[row][row] : 0;
    }

    const newParams = params.map((p, j) => p + delta[j]);
    const newR = residuals(newParams);
    const newCost = sse(newR);

    if (newCost < cost) {
      params = newParams;
      r = newR;
      cost = newCost;
      lambda /= 3;
      if (Math.sqrt(delta.reduce((s, d) => s + d * d, 0)) < errorTolerance) break;
    } else {
      lambda *= 3;
    }
  }

  return { params, cost, iterations: iter };
}

/**
 * Вычисляет ток для одной точки по типу модели и вектору параметров.
 * Используется якобианом LM для расчёта невязок.
 */
function fitModelPoint(modelType: string, v: number, params: number[]): number {
  const Vt = 0.02585;
  switch (modelType) {
    case 'SHOCKLEY': return params[0] * (Math.exp(v / (params[1] * Vt)) - 1);
    case 'EBERS_MOLL': return params[0] * Math.exp(v / (params[1] * Vt));
    case 'MOSFET_L1': return v <= params[1] ? 0 : params[0] * (v - params[1]) ** 2;
    default: return 0;
  }
}
