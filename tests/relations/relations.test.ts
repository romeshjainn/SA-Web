import { describe, expect, it } from "vitest";
import type { ItemRef } from "@/lib/types";
import {
  addLinks,
  buildRelationIndex,
  describeRef,
  groupByCollection,
  hasLink,
  hrefForItem,
  iconFor,
  isItemRef,
  labelForRef,
  MAX_LINKS,
  readLinks,
  relatedOf,
  removeLink,
  stripLinks,
  stripLinksFromState,
  subtitleForRef,
  tintFor,
} from "@/lib/relations";
import { navItemByHref } from "@/lib/nav";
import { account, contact, credential, creditCard, debitCard, doc, linkableState, note, vehicle } from "./fixtures";

const ref = (collection: ItemRef["collection"], id: string): ItemRef => ({ collection, id });

describe("link helpers", () => {
  it("reads only valid, unique refs", () => {
    expect(
      readLinks([
        ref("documents", "d1"),
        ref("documents", "d1"),
        { collection: "shares", id: "s1" },
        { collection: "notes", id: "" },
        { collection: "notes" },
        null,
        "notes:n1",
        { collection: "notes", id: "n1", extra: true },
      ])
    ).toEqual([ref("documents", "d1"), ref("notes", "n1")]);
    expect(readLinks(undefined)).toEqual([]);
    expect(readLinks({ collection: "notes", id: "n1" })).toEqual([]);
    expect(isItemRef(ref("contacts", "c1"))).toBe(true);
    expect(isItemRef({ collection: "profile", id: "profile" })).toBe(false);
  });

  it("adds links with dedupe, no self link and a cap", () => {
    const self = ref("notes", "n1");
    expect(addLinks(undefined, self, [ref("documents", "d1"), ref("documents", "d1"), self, ref("contacts", "c1")])).toEqual([
      ref("documents", "d1"),
      ref("contacts", "c1"),
    ]);
    expect(addLinks([ref("documents", "d1")], self, [ref("documents", "d1")])).toEqual([ref("documents", "d1")]);

    const many = Array.from({ length: MAX_LINKS + 10 }, (_, i) => ref("documents", `d${i}`));
    expect(addLinks([], self, many)).toHaveLength(MAX_LINKS);
    expect(addLinks(many.slice(0, MAX_LINKS), self, [ref("contacts", "c1")])).toHaveLength(MAX_LINKS);
  });

  it("removes and checks links without mutating the input", () => {
    const links = [ref("documents", "d1"), ref("contacts", "c1")];
    expect(removeLink(links, ref("documents", "d1"))).toEqual([ref("contacts", "c1")]);
    expect(links).toHaveLength(2);
    expect(hasLink(links, ref("contacts", "c1"))).toBe(true);
    expect(hasLink(links, ref("documents", "c1"))).toBe(false);
  });

  it("strips removed refs and reports no change as null", () => {
    const removed = new Set(["documents:d1"]);
    expect(stripLinks([ref("documents", "d1"), ref("notes", "n1")], removed)).toEqual([ref("notes", "n1")]);
    expect(stripLinks([ref("notes", "n1")], removed)).toBeNull();
    expect(stripLinks(undefined, removed)).toBeNull();
  });

  it("strips links across the state and keeps untouched items and lists by identity", () => {
    const untouched = note("n2");
    const state = linkableState({
      notes: [note("n1", { links: [ref("documents", "d1")] }), untouched],
      contacts: [contact("c1", { links: [ref("notes", "n2")] })],
    });
    const next = stripLinksFromState(state, new Set(["documents:d1"]));
    expect(next.notes[0].links).toBeUndefined();
    expect(next.notes[1]).toBe(untouched);
    expect(next.contacts).toBe(state.contacts);
    expect(state.notes[0].links).toHaveLength(1);
  });
});

