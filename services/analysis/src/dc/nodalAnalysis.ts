import { lusolve } from 'mathjs';

export interface SchematicNode {
  id: string;
  node_type: string; // component | gnd | vsrc | sensor
  component_id: string | null;
  x: number;
  y: number;
  label: string | null;
}

export interface SchematicConnection {
  id: string;
  from_node: string;
  to_node: string;
}

export interface ComponentParams {
  component_id: string;
  params: { name: string; value: number }[];
}

export interface DCResult {
  nodeVoltages: Record<string, number>;
  branchCurrents: { from: string; to: string; current: number }[];
  supplyVoltage: number;
}

export function runDCAnalysis(
  nodes: SchematicNode[],
  connections: SchematicConnection[],
  componentParams: ComponentParams[],
  supplyVoltage: number
): DCResult {
  // Assign numeric indices to nodes (ground = 0, excluded from matrix)
  const gndNode = nodes.find((n) => n.node_type === 'gnd');
  const vsrcNode = nodes.find((n) => n.node_type === 'vsrc');
  const nonGndNodes = nodes.filter((n) => n.node_type !== 'gnd');

  if (nonGndNodes.length === 0) {
    return { nodeVoltages: {}, branchCurrents: [], supplyVoltage };
  }

  const n = nonGndNodes.length;
  const nodeIndex: Record<string, number> = {};
  nonGndNodes.forEach((nd, i) => { nodeIndex[nd.id] = i; });

  // Build conductance matrix G (n x n) and current vector I (n)
  const G: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));
  const I: number[] = new Array(n).fill(0);

  // Helper: get component resistance/conductance
  const getResistance = (comp_id: string | null): number => {
    if (!comp_id) return 1e6; // open circuit default
    const cp = componentParams.find((c) => c.component_id === comp_id);
    if (!cp) return 1e3; // default 1kΩ
    const r = cp.params.find((p) => p.name === 'R' || p.name === 'resistance');
    if (r) return r.value;
    // For transistors: simplified linear model with r_on = 100Ω
    return 100;
  };

  // Stamp connections as conductances
  for (const conn of connections) {
    const fromNode = nodes.find((nd) => nd.id === conn.from_node);
    const toNode = nodes.find((nd) => nd.id === conn.to_node);
    if (!fromNode || !toNode) continue;

    const isGnd = (nd: SchematicNode) => nd.node_type === 'gnd';
    const conductance = 1.0 / getResistance(fromNode.component_id || toNode.component_id);

    const fi = isGnd(fromNode) ? -1 : nodeIndex[fromNode.id];
    const ti = isGnd(toNode) ? -1 : nodeIndex[toNode.id];

    if (fi >= 0) G[fi][fi] += conductance;
    if (ti >= 0) G[ti][ti] += conductance;
    if (fi >= 0 && ti >= 0) {
      G[fi][ti] -= conductance;
      G[ti][fi] -= conductance;
    }
  }

  // Apply voltage source: set vsrc node voltage = supplyVoltage
  if (vsrcNode && nodeIndex[vsrcNode.id] !== undefined) {
    const vi = nodeIndex[vsrcNode.id];
    G[vi] = new Array(n).fill(0);
    G[vi][vi] = 1;
    I[vi] = supplyVoltage;
  }

  // Solve GV = I
  let voltages: number[];
  try {
    const result = lusolve(G, I) as number[][];
    voltages = result.map((r) => r[0]);
  } catch {
    voltages = new Array(n).fill(0);
  }

  const nodeVoltages: Record<string, number> = {};
  nonGndNodes.forEach((nd, i) => {
    nodeVoltages[nd.id] = voltages[i] || 0;
  });
  if (gndNode) nodeVoltages[gndNode.id] = 0;

  // Calculate branch currents
  const branchCurrents = connections.map((conn) => {
    const vFrom = nodeVoltages[conn.from_node] ?? 0;
    const vTo = nodeVoltages[conn.to_node] ?? 0;
    const fromNode = nodes.find((nd) => nd.id === conn.from_node);
    const toNode = nodes.find((nd) => nd.id === conn.to_node);
    const R = getResistance(fromNode?.component_id || toNode?.component_id || null);
    return {
      from: conn.from_node,
      to: conn.to_node,
      current: (vFrom - vTo) / R,
    };
  });

  return { nodeVoltages, branchCurrents, supplyVoltage };
}
