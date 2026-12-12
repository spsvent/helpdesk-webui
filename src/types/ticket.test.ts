import { describe, it, expect } from "vitest";
import { getAssigneeEmail, getAssigneeName } from "./ticket";

describe("getAssigneeEmail", () => {
  it("is empty for an unassigned ticket", () => {
    expect(getAssigneeEmail({})).toBe("");
    expect(getAssigneeEmail({ originalAssignedTo: "   " })).toBe("");
  });

  it("lowercases and trims the address", () => {
    expect(getAssigneeEmail({ originalAssignedTo: "  Facilities@X.com\t" })).toBe("facilities@x.com");
  });

  it("goes by the text column when it and the Person field disagree", () => {
    expect(
      getAssigneeEmail({
        originalAssignedTo: "facilities@x.com",
        assignedTo: { displayName: "Alice", email: "alice@x.com" },
      })
    ).toBe("facilities@x.com");
  });

  it("falls back to the Person field when the text column is missing or blank", () => {
    const person = { displayName: "Alice", email: " Alice@x.com " };
    expect(getAssigneeEmail({ assignedTo: person })).toBe("alice@x.com");
    expect(getAssigneeEmail({ originalAssignedTo: "  ", assignedTo: person })).toBe("alice@x.com");
  });
});

describe("getAssigneeName", () => {
  it("names a queue address after the part before the @", () => {
    expect(getAssigneeName({ originalAssignedTo: "Facilities@x.com" })).toBe("Facilities");
    expect(getAssigneeName({ originalAssignedTo: "itav@x.com" })).toBe("Itav");
  });

  it("turns a person's address into a readable name", () => {
    expect(getAssigneeName({ originalAssignedTo: " jeremiah.smith@x.com " })).toBe("Jeremiah Smith");
    expect(getAssigneeName({ originalAssignedTo: "ana_maria@x.com" })).toBe("Ana Maria");
  });

  it("keeps the name carried by a legacy 'Name <address>' value", () => {
    expect(getAssigneeName({ originalAssignedTo: "Front Desk <fd@x.com>" })).toBe("Front Desk");
    expect(getAssigneeName({ originalAssignedTo: "<john.smith@x.com>" })).toBe("John Smith");
    expect(getAssigneeName({ originalAssignedTo: "<>" })).toBe("");
  });

  it("capitalises each part of a name, including accented, hyphenated and apostrophe names", () => {
    expect(getAssigneeName({ originalAssignedTo: "josé.garcía@x.com" })).toBe("José García");
    expect(getAssigneeName({ originalAssignedTo: "émile.zola@x.com" })).toBe("Émile Zola");
    expect(getAssigneeName({ originalAssignedTo: "mary-jane.o'neil@x.com" })).toBe("Mary-Jane O'Neil");
    expect(getAssigneeName({ originalAssignedTo: "POSadmins@x.com" })).toBe("POSadmins");
  });

  it("goes by the text column, not a stale Person display name", () => {
    expect(
      getAssigneeName({
        originalAssignedTo: "facilities@x.com",
        assignedTo: { displayName: "Alice Adams", email: "alice@x.com" },
      })
    ).toBe("Facilities");
  });

  it("uses the Person field when there is no text column", () => {
    expect(getAssigneeName({ assignedTo: { displayName: "Alice Adams", email: "alice@x.com" } })).toBe("Alice Adams");
    expect(getAssigneeName({ assignedTo: { displayName: "", email: "alice.adams@x.com" } })).toBe("Alice Adams");
    expect(getAssigneeName({ assignedTo: { displayName: "   ", email: "alice.adams@x.com" } })).toBe("Alice Adams");
  });

  it("is empty for an unassigned ticket, including a whitespace-only value", () => {
    expect(getAssigneeName({})).toBe("");
    expect(getAssigneeName({ originalAssignedTo: "   " })).toBe("");
  });
});
