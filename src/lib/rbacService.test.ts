import { describe, it, expect, vi, afterEach } from "vitest";
import type { Client } from "@microsoft/microsoft-graph-client";
import type { Ticket } from "@/types/ticket";
import {
  createAdminPermissions,
  createSupportPermissions,
  createUserPermissions,
} from "@/types/rbac";
import { AUTO_ASSIGNMENT_RULES } from "./autoAssignConfig";
import {
  canDeleteAttachments,
  canEditTicket,
  canMergeTicket,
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
const itStaff = createSupportPermissions("it@x.com", "IT", ["g-tech"], ["Tech"], [], []);
// A sub-type group maps to its department AND narrows it, exactly as
// getUserPermissions builds it for a POS-admins-only member.
const posOnly = createSupportPermissions(
  "pos@x.com",
  "POS",
  ["g-pos"],
  ["Tech"],
  [{ problemType: "Tech", problemTypeSub: "POS" }],
  []
);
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

  it("matches the queue address whatever its letter case, on either side", () => {
    const mixedCase = createSupportPermissions("j@x.com", "J", [], ["Facilities"], [], ["Facilities@X.com"]);
    expect(mixedCase.queueEmails).toEqual(["facilities@x.com"]);
    expect(isAssignedTo(mixedCase, makeTicket({ originalAssignedTo: " FACILITIES@x.com " }))).toBe(true);
  });
});

