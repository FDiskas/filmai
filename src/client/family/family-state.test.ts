import { describe, expect, test } from "bun:test";
import { createIdFromString } from "@evolu/common";
import { createFamilyMemberId, FamilyInviteId } from "@/evolu/schema";
import { type FamilySnapshot, resolveFamilyState } from "./family-state.ts";
import {
  canLeave,
  canManageMembers,
  canRemoveMember,
  canRenameFamily,
} from "./permissions.ts";

const ANNA = createFamilyMemberId("anna");
const BEN = createFamilyMemberId("ben");
const INVITE = FamilyInviteId.orThrow(createIdFromString("invite"));

const anna = { id: ANNA, name: "Anna", role: "editor", isDeleted: null } as const;
const ben = { id: BEN, name: "Ben", role: "readonly", isDeleted: null } as const;

const snapshot = (overrides: Partial<FamilySnapshot> = {}): FamilySnapshot => ({
  selfId: BEN,
  pendingInviteId: null,
  family: { name: "Home", ownerMemberId: ANNA },
  members: [ben, anna],
  invites: [],
  ...overrides,
});

const resolveType = (overrides: Partial<FamilySnapshot>) =>
  resolveFamilyState(snapshot(overrides)).type;

describe("resolveFamilyState", () => {
  test("lists members by name and marks the owner", () => {
    const state = resolveFamilyState(snapshot());
    expect(state.type === "active" && state.workspace.members).toEqual([
      { id: ANNA, name: "Anna", role: "editor", isOwner: true },
      { id: BEN, name: "Ben", role: "readonly", isOwner: false },
    ]);
  });

  test("only the own default name stays visible", () => {
    const members = [
      { ...ben, name: "Me" },
      { ...anna, name: "Me" },
    ];
    const state = resolveFamilyState(snapshot({ members }));
    expect(
      state.type === "active" && state.workspace.members.map(({ name }) => name),
    ).toEqual(["Me", "Unnamed member"]);
  });

  test("waits until the own member row arrives", () => {
    expect(resolveType({ members: [anna] })).toBe("syncing");
  });

  test("notices that this member was removed", () => {
    expect(resolveType({ members: [anna, { ...ben, isDeleted: 1 }] })).toBe("removed");
  });

  test("waits until the invite arrives", () => {
    expect(resolveType({ pendingInviteId: INVITE })).toBe("syncing");
  });

  test("a removed member can join again with a new invite", () => {
    const state = resolveFamilyState(
      snapshot({
        pendingInviteId: INVITE,
        members: [anna, { ...ben, isDeleted: 1 }],
        invites: [{ id: INVITE, role: "editor", usedByMemberId: null }],
      }),
    );
    expect(state).toEqual({ type: "inviteReady", inviteId: INVITE, role: "editor" });
  });

  test.each([
    [ANNA, "inviteUsed"],
    [BEN, "active"],
  ] as const)("an invite that %p used gives %p", (usedByMemberId, type) => {
    const invites = [{ id: INVITE, role: "readonly", usedByMemberId }] as const;
    expect(resolveType({ pendingInviteId: INVITE, invites })).toBe(type);
  });

  test("an owner can always edit", () => {
    const state = resolveFamilyState(
      snapshot({ family: { name: "Home", ownerMemberId: BEN } }),
    );
    expect(state.type === "active" && state.workspace.self.role).toBe("editor");
  });
});

describe("permissions", () => {
  const owner = { id: ANNA, name: "Anna", role: "editor", isOwner: true } as const;
  const editor = { id: BEN, name: "Ben", role: "editor", isOwner: false } as const;
  const reader = { ...editor, role: "readonly" } as const;

  test("an editor can remove the owner", () => {
    expect(canRemoveMember(editor, owner)).toBe(true);
  });

  test("a read-only member cannot remove anybody", () => {
    expect(canRemoveMember(reader, owner)).toBe(false);
  });

  test("only the owner manages members", () => {
    expect([owner, editor, reader].map(canManageMembers)).toEqual([true, false, false]);
  });

  test("only the owner renames the family", () => {
    expect([owner, editor, reader].map(canRenameFamily)).toEqual([true, false, false]);
  });

  test("the owner can leave only as the last member", () => {
    expect([canLeave(owner, [owner, editor]), canLeave(owner, [owner])]).toEqual([
      false,
      true,
    ]);
  });
});
