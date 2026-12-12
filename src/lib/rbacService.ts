// RBAC Service - Permission logic and group membership queries
import { Client } from "@microsoft/microsoft-graph-client";
import { Ticket, getAssigneeEmail } from "@/types/ticket";
import {
  UserPermissions,
  SubtypeRestriction,
  createAdminPermissions,
  createSupportPermissions,
  createUserPermissions,
} from "@/types/rbac";
import {
  isHardcodedAdmin,
  ADMIN_EMAILS,
} from "./rbacConfig";
import {
  fetchRBACConfig,
  filterAllowedGroups,
  getVisibilityGroupIds,
  hasElevatedPermissions,
  RBACConfig,
} from "./rbacConfigService";
import { fetchAutoAssignConfig } from "./autoAssignConfigService";
import { AUTO_ASSIGNMENT_RULES } from "./autoAssignConfig";

interface GraphMemberOfResponse {
  value: Array<{
    id: string;
    "@odata.type": string;
    displayName?: string;
  }>;
}

// Cached RBAC config
let rbacConfig: RBACConfig | null = null;

// Cached user group memberships (per session, keyed by user email)
let userGroupMembershipsCache: { email: string; groups: string[] } | null = null;

// Cached group member emails (keyed by joined group IDs)
let groupMemberEmailsCache: { key: string; emails: string[] } | null = null;

/**
 * Initialize/fetch the RBAC configuration from SharePoint
 */
export async function initRBACConfig(client: Client): Promise<RBACConfig> {
  if (!rbacConfig) {
    rbacConfig = await fetchRBACConfig(client);
  }
  return rbacConfig;
}

/**
 * Fetch the current user's group memberships from Microsoft Graph
 * Filters to only include allowed groups from RBAC config
 * Caches result per user email to avoid repeated API calls
 */
export async function getUserGroupMemberships(client: Client, userEmail?: string): Promise<string[]> {
  // Check cache first (if we have the user email)
  if (userEmail && userGroupMembershipsCache && userGroupMembershipsCache.email === userEmail) {
    return userGroupMembershipsCache.groups;
  }

  try {
    // Ensure RBAC config is loaded
    const config = await initRBACConfig(client);

    // Use memberOf to get all groups the user belongs to
    const response: GraphMemberOfResponse = await client
      .api("/me/memberOf")
      .select("id,displayName")
      .get();

    // Filter to only include groups (not roles or other directory objects)
    const allGroupIds = response.value
      .filter((item) => item["@odata.type"] === "#microsoft.graph.group")
      .map((group) => group.id);

    // Filter to only allowed groups
    const groups = filterAllowedGroups(allGroupIds, config);

    // Cache the result
    if (userEmail) {
      userGroupMembershipsCache = { email: userEmail, groups };
    }

    return groups;
  } catch (error) {
    console.error("Failed to fetch group memberships:", error);
    return [];
  }
}

/**
 * Get the full permissions object for a user
 */
export async function getUserPermissions(
  client: Client,
  email: string,
  displayName: string
): Promise<UserPermissions> {
  // Check if hardcoded admin first (no need to fetch groups)
  if (isHardcodedAdmin(email)) {
    return createAdminPermissions(email, displayName, []);
  }

  // Fetch RBAC config and group memberships (with caching by email)
  const config = await initRBACConfig(client);
  const groupIds = await getUserGroupMemberships(client, email);

  // Check purchaser/inventory membership (applies to any role)
  const isPurchaser = groupIds.some((id) => config.purchaserGroupIds.has(id));
  const isInventory = groupIds.some((id) => config.inventoryGroupIds.has(id));

  // Check if admin group member
  if (groupIds.some((id) => config.adminGroupIds.has(id))) {
    return createAdminPermissions(email, displayName, groupIds);
  }

  // Check if support staff (member of any department group)
  if (groupIds.some((id) => config.departmentGroupIds.has(id))) {
    const departments = getDepartmentsForGroupsFromConfig(groupIds, config);
    const subtypeRestrictions = getSubtypeRestrictionsFromConfig(groupIds, config);
    const queueEmails = await loadQueueEmails(client, departments, subtypeRestrictions);

    const perms = createSupportPermissions(
      email,
      displayName,
      groupIds,
      departments,
      subtypeRestrictions,
      queueEmails
    );
    perms.isPurchaser = isPurchaser;
    perms.isInventory = isInventory;
    return perms;
  }

  // Regular user - store only visibility groups for ticket sharing
  const visibilityGroupIds = getVisibilityGroupIds(groupIds, config);
  const perms = createUserPermissions(email, displayName, visibilityGroupIds);
  perms.isPurchaser = isPurchaser;
  perms.isInventory = isInventory;
  return perms;
}

