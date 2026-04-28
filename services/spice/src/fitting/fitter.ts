import { nelderMead } from './nelderMead';
import { differentialEvolution } from './differentialEvolution';
import { getModelFunctions, Point } from './models';
import LM from 'ml-levenberg-marquardt';

export type Algorithm = 'nelder-mead' | 'lm' | 'de';

export interface FitResult {
  algorithm: Algorithm;
  params: { name: string; value: number; unit: string }[];
  cost: number;
  iterations: number;
}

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
    // LM needs parametric function: f(x, params) -> y
    // We adapt using the model equations directly
    const xs = points.map((p) => p.v);
    const ys = points.map((p) => p.i);

    try {
      const lmResult = LM(
        { x: xs, y: ys },
        (params) => (x: number) => {
          try {
            const val = fitModelPoint(modelType, x, params);
            return isFinite(val) ? val : 0;
          } catch {
            return 0;
          }
        },
        {
          initialValues: defaultStart,
          maxIterations: 500,
          errorTolerance: 1e-8,
          gradientDifference: 1e-8,
          damping: 1.5,
          dampingStepUp: 11,
          dampingStepDown: 9,
        }
      );
      rawParams = lmResult.parameterValues;
      cost = lmResult.parameterError;
      iterations = lmResult.iterationNumber;
    } catch {
      // Fallback to Nelder-Mead if LM fails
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

function fitModelPoint(modelType: string, v: number, params: number[]): number {
  const Vt = 0.02585;
  switch (modelType) {
    case 'SHOCKLEY': return params[0] * (Math.exp(v / (params[1] * Vt)) - 1);
    case 'EBERS_MOLL': return params[0] * Math.exp(v / (params[1] * Vt));
    case 'MOSFET_L1': return v <= params[1] ? 0 : params[0] * (v - params[1]) ** 2;
    default: return 0;
  }
}