describe("relation index", () => {
  it("finds explicit links from both sides, once", () => {
    const state = linkableState({
      documents: [doc("d1", { links: [ref("vehicles", "v1")] })],
      vehicles: [vehicle("v1", { links: [ref("documents", "d1")] })],
    });
    const index = buildRelationIndex(state);
    expect(relatedOf(index, ref("documents", "d1"))).toEqual([{ ref: ref("vehicles", "v1"), linked: true, reasons: [] }]);
    expect(relatedOf(index, ref("vehicles", "v1"))).toEqual([{ ref: ref("documents", "d1"), linked: true, reasons: [] }]);
  });

  it("includes implicit relations in both directions with reasons", () => {
    const state = linkableState({
      bankAccounts: [account("a1", { mobileId: "c1", emailId: "c2" })],
      debitCards: [debitCard("dc1", "a1")],
      creditCards: [creditCard("cc1", "a1"), creditCard("cc2", undefined, { autopay: false, autopayAccountId: "a1" })],
      credentials: [credential("p1", { contactId: "c2", recoveryContactId: "c1" })],
      contacts: [contact("c1", { kind: "phone", value: "+91 98765 43210" }), contact("c2")],
    });
    const index = buildRelationIndex(state);

    expect(relatedOf(index, ref("bankAccounts", "a1"))).toEqual([
      { ref: ref("debitCards", "dc1"), linked: false, reasons: ["Card on this account"] },
      { ref: ref("creditCards", "cc1"), linked: false, reasons: ["Autopay from this account"] },
      { ref: ref("contacts", "c1"), linked: false, reasons: ["Registered mobile"] },
      { ref: ref("contacts", "c2"), linked: false, reasons: ["Registered email"] },
    ]);
    expect(relatedOf(index, ref("debitCards", "dc1"))).toEqual([{ ref: ref("bankAccounts", "a1"), linked: false, reasons: ["Linked account"] }]);
    expect(relatedOf(index, ref("creditCards", "cc2"))).toEqual([]);
    expect(relatedOf(index, ref("contacts", "c1"))).toEqual([
      { ref: ref("bankAccounts", "a1"), linked: false, reasons: ["Registered on this account"] },
      { ref: ref("credentials", "p1"), linked: false, reasons: ["Uses this for recovery"] },
    ]);
    expect(relatedOf(index, ref("credentials", "p1")).map((r) => r.reasons)).toEqual([["Sign-in contact"], ["Recovery contact"]]);
  });

  it("merges an explicit link with an implicit relation into one entry", () => {
    const state = linkableState({
      bankAccounts: [account("a1", { links: [ref("debitCards", "dc1")] })],
      debitCards: [debitCard("dc1", "a1")],
    });
    const index = buildRelationIndex(state);
    expect(relatedOf(index, ref("debitCards", "dc1"))).toEqual([{ ref: ref("bankAccounts", "a1"), linked: true, reasons: ["Linked account"] }]);
  });

  it("drops dangling refs, self links and malformed links without crashing", () => {
    const state = linkableState({
      notes: [
        note("n1", {
          links: [ref("documents", "missing"), ref("notes", "n1"), ref("contacts", "c1"), { collection: "nope", id: "x" } as unknown as ItemRef],
        }),
        note("n2", { links: "garbage" as unknown as ItemRef[] }),
      ],
      contacts: [contact("c1")],
      debitCards: [debitCard("dc1", "gone-account")],
      credentials: [credential("p1", { contactId: "gone-contact" })],
    });
    const index = buildRelationIndex(state);
    expect(relatedOf(index, ref("notes", "n1"))).toEqual([{ ref: ref("contacts", "c1"), linked: true, reasons: [] }]);
    expect(relatedOf(index, ref("notes", "n2"))).toEqual([]);
    expect(relatedOf(index, ref("debitCards", "dc1"))).toEqual([]);
    expect(relatedOf(index, ref("credentials", "p1"))).toEqual([]);
    expect(relatedOf(index, ref("documents", "missing"))).toEqual([]);
  });

  it("does not confuse items that share an id across collections", () => {
    const state = linkableState({
      notes: [note("same", { links: [ref("documents", "same")] })],
      documents: [doc("same")],
    });
    const index = buildRelationIndex(state);
    expect(relatedOf(index, ref("notes", "same"))).toEqual([{ ref: ref("documents", "same"), linked: true, reasons: [] }]);
  });

  it("orders related items by collection", () => {
    const state = linkableState({
      notes: [note("n1", { links: [ref("contacts", "c1"), ref("documents", "d1"), ref("creditCards", "cc1")] })],
      contacts: [contact("c1")],
      documents: [doc("d1")],
      creditCards: [creditCard("cc1")],
    });
    const related = relatedOf(buildRelationIndex(state), ref("notes", "n1"));
    expect(related.map((r) => r.ref.collection)).toEqual(["documents", "creditCards", "contacts"]);
    expect(groupByCollection(related).map((g) => [g.collection, g.label, g.items.length])).toEqual([
      ["documents", "Documents", 1],
      ["creditCards", "Credit cards", 1],
      ["contacts", "Emails & mobile", 1],
    ]);
  });
});