/**
 * Get departments a user can edit based on config
 */
function getDepartmentsForGroupsFromConfig(
  groupIds: string[],
  config: RBACConfig
): string[] {
  const departments: string[] = [];
  for (const groupId of groupIds) {
    const dept = config.groupIdToDepartment.get(groupId);
    if (dept && !departments.includes(dept)) {
      departments.push(dept);
    }
  }
  return departments;
}

/**
 * Get subtype restrictions based on config
 */
function getSubtypeRestrictionsFromConfig(
  groupIds: string[],
  config: RBACConfig
): Array<{ problemType: string; problemTypeSub: string }> {
  const restrictions: Array<{ problemType: string; problemTypeSub: string }> = [];
  for (const groupId of groupIds) {
    const subtype = config.groupIdToSubtype.get(groupId);
    if (subtype) {
      restrictions.push(subtype);
    }
  }
  return restrictions;
}

/**
 * Whether the user's department groups cover a department / sub-type.
 *
 * A department group covers its whole department. A sub-type group (e.g. POS
 * Admins) covers only that sub-type, and narrows its department to it.
 */
function coversDepartment(
  editableDepartments: string[],
  subtypeRestrictions: SubtypeRestriction[],
  problemType: string,
  problemTypeSub?: string
): boolean {
  const restrictionsForDept = subtypeRestrictions.filter(
    (r) => r.problemType === problemType
  );
  if (restrictionsForDept.length > 0) {
    return restrictionsForDept.some((r) => r.problemTypeSub === problemTypeSub);
  }
  return editableDepartments.includes(problemType);
}

/** The parts of an auto-assign rule that say whose queue an address is. */
export interface QueueRule {
  department?: string;
  subCategory?: string;
  category?: string;
  priority?: string;
  assignTo: string;
}

/**
 * The department queue addresses a support user works (lowercased): where the
 * auto-assign rules send the tickets of a department / sub-type their groups
 * cover. Department is the link because a queue address is often a shared
 * mailbox (facilities@, operations@), which has no group membership to check.
 *
 * Routing rules were not written as an access list, so only a team's own plain
 * rules count, and every doubt is settled by withholding the address:
 *  - Triage addresses (any rule for the "Other" department or with no
 *    department, with or without further conditions) stay with the admins who
 *    run them, even when a department's own rule points there too.
 *  - A sub-type group (POS Admins) never gets an address that any rule sends
 *    another part of its department to (the fallback rules send both Tech/POS
 *    and Tech/IT to itav@).
 *  - A rule limited to a Category or Priority is an exception or a hand-off
 *    ("urgent goes to the manager"), not where the team's work lives.
 *
 * Still possible, and accepted: a plain rule that routes one department's
 * tickets to another department's address makes both teams editors of that queue.
 */
export function getQueueEmails(
  rules: QueueRule[],
  editableDepartments: string[],
  subtypeRestrictions: SubtypeRestriction[]
): string[] {
  const narrowed = new Set(subtypeRestrictions.map((r) => r.problemType));
  const theirs = new Set<string>();
  const notTheirs = new Set<string>();

  for (const rule of rules) {
    const email = String(rule.assignTo ?? "").trim().toLowerCase();
    if (!email) continue;

    if (!rule.department || rule.department === "Other") {
      notTheirs.add(email);
      continue;
    }

    const covered = coversDepartment(
      editableDepartments,
      subtypeRestrictions,
      rule.department,
      rule.subCategory
    );
    if (!covered) {
      if (narrowed.has(rule.department)) notTheirs.add(email);
      continue;
    }
    if (rule.category || rule.priority) continue;

    theirs.add(email);
  }

  return Array.from(theirs).filter((email) => !notTheirs.has(email));
}

/**
 * Load the queue addresses for a support user.
 *
 * The rules are the SharePoint AutoAssignRules list, plus the hardcoded
 * fallback rules of every department the list cannot fully route (no rule for
 * that department without further conditions). The code that assigns tickets
 * falls back the same way, ticket by ticket, whenever no list rule matches
 * (new/page.tsx, approvalSafetyNet, DetailsPanel), so those hardcoded rules
 * still say where some of that department's tickets land. When the list cannot
 * be read at all, that is every hardcoded rule.
 *
 * Never rejects: a failure here would drop the user out of their role at
 * sign-in. On an unexpected error they keep department-only edit rights.
 */
