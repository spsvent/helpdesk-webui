import { describe, it, expect } from "vitest";
import type { Ticket } from "@/types/ticket";
import {
  createAdminPermissions,
  createSupportPermissions,
  createUserPermissions,
} from "@/types/rbac";
import {
  canEditTicket,
  canViewTicket,
  canAddComment,
  canRequestApproval,
  getQueueEmails,
  isAssignedTo,
  isOwnTicket,
} from "./rbacService";

function makeTicket(overrides: Partial<Ticket> = {}): Ticket {
  return {
    id: "1",
    title: "Test ticket",
    description: "",
    category: "Problem",
    priority: "Normal",
    status: "New",
    problemType: "Tech",
    requester: { displayName: "Requester", email: "requester@x.com" },
    created: "2026-07-01T12:00:00Z",
    modified: "2026-07-01T12:00:00Z",
    createdBy: { displayName: "Requester", email: "requester@x.com" },
    approvalStatus: "None",
    ...overrides,
  };
}

const admin = createAdminPermissions("gm@x.com", "GM", []);
const facilities = createSupportPermissions(
  "jeremiah@x.com",
  "Jeremiah",
  ["g-fac"],
  ["Facilities"],
  [],
  ["facilities@x.com"]
);
const itStaff = createSupportPermissions("it@x.com", "IT", ["g-tech"], ["Tech"], []);
// A sub-type group maps to its department AND narrows it, exactly as
// getUserPermissions builds it for a POS-admins-only member.
const posOnly = createSupportPermissions("pos@x.com", "POS", ["g-pos"], ["Tech"], [
  { problemType: "Tech", problemTypeSub: "POS" },
]);
const regular = createUserPermissions("staff@x.com", "Staff", []);

describe("canEditTicket — department rules", () => {
  it("lets admins edit anything", () => {
    expect(canEditTicket(admin, makeTicket({ problemType: "HR" }))).toBe(true);
  });

  it("lets support staff edit tickets filed under their department", () => {
    expect(canEditTicket(facilities, makeTicket({ problemType: "Facilities" }))).toBe(true);
  });

  it("keeps other departments' tickets read-only for support staff", () => {
    expect(canEditTicket(facilities, makeTicket({ problemType: "Food & Beverage" }))).toBe(false);
  });

  it("lets any support staff edit 'Other' tickets", () => {
    expect(canEditTicket(facilities, makeTicket({ problemType: "Other" }))).toBe(true);
  });

  it("narrows a sub-type group to its sub-type", () => {
    expect(canEditTicket(posOnly, makeTicket({ problemType: "Tech", problemTypeSub: "POS" }))).toBe(true);
    expect(canEditTicket(posOnly, makeTicket({ problemType: "Tech", problemTypeSub: "IT" }))).toBe(false);
    expect(canEditTicket(posOnly, makeTicket({ problemType: "Tech" }))).toBe(false);
  });

  it("lets regular users edit only their own tickets", () => {
    expect(canEditTicket(regular, makeTicket({ originalRequester: "staff@x.com" }))).toBe(true);
    expect(canEditTicket(regular, makeTicket())).toBe(false);
  });
});

describe("canViewTicket / canAddComment — regular users", () => {
  it("shows a regular user their own tickets and teammates' tickets only", () => {
    expect(canViewTicket(regular, makeTicket({ originalRequester: "Staff@X.com" }))).toBe(true);
    expect(canViewTicket(regular, makeTicket(), ["requester@x.com"])).toBe(true);
    expect(canViewTicket(regular, makeTicket())).toBe(false);
  });

  it("lets a regular user comment on their own tickets only", () => {
    expect(canAddComment(regular, makeTicket({ originalRequester: "staff@x.com" }))).toBe(true);
    expect(canAddComment(regular, makeTicket())).toBe(false);
  });

  it("lets support staff see and comment on every ticket", () => {
    expect(canViewTicket(itStaff, makeTicket({ problemType: "HR" }))).toBe(true);
    expect(canAddComment(itStaff, makeTicket({ problemType: "HR" }))).toBe(true);
  });
});

describe("canRequestApproval", () => {
  it("needs a support role, an editable ticket and no pending approval", () => {
    const request = makeTicket({ category: "Request", problemType: "Tech" });
    expect(canRequestApproval(itStaff, request)).toBe(true);
    expect(canRequestApproval(itStaff, { ...request, approvalStatus: "Pending" })).toBe(false);
    expect(canRequestApproval(facilities, request)).toBe(false);
    expect(canRequestApproval(admin, request)).toBe(false);
  });
});