// Merging and removing attachments take more than being handed the work.
describe.each([
  ["canMergeTicket", canMergeTicket],
  ["canDeleteAttachments", canDeleteAttachments],
])("%s", (_name, allowed) => {
  const assignedToRegular = makeTicket({ problemType: "Retail", originalAssignedTo: "staff@x.com" });

  it("is allowed for staff on any ticket they can edit, including one assigned to their queue", () => {
    expect(allowed(admin, makeTicket({ problemType: "HR" }))).toBe(true);
    expect(allowed(facilities, makeTicket({ problemType: "Facilities" }))).toBe(true);
    expect(
      allowed(facilities, makeTicket({ problemType: "Retail", originalAssignedTo: "facilities@x.com" }))
    ).toBe(true);
  });

  it("is not allowed for staff on a ticket that is read-only for them", () => {
    expect(allowed(facilities, makeTicket({ problemType: "HR" }))).toBe(false);
  });

  it("stays with a regular user on their own ticket", () => {
    expect(allowed(regular, makeTicket({ originalRequester: "staff@x.com" }))).toBe(true);
  });

  it("is not given to a regular user who is only the assignee", () => {
    expect(canEditTicket(regular, assignedToRegular)).toBe(true);
    expect(allowed(regular, assignedToRegular)).toBe(false);
  });

  it("is not given to a regular user on a ticket that is neither theirs nor assigned to them", () => {
    expect(allowed(regular, makeTicket())).toBe(false);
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

  it("keeps a sub-type group off an address that also serves the rest of its department", () => {
    // Same shape as the fallback rules: POS and IT both land on itav@.
    const shared = [
      { department: "Tech", subCategory: "POS", assignTo: "itav@x.com" },
      { department: "Tech", subCategory: "IT", assignTo: "itav@x.com" },
    ];
    const pos = [{ problemType: "Tech", problemTypeSub: "POS" }];
    expect(getQueueEmails(shared, ["Tech"], pos)).toEqual([]);
    expect(getQueueEmails(shared, [], pos)).toEqual([]);
    expect(getQueueEmails(shared, ["Tech"], [])).toEqual(["itav@x.com"]);
  });

  it("keeps a triage address with the admins even when a department's own rule points at it", () => {
    const triage = [
      { department: "Finance", assignTo: "GeneralManagers@x.com" },
      { department: "Other", assignTo: "generalmanagers@x.com" },
      { department: "HR", assignTo: "everything@x.com" },
      { assignTo: "Everything@x.com" },
    ];
    expect(getQueueEmails(triage, ["Finance", "HR"], [])).toEqual([]);
  });

  it("gives a group mapped to the Other department no queue", () => {
    expect(getQueueEmails(rules, ["Other"], [])).toEqual([]);
  });

  it("ignores rules limited to a Category or Priority: those are hand-offs, not the team's queue", () => {
    const conditional = [
      { department: "Operations", priority: "Urgent", assignTo: "safety@x.com" },
      { department: "Operations", category: "Request", assignTo: "gm@x.com" },
      { department: "Operations", assignTo: "operations@x.com" },
    ];
    expect(getQueueEmails(conditional, ["Operations"], [])).toEqual(["operations@x.com"]);
  });

  it("treats an Other or no-department rule's address as triage even when that rule has a condition", () => {
    // Withholding wins over "conditional rules are ignored": when in doubt, no queue.
    const urgentCatchAll = [
      { department: "Safety", assignTo: "safety@x.com" },
      { priority: "Urgent", assignTo: "Safety@x.com" },
    ];
    expect(getQueueEmails(urgentCatchAll, ["Safety"], [])).toEqual([]);

    const otherRequests = [
      { department: "HR", assignTo: "hr@x.com" },
      { department: "Other", category: "Request", assignTo: "hr@x.com" },
    ];
    expect(getQueueEmails(otherRequests, ["HR"], [])).toEqual([]);
  });

  it("keeps a sub-type group off an address a conditional rule sends the rest of its department to", () => {
    const viaCondition = [
      { department: "Tech", assignTo: "itav@x.com" },
      { department: "Tech", subCategory: "POS", assignTo: "shared@x.com" },
      { department: "Tech", subCategory: "IT", priority: "Urgent", assignTo: "shared@x.com" },
    ];
    const pos = [{ problemType: "Tech", problemTypeSub: "POS" }];
    expect(getQueueEmails(viaCondition, ["Tech"], pos)).toEqual([]);
    expect(getQueueEmails(viaCondition, ["Tech"], []).sort()).toEqual(["itav@x.com", "shared@x.com"]);

    // The same through a Category row, and through a conditional row for the whole department.
    const viaCategory = [
      { department: "Tech", subCategory: "POS", assignTo: "shared@x.com" },
      { department: "Tech", subCategory: "IT", category: "Request", assignTo: "shared@x.com" },
    ];
    expect(getQueueEmails(viaCategory, ["Tech"], pos)).toEqual([]);

    const wholeDepartment = [
      { department: "Tech", subCategory: "POS", assignTo: "shared@x.com" },
      { department: "Tech", priority: "Urgent", assignTo: "shared@x.com" },
    ];
    expect(getQueueEmails(wholeDepartment, ["Tech"], pos)).toEqual([]);
  });

  it("does not take a sub-type group's own address away because of a conditional rule for that sub-type", () => {
    const pos = [{ problemType: "Tech", problemTypeSub: "POS" }];
    const ownCondition = [
      { department: "Tech", subCategory: "POS", assignTo: "pos@x.com" },
      { department: "Tech", subCategory: "POS", priority: "Urgent", assignTo: "pos@x.com" },
    ];
    expect(getQueueEmails(ownCondition, ["Tech"], pos)).toEqual(["pos@x.com"]);
  });

  it("narrows only the department the sub-type group belongs to, not the member's other departments", () => {
    const pos = [{ problemType: "Tech", problemTypeSub: "POS" }];
    const sharedElsewhere = [
      { department: "Facilities", assignTo: "shared@x.com" },
      { department: "Operations", assignTo: "shared@x.com" },
    ];
    expect(getQueueEmails(sharedElsewhere, ["Tech", "Facilities"], pos)).toEqual(["shared@x.com"]);
  });

  it("lets two departments share an address: each one's plain rule makes it their queue (accepted)", () => {
    const sharedAddress = [
      { department: "Facilities", assignTo: "shared@x.com" },
      { department: "Operations", assignTo: "shared@x.com" },
    ];
    expect(getQueueEmails(sharedAddress, ["Facilities"], [])).toEqual(["shared@x.com"]);
    expect(getQueueEmails(sharedAddress, ["Operations"], [])).toEqual(["shared@x.com"]);
  });

  it("treats the address of a department's plain rule as its queue, even a person's (accepted)", () => {
    // Documented trade-off: a plain rule is where that team's work lands, so
    // the team can edit whatever is assigned there.
    const personal = [{ department: "Marketing", assignTo: "jane.doe@x.com" }];
    expect(getQueueEmails(personal, ["Marketing"], [])).toEqual(["jane.doe@x.com"]);
  });

  it("does not throw on an address that is not text", () => {
    const odd = [
      { department: "Facilities", assignTo: 42 as unknown as string },
      { department: "Facilities", assignTo: null as unknown as string },
      { department: "Facilities", assignTo: undefined as unknown as string },
      { department: "Facilities", assignTo: "facilities@x.com" },
    ];
    expect(getQueueEmails(odd, ["Facilities"], [])).toContain("facilities@x.com");
  });
});

describe("getQueueEmails — the fallback rules that ship in the repo", () => {
  const pos = [{ problemType: "Tech", problemTypeSub: "POS" }];

  it("gives a POS-only member the POS queue and never the IT queue, in both RBAC shapes", () => {
    // List-backed RBAC maps the POS group to Tech AND narrows it; the hardcoded
    // RBAC fallback gives the narrowing only.
    expect(getQueueEmails(AUTO_ASSIGNMENT_RULES, ["Tech"], pos)).toEqual(["posadmins@skyparksantasvillage.com"]);
    expect(getQueueEmails(AUTO_ASSIGNMENT_RULES, [], pos)).toEqual(["posadmins@skyparksantasvillage.com"]);
  });

  it("gives full Tech staff both Tech queues", () => {
    expect(getQueueEmails(AUTO_ASSIGNMENT_RULES, ["Tech"], []).sort()).toEqual([
      "itav@skyparksantasvillage.com",
      "posadmins@skyparksantasvillage.com",
    ]);
  });

  it("gives every other department exactly its own queue", () => {
    expect(getQueueEmails(AUTO_ASSIGNMENT_RULES, ["Facilities"], [])).toEqual(["facilities@skyparksantasvillage.com"]);
    expect(getQueueEmails(AUTO_ASSIGNMENT_RULES, ["Operations"], [])).toEqual(["operations@skyparksantasvillage.com"]);
    expect(getQueueEmails(AUTO_ASSIGNMENT_RULES, ["HR"], [])).toEqual(["hr@skyparksantasvillage.com"]);
  });
});

// getUserPermissions is where the queue addresses are worked out at sign-in.
// These run the real function against a fake Graph client, so removing the
// wiring (or the fallback) fails a test instead of quietly switching the fix off.
describe("getUserPermissions — queue addresses at sign-in", () => {
  const RBAC_LIST = "rbac-list";
  const RULES_LIST = "rules-list";

  type Row = Record<string, unknown>;

  const rbacRows: Row[] = [
    { Title: "GMs", GroupId: "g-admin", GroupType: "admin" },
    { Title: "Facilities", GroupId: "g-fac", GroupType: "department", Department: "Facilities" },
    { Title: "HR", GroupId: "g-hr", GroupType: "department", Department: "HR" },
    { Title: "Guest Services", GroupId: "g-cs", GroupType: "department", Department: "Customer Service" },
    { Title: "POS Admins", GroupId: "g-pos", GroupType: "department", Department: "Tech", ProblemTypeSub: "POS" },
    { Title: "Everyone", GroupId: "g-vis", GroupType: "visibility" },
  ];
  const listRules: Row[] = [
    { Title: "Facilities", Department: "Facilities", AssignToEmail: "Facilities@x.com" },
    { Title: "Guest Services", Department: "Customer Service", AssignToEmail: "Admissions@x.com" },
    { Title: "IT", Department: "Tech", AssignToEmail: "itav@x.com" },
    { Title: "Other", Department: "Other", AssignToEmail: "GeneralManagers@x.com" },
  ];

  /** A Graph client serving the signed-in user's groups and the two lists. */
  function fakeGraph(groups: string[], rules: Row[] | Error) {
    const reads: string[] = [];
    const asItems = (rows: Row[]) => ({ value: rows.map((fields, i) => ({ id: String(i + 1), fields })) });
    const client = {
      api(path: string) {
        const request = {
          select: () => request,
          get: async () => {
            reads.push(path);
            if (path === "/me/memberOf") {
              return { value: groups.map((id) => ({ id, "@odata.type": "#microsoft.graph.group" })) };
            }
            if (path.includes(`/lists/${RBAC_LIST}/`)) return asItems(rbacRows);
            if (path.includes(`/lists/${RULES_LIST}/`)) {
              if (rules instanceof Error) throw rules;
              return asItems(rules);
            }
            throw new Error(`unexpected Graph call: ${path}`);
          },
        };
        return request;
      },
    };
    return {
      client: client as unknown as Client,
      readRules: () => reads.some((path) => path.includes(`/lists/${RULES_LIST}/`)),
    };
  }

  /** A fresh copy of the service: its config caches and env lookups are per module. */
  async function freshService() {
    vi.resetModules();
    vi.stubEnv("NEXT_PUBLIC_SHAREPOINT_SITE_ID", "site");
    vi.stubEnv("NEXT_PUBLIC_RBAC_GROUPS_LIST_ID", RBAC_LIST);
    vi.stubEnv("NEXT_PUBLIC_AUTO_ASSIGN_LIST_ID", RULES_LIST);
    vi.stubEnv("NEXT_PUBLIC_ADMIN_EMAILS", "");
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
    return import("./rbacService");
  }

  afterEach(() => {
    vi.doUnmock("./autoAssignConfigService");
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  it("gives a department member the address the list routes their department to", async () => {
    const service = await freshService();
    const { client } = fakeGraph(["g-fac"], listRules);
    const perms = await service.getUserPermissions(client, "jeremiah@x.com", "Jeremiah");

    expect(perms.role).toBe("support");
    expect(perms.queueEmails).toEqual(["facilities@x.com"]);
    // Ticket #477 end to end: filed under Food & Beverage, assigned to Facilities.
    const ticket477 = makeTicket({ problemType: "Food & Beverage", originalAssignedTo: "Facilities@x.com" });
    expect(service.canEditTicket(perms, ticket477)).toBe(true);
  });

  it("uses the hardcoded rules when the list cannot be read", async () => {
    const service = await freshService();
    const { client } = fakeGraph(["g-fac"], new Error("throttled"));
    const perms = await service.getUserPermissions(client, "jeremiah@x.com", "Jeremiah");

    expect(perms.role).toBe("support");
    expect(perms.queueEmails).toEqual(["facilities@skyparksantasvillage.com"]);
  });

  it("does not hand a POS-only member the IT queue when the list cannot be read", async () => {
    const service = await freshService();
    const { client } = fakeGraph(["g-pos"], new Error("throttled"));
    const perms = await service.getUserPermissions(client, "pos@x.com", "POS");

    expect(perms.queueEmails).toEqual(["posadmins@skyparksantasvillage.com"]);
    const itTicket = makeTicket({
      problemType: "Tech",
      problemTypeSub: "IT",
      originalAssignedTo: "itav@skyparksantasvillage.com",
    });
    expect(service.canEditTicket(perms, itTicket)).toBe(false);
  });

  it("does not hand a POS-only member the IT queue under list rules either", async () => {
    const service = await freshService();
    const { client } = fakeGraph(["g-pos"], [
      ...listRules,
      { Title: "POS", Department: "Tech", SubCategory: "POS", AssignToEmail: "itav@x.com" },
      { Title: "POS software", Department: "Tech", SubCategory: "POS", SpecificType: "Software - POS", AssignToEmail: "POSadmins@x.com" },
    ]);
    const perms = await service.getUserPermissions(client, "pos@x.com", "POS");

    expect(perms.queueEmails).toEqual(["posadmins@x.com"]);
  });

  it("uses the hardcoded rule for a department the list has no row for", async () => {
    const service = await freshService();
    const { client } = fakeGraph(["g-hr"], listRules);
    const perms = await service.getUserPermissions(client, "hr.person@x.com", "HR");

    expect(perms.queueEmails).toEqual(["hr@skyparksantasvillage.com"]);
  });

  // A list row with any condition leaves some of the department's tickets to
  // the hardcoded rule, so that rule's address still counts. Rows limited to a
  // Category or Priority add nothing themselves; narrower plain rows do.
  it.each([
    ["Priority", { Priority: "Urgent" }, ["hr@skyparksantasvillage.com"]],
    ["Category", { Category: "Request" }, ["hr@skyparksantasvillage.com"]],
    ["SubCategory", { SubCategory: "Payroll" }, ["hr@skyparksantasvillage.com", "partial@x.com"]],
    ["SpecificType", { SpecificType: "W-2" }, ["hr@skyparksantasvillage.com", "partial@x.com"]],
  ])(
    "uses the hardcoded rule when the list's only row for the department has a %s",
    async (_condition, condition, expected) => {
      const service = await freshService();
      const { client } = fakeGraph(["g-hr"], [
        ...listRules,
        { Title: "HR partial", Department: "HR", ...condition, AssignToEmail: "partial@x.com" },
      ]);
      const perms = await service.getUserPermissions(client, "hr.person@x.com", "HR");

      expect(perms.queueEmails.slice().sort()).toEqual(expected);
    }
  );

  it("adds no hardcoded address when a plain row with no department routes everything", async () => {
    const service = await freshService();
    const { client } = fakeGraph(["g-hr"], [{ Title: "Everything", AssignToEmail: "frontdesk@x.com" }]);
    const perms = await service.getUserPermissions(client, "hr.person@x.com", "HR");

    expect(perms.role).toBe("support");
    expect(perms.queueEmails).toEqual([]);
  });

  it("does not add the hardcoded address for a department the list routes itself", async () => {
    // The list sends Customer Service to Admissions@; the hardcoded rule's
    // guestservices@ address is not where those tickets go.
    const service = await freshService();
    const { client } = fakeGraph(["g-cs"], listRules);
    const perms = await service.getUserPermissions(client, "cs@x.com", "CS");

    expect(perms.queueEmails).toEqual(["admissions@x.com"]);
  });

  it("skips inactive list rows", async () => {
    const service = await freshService();
    const { client } = fakeGraph(["g-fac"], [
      { Title: "Old", Department: "Facilities", AssignToEmail: "old-facilities@x.com", IsActive: false },
      ...listRules,
    ]);
    const perms = await service.getUserPermissions(client, "jeremiah@x.com", "Jeremiah");

    expect(perms.queueEmails).toEqual(["facilities@x.com"]);
  });

  it("gives admins and regular users no queue, and never reads the rules for them", async () => {
    let service = await freshService();
    const adminGraph = fakeGraph(["g-admin", "g-fac"], listRules);
    const adminPerms = await service.getUserPermissions(adminGraph.client, "gm@x.com", "GM");
    expect(adminPerms.role).toBe("admin");
    expect(adminPerms.queueEmails).toEqual([]);
    expect(adminGraph.readRules()).toBe(false);

    service = await freshService();
    const userGraph = fakeGraph(["g-vis"], listRules);
    const userPerms = await service.getUserPermissions(userGraph.client, "staff@x.com", "Staff");
    expect(userPerms.role).toBe("user");
    expect(userPerms.queueEmails).toEqual([]);
    expect(userGraph.readRules()).toBe(false);
  });

  it("keeps a support user in their role when a rule's address is not text", async () => {
    const service = await freshService();
    const { client } = fakeGraph(["g-fac"], [
      { Title: "Broken", Department: "Facilities", AssignToEmail: { Email: "facilities@x.com" } },
      ...listRules,
    ]);
    const perms = await service.getUserPermissions(client, "jeremiah@x.com", "Jeremiah");

    expect(perms.role).toBe("support");
    expect(perms.queueEmails).toContain("facilities@x.com");
  });

  it("keeps a support user in their role, with department rights only, if working out the queues fails", async () => {
    vi.resetModules();
    vi.doMock("./autoAssignConfigService", () => ({
      fetchAutoAssignConfig: async () => {
        throw new Error("boom");
      },
    }));
    const service = await freshService();
    const { client } = fakeGraph(["g-fac"], listRules);
    const perms = await service.getUserPermissions(client, "jeremiah@x.com", "Jeremiah");

    expect(perms.role).toBe("support");
    expect(perms.editableDepartments).toEqual(["Facilities"]);
    expect(perms.queueEmails).toEqual([]);
  });
});