async function loadQueueEmails(
  client: Client,
  editableDepartments: string[],
  subtypeRestrictions: SubtypeRestriction[]
): Promise<string[]> {
  try {
    const listRules = (await fetchAutoAssignConfig(client)).rules;
    const listRoutesAll = (department?: string) =>
      listRules.some(
        (rule) =>
          (!rule.department || rule.department === department) &&
          !rule.subCategory &&
          !rule.specificType &&
          !rule.category &&
          !rule.priority
      );
    const rules: QueueRule[] = [
      ...listRules.map((rule) => ({
        department: rule.department,
        subCategory: rule.subCategory,
        category: rule.category,
        priority: rule.priority,
        assignTo: rule.assignToEmail,
      })),
      ...AUTO_ASSIGNMENT_RULES.filter((rule) => !listRoutesAll(rule.department)),
    ];
    return getQueueEmails(rules, editableDepartments, subtypeRestrictions);
  } catch (error) {
    console.warn("Could not work out queue addresses; using department rights only:", error);
    return [];
  }
}

/**
 * Check if a ticket is assigned to the user: to them directly, or to a
 * department queue they work.
 */
export function isAssignedTo(permissions: UserPermissions, ticket: Ticket): boolean {
  const assignee = getAssigneeEmail(ticket);
  if (!assignee) return false;
  return (
    assignee === permissions.email.toLowerCase() ||
    permissions.queueEmails.includes(assignee)
  );
}

/**
 * Check if a user can edit a specific ticket
 */
export function canEditTicket(
  permissions: UserPermissions,
  ticket: Ticket
): boolean {
  // Admins can edit all tickets
  if (permissions.role === "admin") {
    return true;
  }

  // Whoever a ticket is assigned to can work it, whatever their role and
  // whatever department it was filed under. Without this, a ticket handed to
  // another team stayed read-only for the very people asked to resolve it.
  if (isAssignedTo(permissions, ticket)) {
    return true;
  }

  // Regular users can otherwise only edit their own tickets
  if (permissions.role === "user") {
    return isOwnTicket(permissions, ticket);
  }

  // Support staff - check department or subtype match
  if (permissions.role === "support") {
    if (
      coversDepartment(
        permissions.editableDepartments,
        permissions.subtypeRestrictions,
        ticket.problemType,
        ticket.problemTypeSub
      )
    ) {
      return true;
    }

    // Check if "Other" department - any support staff can edit
    if (ticket.problemType === "Other" && permissions.canEditOtherDepartment) {
      return true;
    }
  }

  return false;
}

/**
 * Whether the user holds a ticket in their own right: staff with edit rights
 * on it, or a regular user who is its requester. A regular user who is only
 * the assignee was handed the work. That covers updating the ticket and adding
 * to it, not the two actions below.
 */
function holdsTicket(permissions: UserPermissions, ticket: Ticket): boolean {
  if (!canEditTicket(permissions, ticket)) return false;
  return permissions.role !== "user" || isOwnTicket(permissions, ticket);
}

/**
 * Check if a user can merge a ticket into another one. Merging closes the
 * ticket and searches every open ticket for a target.
 */
export function canMergeTicket(
  permissions: UserPermissions,
  ticket: Ticket
): boolean {
  return holdsTicket(permissions, ticket);
}

/**
 * Check if a user can remove attachments from a ticket. Removal is permanent
 * and leaves no record, and the files are usually the requester's.
 */
export function canDeleteAttachments(
  permissions: UserPermissions,
  ticket: Ticket
): boolean {
  return holdsTicket(permissions, ticket);
}

/**
 * Check if the ticket creator has elevated permissions (admin/support)
 * If so, their tickets should not be visible to regular users via group sharing
 */
export function isCreatorElevated(ticket: Ticket): boolean {
  // originalRequester first: tickets are created app-only by the Function App,
  // so createdBy is the app identity, not a person. Reading createdBy first
  // would short-circuit to a non-admin address and silently stop hiding
  // admin-created tickets from regular users via group sharing.
  const creatorEmail = ticket.originalRequester || ticket.createdBy?.email || ticket.requester?.email;

  if (!creatorEmail) return false;

  // Check if creator is a hardcoded admin
  if (ADMIN_EMAILS.some(
    (adminEmail) => adminEmail.toLowerCase() === creatorEmail.toLowerCase()
  )) {
    return true;
  }

  // Note: We can't check group memberships here without async calls
  // For a more complete check, we'd need to maintain a list of elevated user emails
  // For now, we rely on the hardcoded admin list
  // TODO: Consider adding "elevated users" list to SharePoint for runtime checking

  return false;
}

