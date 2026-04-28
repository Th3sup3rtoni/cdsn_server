// Arrhenius reliability model for semiconductor devices

const BOLTZMANN_EV = 8.617e-5; // eV/K
const ACTIVATION_ENERGY_EV = 0.7; // eV for silicon
const T_REF_K = 298.15; // 25°C reference temperature
const MTTF_BASE_HOURS = 1e6; // baseline MTTF at 25°C and stress=1

export interface ReliabilityResult {
  temperature_c: number;
  stress_ratio: number;
  mttf_hours: number;
  fit_rate: number; // failures per billion hours
  lambda_per_hour: number; // failure rate 1/h
  R_1000h: number; // reliability at 1000h
  R_10000h: number; // reliability at 10000h
}

export function calculateReliability(temperature_c: number, stress_ratio: number): ReliabilityResult {
  const T_K = temperature_c + 273.15;

  // Arrhenius acceleration factor
  const AF = Math.exp((ACTIVATION_ENERGY_EV / BOLTZMANN_EV) * (1 / T_REF_K - 1 / T_K));

  // Stress derating factor (Peck model simplified)
  const stressFactor = Math.pow(stress_ratio, 2.7);

  const mttf_hours = MTTF_BASE_HOURS / (AF * stressFactor);
  const lambda_per_hour = 1 / mttf_hours;
  const fit_rate = lambda_per_hour * 1e9;

  return {
    temperature_c,
    stress_ratio,
    mttf_hours,
    fit_rate,
    lambda_per_hour,
    R_1000h: Math.exp(-lambda_per_hour * 1000),
    R_10000h: Math.exp(-lambda_per_hour * 10000),
  };
}
