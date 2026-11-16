import * as Y from "yjs";
import { WebsocketProvider } from "y-websocket";

export const doc = new Y.Doc();
export const provider = new WebsocketProvider("ws://localhost:1234", "board", doc);
export const awareness = provider.awareness;
export const cards = doc.getMap<Y.Map<unknown>>("cards");

const COLORS = ["#e74c3c", "#3498db", "#2ecc71", "#f39c12", "#9b59b6", "#16a085"];
awareness.setLocalState({
  name: "user-" + Math.floor(Math.random() * 1000),
  color: COLORS[Math.floor(Math.random() * COLORS.length)],
  cursor: null,
  drag: null,
});

export type Card = { id: string; x: number; y: number; status: string };
export type Presence = {
  name: string;
  color: string;
  cursor: { x: number; y: number } | null;
  drag: { id: string; x: number; y: number } | null;
};
