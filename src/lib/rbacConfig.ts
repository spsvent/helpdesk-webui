// RBAC Configuration - Role-Based Access Control settings - FALLBACK ONLY
// This file contains fallback configuration used when SharePoint RBACGroups list is unavailable.
// For production, configure the RBACGroups SharePoint list to avoid exposing emails in code.
// See rbacConfigService.ts for the SharePoint-based configuration.

// Admin emails from environment variable (comma-separated)
// Fallback to empty array if not configured - rely on group membership instead
const adminEmailsEnv = process.env.NEXT_PUBLIC_ADMIN_EMAILS || "";
export const ADMIN_EMAILS = adminEmailsEnv
  .split(",")
  .map((email) => email.trim())
  .filter((email) => email.length > 0);

// Admin group - members have full access
export const ADMIN_GROUP_ID = "db86fdc8-dbf7-4ec9-af9f-461bb63735ed"; // GeneralManagers

// Department to Entra Group mapping
// Support staff in these groups can edit tickets with matching ProblemType
export const DEPARTMENT_GROUP_MAP: Record<string, string> = {
  Tech: "7e1b9f86-5fc0-4f83-a6d2-e52167d0e4cf", // IT/AV
  Operations: "ffa12cfc-9e2d-4c0b-87c8-c491daf0d334", // Help Desk - Operations Support (Help Desk-only group; replaced the emptied 12c1b657 on 2026-12-18)
  Marketing: "7114b9f5-734e-4c0d-a46d-0c96679d51c0",
  Facilities: "b9dbaa5a-5bda-4ca0-bcb6-bd2f3783739f", // Grounds Keeping + Janitorial merged into Facilities (renamed group)
  HR: "bcd1cb4f-d182-4f0e-8ace-fdee41e005f8", // HR Manager
  "Customer Service": "aa6020eb-e4b4-46ce-a720-945cf2bf5d8d", // Admissions
  Finance: "ab67cf21-9160-4736-995f-d13944090c68", // Finance - SecGroup
  "Food & Beverage": "35604eba-ec1a-4f35-9ad9-e5e838762362", // F&B - SecGroup
  Campground: "2cf46062-5288-4852-929f-0be941e4d758", // Campground - SecGroup
  Retail: "d02e0b0d-9f77-4c82-8354-2efe790607a7", // Retail - SecGroup
  Safety: "bfb9c840-8c79-4df9-8334-8e4da41f9ede", // Safety M365 group
  // "Other" - handled specially: any support staff can edit
};

// Reverse lookup: Group ID to ProblemType
export const GROUP_TO_DEPARTMENT_MAP: Record<string, string> = Object.fromEntries(
  Object.entries(DEPARTMENT_GROUP_MAP).map(([dept, groupId]) => [groupId, dept])
);

// Sub-type restricted groups (more granular permissions)
// These groups can only edit tickets matching both problemType AND problemTypeSub
export interface SubtypeGroupConfig {
  problemType: string;
  problemTypeSub: string;
  groupId: string;
}

export const SUBTYPE_GROUP_MAP: Record<string, SubtypeGroupConfig> = {
  POSadmins: {
    problemType: "Tech",
    problemTypeSub: "POS",
    groupId: "b581fbb5-5a56-459e-8342-4386d43b048d",
  },
};

// Get all support group IDs (for "Other" ProblemType editing check)
export const ALL_SUPPORT_GROUP_IDS: string[] = [
  ...Object.values(DEPARTMENT_GROUP_MAP),
  ...Object.values(SUBTYPE_GROUP_MAP).map((s) => s.groupId),
];

// Get all group IDs that grant elevated permissions (admin + support)
export const ALL_ELEVATED_GROUP_IDS: string[] = [
  ADMIN_GROUP_ID,
  ...ALL_SUPPORT_GROUP_IDS,
];

// Check if an email is a hardcoded admin
export function isHardcodedAdmin(email: string): boolean {
  return ADMIN_EMAILS.some(
    (adminEmail) => adminEmail.toLowerCase() === email.toLowerCase()
  );
}

// Get the department(s) a user can edit based on their group memberships
export function getDepartmentsForGroups(groupIds: string[]): string[] {
  const departments: string[] = [];

  for (const groupId of groupIds) {
    const dept = GROUP_TO_DEPARTMENT_MAP[groupId];
    if (dept && !departments.includes(dept)) {
      departments.push(dept);
    }
  }

  return departments;
}

// Get subtype restrictions for a user based on their group memberships
export function getSubtypeRestrictionsForGroups(
  groupIds: string[]
): SubtypeGroupConfig[] {
  const restrictions: SubtypeGroupConfig[] = [];

  for (const config of Object.values(SUBTYPE_GROUP_MAP)) {
    if (groupIds.includes(config.groupId)) {
      restrictions.push(config);
    }
  }

  return restrictions;
}

// Check if user has any support group membership
export function isInAnySupportGroup(groupIds: string[]): boolean {
  return groupIds.some((id) => ALL_SUPPORT_GROUP_IDS.includes(id));
}

// Check if user is in admin group
export function isInAdminGroup(groupIds: string[]): boolean {
  return groupIds.includes(ADMIN_GROUP_ID);
}
