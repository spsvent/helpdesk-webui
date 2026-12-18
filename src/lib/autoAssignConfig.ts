// Auto-assignment configuration - FALLBACK ONLY
// This file contains fallback rules used when SharePoint AutoAssign list is unavailable.
// For production, configure the AutoAssign SharePoint list to avoid exposing emails in code.
// See autoAssignConfigService.ts for the SharePoint-based configuration.

export interface AssignmentRule {
  // Match conditions (all must match if specified)
  department?: string;          // ProblemType
  subCategory?: string;         // ProblemTypeSub
  specificType?: string;        // ProblemTypeSub2
  category?: "Request" | "Problem";
  priority?: "Low" | "Normal" | "High" | "Urgent";

  // Assignment target (user email or group display name)
  assignTo: string;
  // Optional: SharePoint lookup ID (faster if known)
  assignToLookupId?: number;
  // Optional: Entra ID group ID for assignee preview (when email doesn't resolve to group)
  groupId?: string;
}

// Auto-assignment rules - first matching rule wins
// More specific rules should come before general ones
export const AUTO_ASSIGNMENT_RULES: AssignmentRule[] = [
  // Tech department assignments
  {
    department: "Tech",
    subCategory: "IT",
    assignTo: "itav@skyparksantasvillage.com",
  },
  {
    department: "Tech",
    subCategory: "POS",
    specificType: "Software - POS",
    assignTo: "posadmins@skyparksantasvillage.com",
  },
  {
    department: "Tech",
    subCategory: "POS",
    assignTo: "itav@skyparksantasvillage.com",
  },
  {
    department: "Tech",
    subCategory: "User Access",
    assignTo: "itav@skyparksantasvillage.com",
  },
  {
    department: "Tech",
    assignTo: "itav@skyparksantasvillage.com",
  },

  // Operations assignments
  {
    department: "Operations",
    subCategory: "Dangerous Condition",
    priority: "Urgent",
    assignTo: "operations@skyparksantasvillage.com",
    groupId: "ffa12cfc-9e2d-4c0b-87c8-c491daf0d334", // Help Desk - Operations Support (Help Desk-only group; replaced the emptied 12c1b657 on 2026-12-18)
  },
  {
    department: "Operations",
    assignTo: "operations@skyparksantasvillage.com",
    groupId: "ffa12cfc-9e2d-4c0b-87c8-c491daf0d334", // Help Desk - Operations Support (Help Desk-only group; replaced the emptied 12c1b657 on 2026-12-18)
  },

  // Facilities assignments (Grounds Keeping + Janitorial merged 2026-07)
  {
    department: "Facilities",
    assignTo: "facilities@skyparksantasvillage.com",
    groupId: "b9dbaa5a-5bda-4ca0-bcb6-bd2f3783739f",
  },

  // Marketing assignments
  {
    department: "Marketing",
    assignTo: "marketing@skyparksantasvillage.com",
  },

  // HR assignments
  {
    department: "HR",
    assignTo: "hr@skyparksantasvillage.com",
    groupId: "bcd1cb4f-d182-4f0e-8ace-fdee41e005f8",
  },

  // Customer Service assignments
  {
    department: "Customer Service",
    assignTo: "guestservices@skyparksantasvillage.com",
  },

  // Inventory assignments
  {
    department: "Inventory",
    assignTo: "inventory@skyparksantasvillage.com",
    groupId: "3c9e89ce-83dd-4c31-a884-01404b81898e",
  },

  // Finance assignments (routes/notifies the Finance M365 group mailbox)
  {
    department: "Finance",
    assignTo: "Finance@skyparksantasvillage.com",
    groupId: "ab67cf21-9160-4736-995f-d13944090c68", // Finance - SecGroup
  },

  // Food & Beverage / Campground / Retail (already routed via the SharePoint
  // AutoAssign list; mirrored here so the fallback knows them too)
  {
    department: "Food & Beverage",
    assignTo: "FandB@skyparksantasvillage.com",
    groupId: "35604eba-ec1a-4f35-9ad9-e5e838762362",
  },
  {
    department: "Campground",
    assignTo: "CampRVResort@skyparksantasvillage.com",
    groupId: "2cf46062-5288-4852-929f-0be941e4d758",
  },
  {
    department: "Retail",
    assignTo: "retail@skyparksantasvillage.com",
    groupId: "d02e0b0d-9f77-4c82-8354-2efe790607a7",
  },

  // Safety assignments (routes/notifies the Safety M365 group mailbox)
  {
    department: "Safety",
    assignTo: "Safety@skyparksantasvillage.com",
    groupId: "bfb9c840-8c79-4df9-8334-8e4da41f9ede", // Safety M365 group
  },
];

/**
 * Find the first matching assignment rule for a ticket
 */
export function findAssignmentRule(
  department: string,
  subCategory?: string,
  specificType?: string,
  category?: "Request" | "Problem",
  priority?: "Low" | "Normal" | "High" | "Urgent"
): AssignmentRule | null {
  for (const rule of AUTO_ASSIGNMENT_RULES) {
    // Check each condition if specified in the rule
    if (rule.department && rule.department !== department) continue;
    if (rule.subCategory && rule.subCategory !== subCategory) continue;
    if (rule.specificType && rule.specificType !== specificType) continue;
    if (rule.category && rule.category !== category) continue;
    if (rule.priority && rule.priority !== priority) continue;

    // All specified conditions match
    return rule;
  }

  return null;
}

/**
 * Get the suggested assignee for a ticket based on its properties
 * Returns the email of the suggested assignee, or null if no rule matches
 */
export function getSuggestedAssignee(
  department: string,
  subCategory?: string,
  specificType?: string,
  category?: "Request" | "Problem",
  priority?: "Low" | "Normal" | "High" | "Urgent"
): string | null {
  const rule = findAssignmentRule(department, subCategory, specificType, category, priority);
  return rule?.assignTo || null;
}

/**
 * Get the suggested assignee with group ID for preview lookups
 * Returns both email and optional groupId for Entra lookups
 */
export function getSuggestedAssigneeWithGroup(
  department: string,
  subCategory?: string,
  specificType?: string,
  category?: "Request" | "Problem",
  priority?: "Low" | "Normal" | "High" | "Urgent"
): { email: string; groupId?: string } | null {
  const rule = findAssignmentRule(department, subCategory, specificType, category, priority);
  if (!rule) return null;
  return { email: rule.assignTo, groupId: rule.groupId };
}
