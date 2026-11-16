import { useSyncExternalStore } from "react";
import * as Y from "yjs";
import { awareness, cards, type Card, type Presence } from "./doc";

// useSyncExternalStore는 변경이 없으면 같은 참조를 돌려줘야 한다 → 캐시 후 변경 시 무효화
const cardCache = new WeakMap<Y.Map<unknown>, Card>();

/** 카드 하나만 구독 */
export function useCard(id: string): Card | undefined {
  const ymap = cards.get(id);
  return useSyncExternalStore(
    (cb) => {
      if (!ymap) return () => {};
      const h = () => {
        cardCache.delete(ymap);
        cb();
      };
      ymap.observe(h);
      return () => ymap.unobserve(h);
    },
    () => {
      if (!ymap) return undefined;
      let c = cardCache.get(ymap);
      if (!c) cardCache.set(ymap, (c = ymap.toJSON() as Card));
      return c;
    },
  );
}

let idsCache: string[] | null = null;
/** 카드 id 목록 구독 (추가/삭제만 반응, 드래그 이동은 반응 안 함) */
export function useCardIds(): string[] {
  return useSyncExternalStore(
    (cb) => {
      const h = () => {
        idsCache = null;
        cb();
      };
      cards.observe(h);
      return () => cards.unobserve(h);
    },
    () => (idsCache ??= [...cards.keys()]),
  );
}

let presenceCache: [number, Presence][] | null = null;
/** 다른 사람들의 awareness (내 것 제외) */
export function useRemotePresence(): [number, Presence][] {
  return useSyncExternalStore(
    (cb) => {
      const h = () => {
        presenceCache = null;
        cb();
      };
      awareness.on("change", h);
      return () => awareness.off("change", h);
    },
    () =>
      (presenceCache ??= [...awareness.getStates()]
        .filter(([cid]) => cid !== awareness.clientID)
        .map(([cid, s]) => [cid, s as Presence])),
  );
}
