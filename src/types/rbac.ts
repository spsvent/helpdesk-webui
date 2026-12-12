// RBAC Type Definitions

export type UserRole = "admin" | "support" | "user";

export interface SubtypeRestriction {
  problemType: string;
  problemTypeSub: string;
}

export interface UserPermissions {
  role: UserRole;
  email: string;
  displayName: string;

  // Group memberships from Entra ID
  groupMemberships: string[];

  // Departments the user can edit (based on group memberships)
  // Empty for admins (can edit all) and users (can only edit own)
  editableDepartments: string[];

  // Sub-type restrictions (for POSadmins, etc.)
  // If set, user can only edit tickets matching these specific sub-types
  subtypeRestrictions: SubtypeRestriction[];

  // Department queue addresses this user works (lowercased): wherever the
  // auto-assign rules send the tickets of the departments above. A ticket
  // assigned to one of these is theirs to edit even when it was filed under
  // another department. Empty for admins (can edit all) and regular users.
  queueEmails: string[];

  // Computed permission flags
  canDelete: boolean;
  canEditAllFields: boolean;
  canSeeAllTickets: boolean;
  canEditOtherDepartment: boolean; // Can edit tickets with ProblemType = "Other"

  // Purchase workflow roles
  isPurchaser: boolean;
  isInventory: boolean;

  // Job title visibility (for seeing pending Request tickets)
  jobTitle?: string;
  visibilityKeywordMatch: boolean;
}

// Context value for the RBAC provider
export interface RBACContextValue {
  permissions: UserPermissions | null;
  loading: boolean;
  error: string | null;
}

// Default permissions for unauthenticated users
export const DEFAULT_PERMISSIONS: UserPermissions = {
  role: "user",
  email: "",
  displayName: "",
  groupMemberships: [],
  editableDepartments: [],
  subtypeRestrictions: [],
  queueEmails: [],
  canDelete: false,
  canEditAllFields: false,
  canSeeAllTickets: false,
  canEditOtherDepartment: false,
  isPurchaser: false,
  isInventory: false,
  visibilityKeywordMatch: false,
};

// Helper to create admin permissions
export function createAdminPermissions(
  email: string,
  displayName: string,
  groupMemberships: string[]
): UserPermissions {
  return {
    role: "admin",
    email,
    displayName,
    groupMemberships,
    editableDepartments: [], // Admins can edit all, so this is empty
    subtypeRestrictions: [],
    queueEmails: [],
    canDelete: true,
    canEditAllFields: true,
    canSeeAllTickets: true,
    canEditOtherDepartment: true,
    isPurchaser: true, // Admins can do everything
    isInventory: true,
    visibilityKeywordMatch: false,
  };
}

// Helper to create support staff permissions
export function createSupportPermissions(
  email: string,
  displayName: string,
  groupMemberships: string[],
  editableDepartments: string[],
  subtypeRestrictions: SubtypeRestriction[],
  queueEmails: string[]
): UserPermissions {
  return {
    role: "support",
    email,
    displayName,
    groupMemberships,
    editableDepartments,
    subtypeRestrictions,
    queueEmails: queueEmails.map((address) => address.toLowerCase()), // matched against lowercased assignees
    canDelete: false, // Only admins can delete
    canEditAllFields: false, // Support can edit assigned tickets but not all fields
    canSeeAllTickets: true, // Support can see all tickets
    canEditOtherDepartment: editableDepartments.length > 0, // If they have any department, they can edit "Other"
    isPurchaser: false, // Set by getUserPermissions based on group membership
    isInventory: false,
    visibilityKeywordMatch: false,
  };
}

// Helper to create regular user permissions
export function createUserPermissions(
  email: string,
  displayName: string,
  groupMemberships: string[]
): UserPermissions {
  return {
    role: "user",
    email,
    displayName,
    groupMemberships,
    editableDepartments: [],
    subtypeRestrictions: [],
    queueEmails: [],
    canDelete: false,
    canEditAllFields: false,
    canSeeAllTickets: false, // Users see own, assigned and group members' tickets
    canEditOtherDepartment: false,
    isPurchaser: false, // Set by getUserPermissions based on group membership
    isInventory: false,
    visibilityKeywordMatch: false,
  };
}