describe("isOwnTicket", () => {
  it("matches the requester case-insensitively", () => {
    expect(isOwnTicket(regular, makeTicket({ originalRequester: "STAFF@x.com" }))).toBe(true);
    expect(isOwnTicket(regular, makeTicket())).toBe(false);
  });
});

describe("canEditTicket — follows the assignee", () => {
  // Ticket #477: filed under Food & Beverage, then handed to the Facilities queue.
  const handedToFacilities = makeTicket({
    problemType: "Food & Beverage",
    problemTypeSub: "Kitchen Equipment",
    originalAssignedTo: "Facilities@x.com",
  });

  it("lets a department's staff edit a ticket assigned to their queue from another department", () => {
    expect(canEditTicket(facilities, handedToFacilities)).toBe(true);
  });

  it("does not open that ticket to other departments' staff", () => {
    expect(canEditTicket(itStaff, handedToFacilities)).toBe(false);
  });

  it("lets support staff edit a ticket assigned to them personally in another department", () => {
    const mine = makeTicket({ problemType: "HR", originalAssignedTo: "IT@x.com" });
    expect(canEditTicket(itStaff, mine)).toBe(true);
  });

  it("lets a regular user work a ticket assigned to them: see, edit and comment", () => {
    const assigned = makeTicket({ problemType: "Retail", originalAssignedTo: "staff@x.com" });
    expect(canViewTicket(regular, assigned)).toBe(true);
    expect(canEditTicket(regular, assigned)).toBe(true);
    expect(canAddComment(regular, assigned)).toBe(true);
  });

  it("falls back to the Person field when there is no OriginalAssignedTo", () => {
    const legacy = makeTicket({ problemType: "HR", assignedTo: { displayName: "Staff", email: "staff@x.com" } });
    expect(canEditTicket(regular, legacy)).toBe(true);
  });

  it("gives a regular user nothing on tickets assigned to someone else", () => {
    const theirs = makeTicket({ originalAssignedTo: "facilities@x.com" });
    expect(canViewTicket(regular, theirs)).toBe(false);
    expect(canEditTicket(regular, theirs)).toBe(false);
    expect(canAddComment(regular, theirs)).toBe(false);
  });

  it("never treats an unassigned ticket as assigned, even to a user with no email yet", () => {
    const signedOut = createUserPermissions("", "", []);
    expect(isAssignedTo(signedOut, makeTicket())).toBe(false);
    expect(isAssignedTo(signedOut, makeTicket({ originalAssignedTo: "  " }))).toBe(false);
    expect(canEditTicket(signedOut, makeTicket())).toBe(false);
  });

  it("lets the assigned team request approval on the ticket", () => {
    expect(canRequestApproval(facilities, { ...handedToFacilities, category: "Request" })).toBe(true);
  });
});

describe("getQueueEmails", () => {
  const rules = [
    { department: "Tech", subCategory: "POS", assignTo: "POSadmins@x.com" },
    { department: "Tech", assignTo: "itav@x.com" },
    { department: "Facilities", assignTo: "Facilities@x.com" },
    { department: "Facilities", subCategory: "Janitorial", assignTo: "facilities@x.com" },
    { department: "Other", assignTo: "GeneralManagers@x.com" },
    { assignTo: "catchall@x.com" },
    { department: "Facilities", assignTo: "   " },
  ];

  it("returns where a department's tickets are routed, lowercased and deduped", () => {
    expect(getQueueEmails(rules, ["Facilities"], [])).toEqual(["facilities@x.com"]);
  });

  it("includes every queue of a fully covered department", () => {
    expect(getQueueEmails(rules, ["Tech"], []).sort()).toEqual(["itav@x.com", "posadmins@x.com"]);
  });

  it("limits a sub-type group to that sub-type's queue", () => {
    expect(
      getQueueEmails(rules, ["Tech"], [{ problemType: "Tech", problemTypeSub: "POS" }])
    ).toEqual(["posadmins@x.com"]);
  });

  it("never hands out the Other triage queue or a catch-all rule's address", () => {
    const all = getQueueEmails(rules, ["Tech", "Facilities"], []);
    expect(all).not.toContain("generalmanagers@x.com");
    expect(all).not.toContain("catchall@x.com");
    expect(all).not.toContain("");
  });

  it("is empty for someone with no departments", () => {
    expect(getQueueEmails(rules, [], [])).toEqual([]);
  });
});
