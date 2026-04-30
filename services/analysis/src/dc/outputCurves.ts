// Generate output characteristic curves for SPICE models

const Vt = 0.02585;

export interface CurvePoint { x: number; y: number }

export function generateOutputCurve(
  modelType: string,
  params: { name: string; value: number }[],
  sweep: { param: string; from: number; to: number; steps: number }
): CurvePoint[] {
  const getParam = (name: string, fallback = 0) => {
    const key = name.toLowerCase();
    const p = params.find((it) => (it.name || '').toLowerCase() === key);
    if (!p) return fallback;
    const value = Number((p as any).value);
    return Number.isFinite(value) ? value : fallback;
  };

  // Some clients store generic aliases (e.g. BJT) instead of solver-native names.
  const normalizedType = (modelType || '').toUpperCase();
  const isBjt = normalizedType === 'BJT' || normalizedType === 'EBERS_MOLL';
  const isDiode = normalizedType === 'SHOCKLEY' || normalizedType === 'DIODE';
  const isMosfet = normalizedType === 'MOSFET' || normalizedType === 'MOSFET_L1';
  const { from, to, steps } = sweep;
  const points: CurvePoint[] = [];

  for (let i = 0; i <= steps; i++) {
    const x = from + (i / steps) * (to - from);
    let y = 0;

    if (isDiode) {
      const Is = getParam('Is', 1e-12);
      const n = getParam('n', 1.5);
      y = Is * (Math.exp(x / (n * Vt)) - 1);
    } else if (isBjt) {
      // Ic(Vbe) approximation for output preview in active region.
      // Also supports common alias "Bf"/"beta" as a gain multiplier.
      const Is = getParam('Is', 1e-14);
      const n = getParam('n', 1.0);
      const beta = getParam('Bf', getParam('beta', 1));
      y = beta * Is * Math.exp(x / (n * Vt));
    } else if (isMosfet) {
      const k = getParam('k', 1e-3);
      const Vth = getParam('Vth', 1.5);
      y = x <= Vth ? 0 : k * (x - Vth) ** 2;
    } else {
      // Keep non-supported models explicit instead of silently returning all zeros.
      y = NaN;
    }

    if (isFinite(y)) points.push({ x, y });
  }
  return points;
}