/**
 * Check if a user can view a specific ticket
 */
export function canViewTicket(
  permissions: UserPermissions,
  ticket: Ticket,
  groupMemberEmails?: string[]
): boolean {
  // Admins and support staff can see all tickets
  if (permissions.canSeeAllTickets) {
    return true;
  }

  // Regular users can see their own tickets
  if (isOwnTicket(permissions, ticket)) {
    return true;
  }

  // ...and tickets assigned to them
  if (isAssignedTo(permissions, ticket)) {
    return true;
  }

  // Regular users can see tickets from members of their groups
  // BUT NOT if the ticket creator has elevated permissions (admin/support)
  if (groupMemberEmails && groupMemberEmails.length > 0) {
    // Skip group-based visibility if creator is admin/support
    if (isCreatorElevated(ticket)) {
      return false;
    }

    const requesterEmail = ticket.originalRequester || ticket.requester.email;
    if (
      groupMemberEmails.some(
        (email) => email.toLowerCase() === requesterEmail.toLowerCase()
      )
    ) {
      return true;
    }
  }

  return false;
}

/**
 * Check if a ticket belongs to the current user
 */
export function isOwnTicket(permissions: UserPermissions, ticket: Ticket): boolean {
  const requesterEmail = ticket.originalRequester || ticket.requester.email;
  return (
    requesterEmail.toLowerCase() === permissions.email.toLowerCase() ||
    ticket.createdBy.email.toLowerCase() === permissions.email.toLowerCase()
  );
}

/**
 * Check if user can add comments to a ticket
 */
export function canAddComment(
  permissions: UserPermissions,
  ticket: Ticket
): boolean {
  // Admins can always add comments
  if (permissions.role === "admin") {
    return true;
  }

  // Support staff can add comments to any ticket (they can see all)
  if (permissions.role === "support") {
    return true;
  }

  // Regular users can comment on their own tickets
  if (isOwnTicket(permissions, ticket)) {
    return true;
  }

  // The assignee can always comment on the ticket they were given
  if (isAssignedTo(permissions, ticket)) {
    return true;
  }

  // Users with matching visibility keywords can comment on pending Request tickets
  if (
    permissions.visibilityKeywordMatch &&
    ticket.category === "Request" &&
    ticket.approvalStatus === "Pending"
  ) {
    return true;
  }

  return false;
}

/**
 * Check if user can delete a ticket
 */
export function canDeleteTicket(permissions: UserPermissions): boolean {
  return permissions.canDelete;
}

/**
 * Get list of all users in the user's groups (for ticket visibility)
 * This requires additional Graph API calls to list group members
 * Only fetches members from visibility groups (not department/admin groups)
 * Caches result per group set to avoid repeated API calls
 */
export async function getGroupMemberEmails(client: Client, groupIds: string[]): Promise<string[]> {
  const config = rbacConfig;

  // If config not loaded, groupIds should already be filtered visibility groups
  // from getUserPermissions, so we can use them directly
  let relevantGroupIds = groupIds;

  // If config is available, filter out elevated groups
  if (config) {
    relevantGroupIds = groupIds.filter(
      (id) => !config.elevatedGroupIds.has(id)
    );
  }

  // Create cache key from sorted group IDs
  const cacheKey = [...relevantGroupIds].sort().join(",");

  // Check cache first
  if (groupMemberEmailsCache && groupMemberEmailsCache.key === cacheKey) {
    return groupMemberEmailsCache.emails;
  }

  // Fetch members from all groups in parallel
  const memberPromises = relevantGroupIds.map(async (groupId) => {
    try {
      const response = await client
        .api(`/groups/${groupId}/members`)
        .select("mail,userPrincipalName")
        .get();

      return response.value
        .map((member: { mail?: string; userPrincipalName?: string }) =>
          (member.mail || member.userPrincipalName)?.toLowerCase()
        )
        .filter(Boolean) as string[];
    } catch (error) {
      console.error(`Failed to fetch members for group ${groupId}:`, error);
      return [];
    }
  });

  const allMemberArrays = await Promise.all(memberPromises);

  // Deduplicate emails using Set
  const emailSet = new Set<string>();
  for (const members of allMemberArrays) {
    for (const email of members) {
      emailSet.add(email);
    }
  }

  const emails = Array.from(emailSet);

  // Cache the result
  groupMemberEmailsCache = { key: cacheKey, emails };

  return emails;
}

