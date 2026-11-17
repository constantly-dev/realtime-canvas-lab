import { useRef, useState } from "react";
import { awareness, cards } from "../yjs/doc";
import { generate, settings } from "../fake/generate";
import { useCard, useRemotePresence } from "../yjs/useCard";

export function CardView({ id, liveWrite }: { id: string; liveWrite: boolean }) {
  const card = useCard(id);
  const remote = useRemotePresence().find(([, p]) => p.drag?.id === id)?.[1].drag;
  const [local, setLocal] = useState<{ x: number; y: number } | null>(null);
  const offset = useRef({ x: 0, y: 0 });
  if (!card) return null;

  // 우선순위: 내가 드래그 중 > 남이 드래그 중 > 문서 값
  const pos = local ?? remote ?? card;

  const move = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!local) return;
    const b = e.currentTarget.parentElement!.getBoundingClientRect();
    const p = { x: e.clientX - b.left - offset.current.x, y: e.clientY - b.top - offset.current.y };
    setLocal(p);
    if (liveWrite) cards.get(id)!.doc!.transact(() => Object.entries(p).forEach(([k, v]) => cards.get(id)!.set(k, v)));
    else awareness.setLocalStateField("drag", { id, ...p });
  };
  const drop = () => {
    if (!local) return;
    const ymap = cards.get(id)!;
    ymap.doc!.transact(() => {
      ymap.set("x", local.x);
      ymap.set("y", local.y);
    });
    awareness.setLocalStateField("drag", null);
    setLocal(null);
  };

  return (
    <div
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        offset.current = { x: e.clientX - e.currentTarget.getBoundingClientRect().left, y: e.clientY - e.currentTarget.getBoundingClientRect().top };
        setLocal({ x: card.x, y: card.y });
      }}
      onPointerMove={move}
      onPointerUp={drop}
      style={{
        position: "absolute", left: pos.x, top: pos.y, width: 140, minHeight: 80,
        background: "#fff", border: "1px solid #888", borderRadius: 6, padding: 8,
        boxSizing: "border-box", cursor: "grab", userSelect: "none", touchAction: "none",
        opacity: remote ? 0.7 : 1,
      }}
    >
      card {id.slice(0, 4)} · {card.status}
      <br />
      <button
        disabled={card.status === "generating"}
        onPointerDown={(e) => e.stopPropagation()}
        onClick={() => {
          const m = cards.get(id)!;
          m.set("status", "generating");
          generate({ size: settings.size }).then(
            (img) => m.doc!.transact(() => { m.set("imageData", img); m.set("status", "done"); }),
            () => m.set("status", "failed"),
          );
        }}
      >
        생성
      </button>
      {card.imageData && <img src={card.imageData} style={{ width: "100%", display: "block", marginTop: 4 }} />}
    </div>
  );
}
