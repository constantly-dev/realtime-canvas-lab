import { useEffect, useState } from "react";
import { cards, doc, provider, sync } from "../yjs/doc";
import { settings } from "../fake/generate";
import { docBytes, imageCount } from "../yjs/measure";

const read = (updates: number, lastUpdate: number | null) => ({
  updates, lastUpdate, docBytes: docBytes(doc), cards: cards.size, images: imageCount(cards), syncMs: sync.ms,
});

export function DebugPanel() {
  const [s, setS] = useState(() => read(0, null));
  const [size, setSize] = useState(settings.size);

  useEffect(() => {
    const onUpdate = (u: Uint8Array) => setS((p) => read(p.updates + 1, u.byteLength));
    const onSync = () => setS((p) => read(p.updates, p.lastUpdate));
    doc.on("update", onUpdate); // 로컬+원격 update 모두
    provider.on("sync", onSync);
    return () => { doc.off("update", onUpdate); provider.off("sync", onSync); };
  }, []);

  return (
    <div style={{ padding: "4px 8px", fontFamily: "monospace", fontSize: 12, display: "flex", gap: 16, flexWrap: "wrap", alignItems: "center" }}>
      <label>
        이미지 크기{" "}
        <select value={size} onChange={(e) => { settings.size = +e.target.value; setSize(settings.size); }}>
          {[128, 256, 512].map((n) => <option key={n} value={n}>{n}px</option>)}
        </select>
      </label>
      <span>doc updates: {s.updates}</span>
      <span>last update: {s.lastUpdate ?? "-"} B</span>
      <span>cards: {s.cards}</span>
      <span>images: {s.images}</span>
      <span>doc size: {s.docBytes} B</span>
      <span>sync: {s.syncMs ?? "-"} ms</span>
      <button
        onClick={() => doc.transact(() => cards.forEach((m) => { m.delete("imageData"); if (m.get("status") === "done") m.set("status", "idle"); }))}
      >
        이미지 전부 삭제
      </button>
    </div>
  );
}