describe("display helpers", () => {
  const state = linkableState({
    documents: [doc("d1"), doc("d2", { type: "custom", title: "", customTypeLabel: "Lease" })],
    vehicles: [vehicle("v1", { nickname: "" })],
    bankAccounts: [account("a1")],
    debitCards: [debitCard("dc1", "a1")],
    creditCards: [creditCard("cc1")],
    credentials: [credential("p1")],
    contacts: [contact("c1")],
    notes: [note("n1", { type: "link", title: "Docs", siteName: "Example" })],
  });

  it("labels each collection without exposing secrets", () => {
    expect(describeRef(state, ref("documents", "d1"))).toEqual({ title: "Passport", subtitle: "Passport" });
    expect(describeRef(state, ref("documents", "d2"))).toEqual({ title: "Lease", subtitle: "Lease" });
    expect(describeRef(state, ref("vehicles", "v1"))).toEqual({ title: "Maruti Swift", subtitle: "KA01AB1234" });
    expect(describeRef(state, ref("bankAccounts", "a1"))).toEqual({ title: "Salary ·· 5678", subtitle: "Savings account" });
    expect(describeRef(state, ref("debitCards", "dc1"))).toEqual({ title: "HDFC Bank", subtitle: "Debit card ·· 1111" });
    expect(describeRef(state, ref("creditCards", "cc1"))).toEqual({ title: "Rewards", subtitle: "Credit card ·· 0004" });
    expect(describeRef(state, ref("credentials", "p1"))).toEqual({ title: "Mail", subtitle: "me" });
    expect(describeRef(state, ref("contacts", "c1"))).toEqual({ title: "me@example.com", subtitle: "Personal" });
    expect(describeRef(state, ref("notes", "n1"))).toEqual({ title: "Docs", subtitle: "Example" });
    const all = JSON.stringify(state.credentials.map((c) => describeRef(state, ref("credentials", c.id))));
    expect(all).not.toContain("correct horse");
    expect(JSON.stringify(describeRef(state, ref("debitCards", "dc1")))).not.toContain("123");
  });

  it("returns null or empty for missing refs", () => {
    expect(describeRef(state, ref("notes", "missing"))).toBeNull();
    expect(labelForRef(state, ref("notes", "missing"))).toBeNull();
    expect(subtitleForRef(state, ref("notes", "missing"))).toBe("");
    expect(labelForRef(state, ref("notes", "n1"))).toBe("Docs");
  });

  it("builds deep links using the modules' ?id= convention", () => {
    expect(hrefForItem(ref("documents", "doc-1"))).toBe("/documents?id=doc-1");
    expect(hrefForItem(ref("vehicles", "veh-1"))).toBe("/vehicle?id=veh-1");
    expect(hrefForItem(ref("bankAccounts", "a b"))).toBe("/bank-accounts?id=a%20b");
    expect(hrefForItem(ref("debitCards", "x"))).toBe("/debit-cards?id=x");
    expect(hrefForItem(ref("creditCards", "x"))).toBe("/credit-cards?id=x");
    expect(hrefForItem(ref("credentials", "x"))).toBe("/passwords?id=x");
    expect(hrefForItem(ref("contacts", "x"))).toBe("/emails-mobile?id=x");
    expect(hrefForItem(ref("notes", "x"))).toBe("/notes?id=x");
  });

  it("uses the navigation icon and tint for each category", () => {
    expect(iconFor("documents")).toBe(navItemByHref("/documents").icon);
    expect(tintFor("bankAccounts")).toBe("text-cat-bank");
    expect(tintFor("contacts")).toBe("text-cat-contact");
  });
});
