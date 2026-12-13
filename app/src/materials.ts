export type MaterialKind = "character" | "place" | "plot";
export type EdgeKind = "relation" | "cause";

export type MaterialNode = {
  id: string;
  kind: MaterialKind;
  name: string;
  alias: string;
  description: string;
  memo: string;
  x: number;
  y: number;
  order: number;
};

export type MaterialEdge = {
  id: string;
  source: string;
  target: string;
  kind: EdgeKind;
  label: string;
};

export type Materials = {
  nodes: MaterialNode[];
  edges: MaterialEdge[];
};

const KINDS = new Set<MaterialKind>(["character", "place", "plot"]);
const EDGE_KINDS = new Set<EdgeKind>(["relation", "cause"]);

export function emptyMaterials(): Materials {
  return { nodes: [], edges: [] };
}

export function parseMaterials(text: string): Materials {
  if (text.trim() === "") {
    return emptyMaterials();
  }
  try {
    const value: unknown = JSON.parse(text);
    if (typeof value !== "object" || value === null) {
      return emptyMaterials();
    }
    const record = value as { nodes?: unknown; edges?: unknown };
    return {
      nodes: Array.isArray(record.nodes) ? record.nodes.flatMap(readNode) : [],
      edges: Array.isArray(record.edges) ? record.edges.flatMap(readEdge) : [],
    };
  } catch {
    return emptyMaterials();
  }
}

export function newMaterialId(): string {
  return crypto.randomUUID();
}

function readNode(value: unknown): MaterialNode[] {
  if (typeof value !== "object" || value === null) {
    return [];
  }
  const record = value as Record<string, unknown>;
  if (
    typeof record.id !== "string" ||
    !KINDS.has(record.kind as MaterialKind)
  ) {
    return [];
  }
  return [
    {
      id: record.id,
      kind: record.kind as MaterialKind,
      name: stringOf(record.name),
      alias: stringOf(record.alias),
      description: stringOf(record.description),
      memo: stringOf(record.memo),
      x: numberOf(record.x),
      y: numberOf(record.y),
      order: numberOf(record.order),
    },
  ];
}

function readEdge(value: unknown): MaterialEdge[] {
  if (typeof value !== "object" || value === null) {
    return [];
  }
  const record = value as Record<string, unknown>;
  if (
    typeof record.id !== "string" ||
    typeof record.source !== "string" ||
    typeof record.target !== "string" ||
    !EDGE_KINDS.has(record.kind as EdgeKind)
  ) {
    return [];
  }
  return [
    {
      id: record.id,
      source: record.source,
      target: record.target,
      kind: record.kind as EdgeKind,
      label: stringOf(record.label),
    },
  ];
}

function stringOf(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function numberOf(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}
