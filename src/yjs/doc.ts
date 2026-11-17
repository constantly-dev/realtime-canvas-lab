import * as Y from "yjs";
import { WebsocketProvider } from "y-websocket";

export const doc = new Y.Doc();
const t0 = performance.now();
export const provider = new WebsocketProvider("ws://localhost:1234", "board", doc);
export const awareness = provider.awareness;
// 새 탭이 처음 sync될 때까지 걸린 ms (아직이면 null)
export const sync: { ms: number | null } = { ms: null };
provider.on("sync", (synced: boolean) => {
  if (synced && sync.ms === null) sync.ms = Math.round(performance.now() - t0);
});
export const cards = doc.getMap<Y.Map<unknown>>("cards");

const COLORS = ["#e74c3c", "#3498db", "#2ecc71", "#f39c12", "#9b59b6", "#16a085"];
awareness.setLocalState({
  name: "user-" + Math.floor(Math.random() * 1000),
  color: COLORS[Math.floor(Math.random() * COLORS.length)],
  cursor: null,
  drag: null,
});

export type Card = { id: string; x: number; y: number; status: string; imageData?: string };
export type Presence = {
  name: string;
  color: string;
  cursor: { x: number; y: number } | null;
  drag: { id: string; x: number; y: number } | null;
};
