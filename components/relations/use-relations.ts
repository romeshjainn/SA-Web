"use client";

import { useCallback, useMemo } from "react";
import type { LucideIcon } from "lucide-react";
import { useVault } from "@/lib/vault-store";
import {
  buildRelationIndex,
  describeItem,
  hrefForItem,
  iconFor,
  relatedOf,
  tintFor,
  type ItemRef,
  type LinkableState,
  type RelationIndex,
} from "@/lib/relations";

export type RelatedItem = {
  ref: ItemRef;
  key: string;
  title: string;
  subtitle: string;
  reasons: string[];
  linked: boolean;
  href: string;
  icon: LucideIcon;
  tint: string;
};

export function useLinkableState(): LinkableState {
  const { documents, vehicles, bankAccounts, debitCards, creditCards, credentials, contacts, notes } = useVault();
  return useMemo(
    () => ({ documents, vehicles, bankAccounts, debitCards, creditCards, credentials, contacts, notes }),
    [documents, vehicles, bankAccounts, debitCards, creditCards, credentials, contacts, notes]
  );
}

export function useRelationIndex(): RelationIndex {
  const state = useLinkableState();
  return useMemo(() => buildRelationIndex(state), [state]);
}

export function useRelations(ref: ItemRef | null) {
  const state = useLinkableState();
  const index = useMemo(() => buildRelationIndex(state), [state]);
  const { actions } = useVault();
  const collection = ref?.collection;
  const id = ref?.id;

  const related = useMemo<RelatedItem[]>(() => {
    if (!collection || !id) return [];
    return relatedOf(index, { collection, id }).flatMap((relation) => {
      const key = `${relation.ref.collection}:${relation.ref.id}`;
      const item = index.items.get(key);
      if (!item) return [];
      const { title, subtitle } = describeItem(state, relation.ref.collection, item);
      return [
        {
          ref: relation.ref,
          key,
          title,
          subtitle,
          reasons: relation.reasons,
          linked: relation.linked,
          href: hrefForItem(relation.ref),
          icon: iconFor(relation.ref.collection),
          tint: tintFor(relation.ref.collection),
        },
      ];
    });
  }, [index, state, collection, id]);

  const exists = Boolean(collection && id && index.items.has(`${collection}:${id}`));

  const link = useCallback(
    (refs: ItemRef[]) => (collection && id ? actions.link({ collection, id }, refs) : 0),
    [actions, collection, id]
  );

  const unlink = useCallback(
    (other: ItemRef) => (collection && id ? actions.unlink({ collection, id }, other) : () => undefined),
    [actions, collection, id]
  );

  return { related, exists, link, unlink };
}