/**
 * Check if a support user can only edit specific subtypes (not full department)
 */
export function hasOnlySubtypeAccess(
  permissions: UserPermissions,
  problemType: string
): boolean {
  if (permissions.role !== "support") {
    return false;
  }

  // If they have full department access, return false
  if (permissions.editableDepartments.includes(problemType)) {
    return false;
  }

  // Check if they have subtype restrictions for this department
  return permissions.subtypeRestrictions.some(
    (r) => r.problemType === problemType
  );
}

// ============================================
// Approval Workflow Permission Functions
// ============================================

/**
 * Check if user can request approval on a ticket
 * - Only support staff can request approval
 * - Cannot request while already pending
 * - Must be able to edit the ticket
 */
export function canRequestApproval(
  permissions: UserPermissions,
  ticket: Ticket
): boolean {
  // Only support staff can request approval
  if (permissions.role !== "support") {
    return false;
  }

  // Cannot request if already pending approval
  if (ticket.approvalStatus === "Pending") {
    return false;
  }

  // Must be able to edit the ticket
  return canEditTicket(permissions, ticket);
}

/**
 * Check if user can approve/deny tickets
 * - Only admins can approve tickets
 */
export function canApproveTickets(permissions: UserPermissions): boolean {
  return permissions.role === "admin";
}

/**
 * Check if a ticket should be visible based on approval gate rules
 * - Request tickets with pending approval are hidden from support staff
 * - Admins see all tickets
 * - Users see their own tickets regardless of approval status
 * - Users whose job title matches visibility keywords can see pending Requests
 */
export function isVisibleWithApprovalGate(
  permissions: UserPermissions,
  ticket: Ticket
): boolean {
  // Admins always see all tickets
  if (permissions.role === "admin") {
    return true;
  }

  // Regular users see their own tickets regardless of approval status
  if (permissions.role === "user") {
    // If it's their own ticket, they can see it
    if (isOwnTicket(permissions, ticket)) {
      return true;
    }
    // For non-own tickets (group visibility), apply same rules as support
  }

  // Support staff (and users viewing non-own tickets):
  // Hide Request tickets that are pending approval
  if (ticket.category === "Request" && ticket.approvalStatus === "Pending") {
    // Exception: Users can see their own pending Request tickets
    if (permissions.role === "user" && isOwnTicket(permissions, ticket)) {
      return true;
    }
    // Exception: Users whose job title matches visibility keywords
    if (permissions.visibilityKeywordMatch) {
      return true;
    }
    return false;
  }

  // All other tickets are visible
  return true;
}

// ============================================
// Staff email resolution (internal-note gating)
// ============================================

// Cached staff email set (members of the elevated RBAC groups) for internal-note gating
let staffEmailsCache: string[] | null = null;

/**
 * Fetch the set of staff emails — members of every elevated group (admin + support +
 * purchaser + inventory) per the authoritative SharePoint RBAC config (NOT the
 * fallback constants). Used to gate internal (staff-only) notes so they never reach
 * the requester or non-staff manually-added participants. Cached per session.
 */
export async function getStaffEmails(client: Client): Promise<string[]> {
  if (staffEmailsCache) return staffEmailsCache;

  const config = await initRBACConfig(client);
  const groupIds = Array.from(config.elevatedGroupIds);

  const memberArrays = await Promise.all(
    groupIds.map(async (groupId) => {
      try {
        const response = await client
          .api(`/groups/${groupId}/members`)
          .select("mail,userPrincipalName")
          .get();
        return (response.value as Array<{ mail?: string; userPrincipalName?: string }>)
          .map((m) => (m.mail || m.userPrincipalName || "").toLowerCase())
          .filter(Boolean);
      } catch (error) {
        console.error(`Failed to fetch staff members for group ${groupId}:`, error);
        return [] as string[];
      }
    })
  );

  const set = new Set<string>();
  for (const arr of memberArrays) for (const e of arr) set.add(e);
  // Hardcoded admins (NEXT_PUBLIC_ADMIN_EMAILS fallback) are staff too
  for (const e of ADMIN_EMAILS) set.add(e.toLowerCase());

  staffEmailsCache = Array.from(set);
  return staffEmailsCache;
}
