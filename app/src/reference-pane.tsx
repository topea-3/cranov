import { useState, type ReactElement } from "react";
import type { MaterialKind, MaterialNode, Materials } from "./materials";

const KIND_LABEL: Record<MaterialKind, string> = {
  character: "人物",
  place: "場所",
  plot: "拍",
};

type ReferencePaneProps = {
  materials: Materials;
  pinnedIds: readonly string[];
  onTogglePin(id: string): void;
  onClose(): void;
  canLinkCurrent: boolean;
  onLinkToCurrent(id: string): void;
  onOpenMaterial(id: string): void;
};

export function ReferencePane(props: ReferencePaneProps): ReactElement {
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();
  const cards = visibleCards(props.materials.nodes, props.pinnedIds, needle);

  return (
    <aside className="reference">
      <div className="reference-bar">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="資料を検索"
          aria-label="資料を検索"
        />
        <button type="button" onClick={props.onClose}>
          閉じる
        </button>
      </div>
      {cards.length === 0 ? (
        <p className="reference-empty">
          {needle === ""
            ? "ピンしたカードがありません。"
            : "一致するカードがありません。"}
        </p>
      ) : (
        <ul className="reference-list">
          {cards.map((node) => (
            <li key={node.id} className="reference-card">
              <div className="reference-card-head">
                <strong>
                  {KIND_LABEL[node.kind]}
                  {node.kind === "plot" ? ` ${node.order}` : ""}{" "}
                  {node.name || "無名"}
                </strong>
                <button
                  type="button"
                  onClick={() => props.onTogglePin(node.id)}
                >
                  {props.pinnedIds.includes(node.id) ? "ピンを外す" : "ピン"}
                </button>
              </div>
              {node.alias !== "" ? <p>呼称 {node.alias}</p> : null}
              {node.description !== "" ? <p>{node.description}</p> : null}
              {node.memo !== "" ? <p>{node.memo}</p> : null}
              <div className="reference-actions">
                <button
                  type="button"
                  onClick={() => props.onOpenMaterial(node.id)}
                >
                  キャンバスで開く
                </button>
                <button
                  type="button"
                  onClick={() => props.onLinkToCurrent(node.id)}
                  disabled={!props.canLinkCurrent}
                >
                  この段落に紐付け
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </aside>
  );
}

function visibleCards(
  nodes: readonly MaterialNode[],
  pinnedIds: readonly string[],
  needle: string,
): MaterialNode[] {
  if (needle === "") {
    const byId = new Map(nodes.map((node) => [node.id, node]));
    return pinnedIds.flatMap((id) => {
      const node = byId.get(id);
      return node === undefined ? [] : [node];
    });
  }
  return nodes.filter((node) =>
    [node.name, node.alias, node.description, node.memo].some((field) =>
      field.toLowerCase().includes(needle),
    ),
  );
}
