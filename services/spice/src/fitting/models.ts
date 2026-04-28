// SPICE model equations and cost functions

export interface Point { v: number; i: number }

const Vt = 0.02585; // thermal voltage at room temp (26mV)

// Shockley diode equation: I = Is * (exp(V / (n*Vt)) - 1)
// params = [Is, n]
export function shockleyModel(v: number, Is: number, n: number): number {
  return Is * (Math.exp(v / (n * Vt)) - 1);
}

export function shockleyCost(params: number[], points: Point[]): number {
  const [Is, n] = params;
  if (Is <= 0 || n <= 0 || n > 10) return 1e12;
  let mse = 0;
  for (const p of points) {
    const diff = p.i - shockleyModel(p.v, Is, n);
    mse += diff * diff;
  }
  return mse / points.length;
}

// BJT Ebers-Moll (simplified forward active): Ic = Is * exp(Vbe / (n*Vt))
// params = [Is, n, beta]
export function ebersMollModel(vbe: number, Is: number, n: number): number {
  return Is * Math.exp(vbe / (n * Vt));
}

export function ebersMollCost(params: number[], points: Point[]): number {
  const [Is, n] = params;
  if (Is <= 0 || n <= 0 || n > 5) return 1e12;
  let mse = 0;
  for (const p of points) {
    const diff = p.i - ebersMollModel(p.v, Is, n);
    mse += diff * diff;
  }
  return mse / points.length;
}

// MOSFET square law (LEVEL1): Id = (W/L) * un * Cox / 2 * (Vgs - Vth)^2
// params = [k (= W/L * un * Cox / 2), Vth]
export function mosfetLevel1Model(vgs: number, k: number, Vth: number): number {
  if (vgs <= Vth) return 0;
  return k * (vgs - Vth) ** 2;
}

export function mosfetLevel1Cost(params: number[], points: Point[]): number {
  const [k, Vth] = params;
  if (k <= 0) return 1e12;
  let mse = 0;
  for (const p of points) {
    const diff = p.i - mosfetLevel1Model(p.v, k, Vth);
    mse += diff * diff;
  }
  return mse / points.length;
}

export function getModelFunctions(modelType: string) {
  switch (modelType) {
    case 'SHOCKLEY':
      return {
        costFn: shockleyCost,
        paramNames: ['Is', 'n'],
        paramUnits: ['A', ''],
        defaultStart: [1e-12, 1.5],
        bounds: [[1e-18, 1e-3], [0.5, 5]] as [number, number][],
      };
    case 'EBERS_MOLL':
      return {
        costFn: ebersMollCost,
        paramNames: ['Is', 'n'],
        paramUnits: ['A', ''],
        defaultStart: [1e-14, 1.0],
        bounds: [[1e-20, 1e-6], [0.5, 3]] as [number, number][],
      };
    case 'MOSFET_L1':
      return {
        costFn: mosfetLevel1Cost,
        paramNames: ['k', 'Vth'],
        paramUnits: ['A/V²', 'V'],
        defaultStart: [1e-3, 1.5],
        bounds: [[1e-6, 10], [-5, 10]] as [number, number][],
      };
    default:
      throw new Error(`Unknown model type: ${modelType}`);
  }
}
