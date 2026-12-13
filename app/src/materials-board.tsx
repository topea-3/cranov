import {
  Background,
  Controls,
  Handle,
  Position,
  ReactFlow,
  type Connection,
  type Node,
  type NodeChangeset,
  type NodeProps,
} from "@xyflow/react";
import { useState } from "react";
import {
  newMaterialId,
  type EdgeKind,
  type MaterialEdge,
  type MaterialKind,
  type MaterialNode,
  type Materials,
} from "./materials";
import "@xyflow/react/dist/style.css";

type CardData = {
  name: string;
  kind: MaterialKind;
  order: number;
};
type FlowNode = Node<CardData, "material">;

const KIND_LABEL: Record<MaterialKind, string> = {
  character: "人物",
  place: "場所",
  plot: "拍",
};

function MaterialCard({ data }: NodeProps<FlowNode>) {
  return (
    <div className={`card ${data.kind}`}>
      <Handle type="target" position={Position.Left} />
      <span>
        {data.kind === "plot" ? `${data.order}. ` : ""}
        {data.name || "無名"}
      </span>
      <Handle type="source" position={Position.Right} />
    </div>
  );
}

const nodeTypes = { material: MaterialCard };

export type LinkedParagraphView = {
  paragraphId: string;
  label: string;
  resolved: boolean;
};

type MaterialsBoardProps = {
  materials: Materials;
  onChange(materials: Materials): void;
  selectedId: string | null;
  onSelect(id: string | null): void;
  linkedParagraphs: readonly LinkedParagraphView[];
  canLinkCurrent: boolean;
  onLinkCurrent(): void;
  onUnlink(paragraphId: string): void;
  onOpenParagraph(paragraphId: string): void;
};

export function MaterialsBoard(props: MaterialsBoardProps) {
  const [filter, setFilter] = useState<MaterialKind | "all">("all");
  const selectedId = props.selectedId;
  const visible = new Set(
    props.materials.nodes
      .filter((node) => filter === "all" || node.kind === filter)
      .map((node) => node.id),
  );
  const nodes: FlowNode[] = props.materials.nodes.map((node) => ({
    id: node.id,
    type: "material",
    position: { x: node.x, y: node.y },
    hidden: !visible.has(node.id),
    data: { name: node.name, kind: node.kind, order: node.order },
  }));
  const edges = props.materials.edges
    .filter((edge) => visible.has(edge.source) && visible.has(edge.target))
    .map((edge) => ({
      id: edge.id,
      source: edge.source,
      target: edge.target,
      label: edge.label,
    }));
  const selected =
    props.materials.nodes.find((node) => node.id === selectedId) ?? null;

  function updateNode(id: string, patch: Partial<MaterialNode>): void {
    props.onChange({
      ...props.materials,
      nodes: props.materials.nodes.map((node) =>
        node.id === id ? { ...node, ...patch } : node,
      ),
    });
  }

  function addNode(kind: MaterialKind): void {
    const order =
      kind === "plot"
        ? Math.max(
            0,
            ...props.materials.nodes
              .filter((node) => node.kind === "plot")
              .map((node) => node.order),
          ) + 1
        : 0;
    const node: MaterialNode = {
      id: newMaterialId(),
      kind,
      name: KIND_LABEL[kind],
      alias: "",
      description: "",
      memo: "",
      x: 80 + props.materials.nodes.length * 24,
      y: 80,
      order,
    };
    props.onChange({
      ...props.materials,
      nodes: [...props.materials.nodes, node],
    });
    props.onSelect(node.id);
  }

  function onNodesChange(changes: NodeChangeset<FlowNode>): void {
    for (const change of changes.toArray()) {
      if (
        change.type === "position" &&
        change.dragging === false &&
        change.position !== undefined
      ) {
        updateNode(change.id, { x: change.position.x, y: change.position.y });
      }
    }
  }

  function onConnect(connection: Connection): void {
    if (connection.source === null || connection.target === null) {
      return;
    }
    const source = props.materials.nodes.find(
      (node) => node.id === connection.source,
    );
    const target = props.materials.nodes.find(
      (node) => node.id === connection.target,
    );
    if (source === undefined || target === undefined) {
      return;
    }
    const kind: EdgeKind =
      source.kind === "plot" && target.kind === "plot" ? "cause" : "relation";
    const edge: MaterialEdge = {
      id: newMaterialId(),
      source: connection.source,
      target: connection.target,
      kind,
      label: kind === "cause" ? "因果" : "関係",
    };
    props.onChange({
      ...props.materials,
      edges: [...props.materials.edges, edge],
    });
  }

  return (
    <div className="board">
      <div className="board-tools">
        {(["all", "character", "place", "plot"] as const).map((kind) => (
          <button
            key={kind}
            type="button"
            className={filter === kind ? "current" : ""}
            onClick={() => setFilter(kind)}
          >
            {kind === "all" ? "すべて" : KIND_LABEL[kind]}
          </button>
        ))}
        <button type="button" onClick={() => addNode("character")}>
          人物を追加
        </button>
        <button type="button" onClick={() => addNode("place")}>
          場所を追加
        </button>
        <button type="button" onClick={() => addNode("plot")}>
          拍を追加
        </button>
      </div>
      <div className="flow">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodesChange={onNodesChange}
          onConnect={onConnect}
          onNodeClick={(_, node) => props.onSelect(node.id)}
          fitView
        >
          <Background />
          <Controls />
        </ReactFlow>
      </div>
      <form
        className="inspector"
        onSubmit={(event) => {
          event.preventDefault();
        }}
      >
        {selected === null ? (
          <p>カードを選ぶと、名前と呼称と説明を編集できます。</p>
        ) : (
          <>
            <p>{KIND_LABEL[selected.kind]}</p>
            <label>
              名前
              <input
                value={selected.name}
                onChange={(event) =>
                  updateNode(selected.id, { name: event.target.value })
                }
              />
            </label>
            <label>
              呼称
              <input
                value={selected.alias}
                onChange={(event) =>
                  updateNode(selected.id, { alias: event.target.value })
                }
              />
            </label>
            <label>
              説明
              <textarea
                value={selected.description}
                onChange={(event) =>
                  updateNode(selected.id, { description: event.target.value })
                }
              />
            </label>
            <label>
              メモ
              <textarea
                value={selected.memo}
                onChange={(event) =>
                  updateNode(selected.id, { memo: event.target.value })
                }
              />
            </label>
            {selected.kind === "plot" ? (
              <label>
                並び順
                <input
                  type="number"
                  value={selected.order}
                  onChange={(event) =>
                    updateNode(selected.id, {
                      order: Number(event.target.value),
                    })
                  }
                />
              </label>
            ) : null}
            <div className="link-block">
              <p>本文との連携</p>
              <button
                type="button"
                onClick={props.onLinkCurrent}
                disabled={!props.canLinkCurrent}
              >
                現在の段落に紐付け
              </button>
              {props.linkedParagraphs.length === 0 ? (
                <p>紐付いた段落はありません。</p>
              ) : (
                <ul className="link-list">
                  {props.linkedParagraphs.map((item) => (
                    <li key={item.paragraphId}>
                      <span>
                        {item.resolved
                          ? item.label
                          : `未解決 (${item.paragraphId})`}
                      </span>
                      {item.resolved ? (
                        <button
                          type="button"
                          onClick={() =>
                            props.onOpenParagraph(item.paragraphId)
                          }
                        >
                          移動
                        </button>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => props.onUnlink(item.paragraphId)}
                      >
                        外す
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}
      </form>
    </div>
  );
}
