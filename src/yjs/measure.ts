import * as Y from "yjs";

export const docBytes = (doc: Y.Doc) => Y.encodeStateAsUpdate(doc).byteLength;

export const imageCount = (cards: Y.Map<Y.Map<unknown>>) => [...cards.values()].filter((m) => m.has("imageData")).length;
