import { useState } from "react";
import * as Y from "yjs";
import { awareness, cards, doc } from "../yjs/doc";
import { useCardIds, useRemotePresence } from "../yjs/useCard";
import { CardView } from "./CardView";
import { DebugPanel } from "./DebugPanel";

export function Board() {
  const ids = useCardIds();
  const remotes = useRemotePresence();
  const [liveWrite, setLiveWrite] = useState(false);
  const add = () => {
    const id = crypto.randomUUID();
    const m = new Y.Map<unknown>();
    doc.transact(() => {
      cards.set(id, m);
      m.set("id", id);
      m.set("x", 40 + Math.random() * 300);
      m.set("y", 40 + Math.random() * 200);
      m.set("status", "idle");
    });
  };

  return (
    <>
      <div style={{ padding: 8, display: "flex", gap: 12, alignItems: "center" }}>
        <button onClick={add}>카드 추가</button>
        <label>
          <input type="checkbox" checked={liveWrite} onChange={(e) => setLiveWrite(e.target.checked)} />
          드래그 중 문서에 매번 쓰기(비교용)
        </label>
      </div>
      <DebugPanel />
      <div
        style={{ position: "relative", height: "calc(100vh - 120px)", background: "#f4f4f4", overflow: "hidden" }}
        onPointerMove={(e) => {
          const b = e.currentTarget.getBoundingClientRect();
          awareness.setLocalStateField("cursor", { x: e.clientX - b.left, y: e.clientY - b.top });
        }}
        onPointerLeave={() => awareness.setLocalStateField("cursor", null)}
      >
        {ids.map((id) => <CardView key={id} id={id} liveWrite={liveWrite} />)}
        {remotes.map(([cid, p]) =>
          p.cursor && (
            <div key={cid} style={{ position: "absolute", left: p.cursor.x, top: p.cursor.y, pointerEvents: "none", color: p.color }}>
              ▲ <span style={{ background: p.color, color: "#fff", padding: "0 4px", borderRadius: 3 }}>{p.name}</span>
            </div>
          ),
        )}
      </div>
    </>
  );
}
