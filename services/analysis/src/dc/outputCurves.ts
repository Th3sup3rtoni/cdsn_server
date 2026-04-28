// Generate output characteristic curves for SPICE models

const Vt = 0.02585;

export interface CurvePoint { x: number; y: number }

export function generateOutputCurve(
  modelType: string,
  params: { name: string; value: number }[],
  sweep: { param: string; from: number; to: number; steps: number }
): CurvePoint[] {
  const getParam = (name: string) => params.find((p) => p.name === name)?.value ?? 0;
  const { from, to, steps } = sweep;
  const points: CurvePoint[] = [];

  for (let i = 0; i <= steps; i++) {
    const x = from + (i / steps) * (to - from);
    let y = 0;

    switch (modelType) {
      case 'SHOCKLEY': {
        const Is = getParam('Is') || 1e-12;
        const n = getParam('n') || 1.5;
        y = Is * (Math.exp(x / (n * Vt)) - 1);
        break;
      }
      case 'EBERS_MOLL': {
        const Is = getParam('Is') || 1e-14;
        const n = getParam('n') || 1.0;
        y = Is * Math.exp(x / (n * Vt));
        break;
      }
      case 'MOSFET_L1': {
        const k = getParam('k') || 1e-3;
        const Vth = getParam('Vth') || 1.5;
        y = x <= Vth ? 0 : k * (x - Vth) ** 2;
        break;
      }
      default:
        y = 0;
    }

    if (isFinite(y)) points.push({ x, y });
  }
  return points;
}
