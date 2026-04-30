/**
 * SPICE-модели полупроводниковых приборов и их целевые функции (cost functions).
 * Каждая модель реализует:
 *   - функцию расчёта тока по напряжению (xModel)
 *   - MSE-функцию ошибки (xCost) для оптимизаторов
 * getModelFunctions() — точка входа: по типу модели возвращает всё нужное для фитинга.
 */

export interface Point { v: number; i: number }

const Vt = 0.02585; // thermal voltage at room temp (26mV)

/**
 * Модель диода Шокли: I = Is * (exp(V / (n*Vt)) - 1)
 * @param v - напряжение на диоде (В)
 * @param Is - ток насыщения (А)
 * @param n - коэффициент идеальности (обычно 1..2)
 */
export function shockleyModel(v: number, Is: number, n: number): number {
  return Is * (Math.exp(v / (n * Vt)) - 1);
}

/** MSE-ошибка модели Шокли по набору измеренных точек (v, i). */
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

/**
 * Модель Эберса-Молла (упрощённый прямой активный режим BJT):
 * Ic = Is * exp(Vbe / (n*Vt))
 * @param vbe - напряжение база-эмиттер (В)
 */
export function ebersMollModel(vbe: number, Is: number, n: number): number {
  return Is * Math.exp(vbe / (n * Vt));
}

/** MSE-ошибка модели Эберса-Молла. */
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

/**
 * MOSFET LEVEL1 (квадратичный закон насыщения):
 * Id = k * (Vgs - Vth)^2,  где k = (W/L) * un * Cox / 2
 * При Vgs <= Vth транзистор закрыт (Id = 0).
 * @param vgs - напряжение затвор-исток (В)
 * @param k - параметр усиления (А/В^2)
 * @param Vth - пороговое напряжение (В)
 */
export function mosfetLevel1Model(vgs: number, k: number, Vth: number): number {
  if (vgs <= Vth) return 0;
  return k * (vgs - Vth) ** 2;
}

/** MSE-ошибка модели MOSFET LEVEL1. */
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

/**
 * Возвращает все необходимые данные для запуска фитинга по типу модели:
 * - costFn: целевая функция (MSE)
 * - paramNames/paramUnits: имена и единицы параметров
 * - defaultStart: начальное приближение для оптимизаторов
 * - bounds: допустимые диапазоны параметров для DE и LM
 * @throws если modelType не поддерживается
 */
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
