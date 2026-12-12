// SharePoint list item types for the Helpdesk system

import { getPersonDisplayName, getPersonEmail } from "@/shared/spTypes";
import type { SharePointListItem } from "@/shared/spTypes";
// SharePoint list envelopes + Person/Lookup helpers live in the shared layer now
// (reused by every form module). Re-exported so existing ticket imports are unchanged.
export type { SharePointListItem, SharePointListResponse } from "@/shared/spTypes";

// Approval workflow status
export type ApprovalStatus = "None" | "Pending" | "Approved" | "Denied" | "Changes Requested";

// Purchase request workflow status
export type PurchaseStatus = "Pending Approval" | "Approved" | "Approved with Changes" | "Ordered" | "Purchased" | "Received" | "Denied";

export interface PurchaseLineItem {
  // Entered by requester
  url?: string;
  name?: string;
  qty: number;
  cost: number;             // estimated $/item

  // Entered by GM on "Approve & Order", or by Purchaser later
  vendor?: string;
  orderNum?: string;
  actualCost?: number;      // actual $/item if it differs
  expectedDelivery?: string; // ISO date string

  // Entered by Inventory on receipt
  receivedDate?: string;    // ISO date string
  receivedQty?: number;
}

export interface Ticket {
  id: string;
  ticketNumber?: number;  // Auto-generated ticket number
  title: string;
  description: string;
  category: "Request" | "Problem";
  priority: "Low" | "Normal" | "High" | "Urgent";
  status: "New" | "In Progress" | "On Hold" | "Resolved" | "Closed";
  location?: string;
  problemType: string;
  problemTypeSub?: string;
  problemTypeSub2?: string;
  assignedTo?: User;
  requester: User;
  originalRequester?: string;  // For migrated tickets - original requester email
  originalAssignedTo?: string; // For migrated tickets - original assignee email
  dueDate?: string;
  created: string;
  modified: string;
  createdBy: User;
  // Approval workflow fields
  approvalStatus: ApprovalStatus;
  approvalRequestedBy?: User;
  approvalRequestedDate?: string;
  approvedBy?: User;
  approvalDate?: string;
  approvalNotes?: string;
  // Participants (manually-added notification audience)
  participantEmails?: string[];
  // NOTE: Purchase requests were extracted into their own form module
  // (src/modules/purchase/, PurchaseRequests SharePoint list). The Tickets list
  // still has its legacy purchase columns (kept as the migration rollback backup),
  // but the app no longer reads or writes them — hence no purchase fields here.
}

export interface Comment {
  id: string;
  ticketId: number;
  title: string;
  commentBody: string;
  isInternal: boolean;
  commentType: "Comment" | "Status Change" | "Assignment" | "Resolution" | "Note" | "Approval";
  created: string;
  createdBy: User;
  originalAuthor?: string;  // For migrated comments - original author name/email
  originalCreated?: string; // For migrated comments - original timestamp
}

export interface User {
  id?: string;
  displayName: string;
  email: string;
  photoUrl?: string;
}

// File attachment on a ticket
export interface Attachment {
  name: string;
  contentType: string;
  size: number;
  contentUrl: string;  // URL to download the file
}

// SharePointListItem / SharePointListResponse and the getPersonDisplayName /
// getPersonEmail helpers now live in @/shared/spTypes (imported + re-exported at
// the top of this file). Kept out of ticket.ts so any form module can reuse them.

// The address a ticket is assigned to, lowercased ("" when unassigned). The app
// writes every (re)assignment to the OriginalAssignedTo text column; the Person
// column is only a fallback for items that predate that.
export function getAssigneeEmail(
  ticket: Pick<Ticket, "originalAssignedTo" | "assignedTo">
): string {
  return (ticket.originalAssignedTo?.trim() || ticket.assignedTo?.email || "").trim().toLowerCase();
}

// What to call a ticket's assignee on screen ("" when unassigned). Most
// assignees are a bare queue address, so the name is read off the address:
// "facilities@…" → "Facilities", "john.smith@…" → "John Smith". The Person
// column's display name is used only when there is no text column to read, and
// a legacy "Name <address>" value keeps the name it carries.
export function getAssigneeName(
  ticket: Pick<Ticket, "originalAssignedTo" | "assignedTo">
): string {
  const text = (ticket.originalAssignedTo || "").trim();
  if (!text) {
    return (
      ticket.assignedTo?.displayName?.trim() ||
      nameFromAddress(ticket.assignedTo?.email || "")
    );
  }
  const carriedName = text.includes("<") ? text.split("<")[0].trim() : "";
  return carriedName || nameFromAddress(text.replace(/^[^<]*</, ""));
}

function nameFromAddress(address: string): string {
  return address
    .replace(/>.*$/, "")
    .trim()
    .split("@")[0]
    .replace(/[._]/g, " ")
    .replace(/(^|[ '-])([^ '-])/g, (_match, lead: string, first: string) => lead + first.toUpperCase());
}

// Transform SharePoint response to Ticket
export function mapToTicket(item: SharePointListItem): Ticket {
  const fields = item.fields as Record<string, unknown>;
  return {
    id: item.id,
    ticketNumber: fields.TicketNumber as number | undefined,
    title: (fields.Title as string) || "",
    description: (fields.Description as string) || "",
    category: (fields.Category as Ticket["category"]) || "Request",
    priority: (fields.Priority as Ticket["priority"]) || "Normal",
    status: (fields.Status as Ticket["status"]) || "New",
    location: fields.Location as string | undefined,
    problemType: (fields.ProblemType as string) || "Other",
    problemTypeSub: fields.ProblemTypeSub as string | undefined,
    problemTypeSub2: fields.ProblemTypeSub2 as string | undefined,
    assignedTo: fields.AssignedTo ? {
      displayName: getPersonDisplayName(fields.AssignedTo),
      email: getPersonEmail(fields.AssignedTo),
    } : undefined,
    requester: {
      displayName: getPersonDisplayName(fields.Requester) || item.createdBy.user.displayName,
      email: item.createdBy.user.email || "",
    },
    originalRequester: fields.OriginalRequester as string | undefined,
    originalAssignedTo: fields.OriginalAssignedTo as string | undefined,
    dueDate: fields.DueDate as string | undefined,
    created: item.createdDateTime,
    modified: item.lastModifiedDateTime,
    createdBy: {
      id: item.createdBy.user.id,
      displayName: item.createdBy.user.displayName,
      email: item.createdBy.user.email || "",
    },
    // Approval workflow fields
    approvalStatus: (fields.ApprovalStatus as ApprovalStatus) || "None",
    approvalRequestedBy: fields.ApprovalRequestedBy ? {
      displayName: getPersonDisplayName(fields.ApprovalRequestedBy),
      email: getPersonEmail(fields.ApprovalRequestedBy),
    } : (fields.ApprovalRequestedByName || fields.ApprovalRequestedByEmail) ? {
      displayName: (fields.ApprovalRequestedByName as string) || "",
      email: (fields.ApprovalRequestedByEmail as string) || "",
    } : undefined,
    approvalRequestedDate: fields.ApprovalRequestedDate as string | undefined,
    approvedBy: fields.ApprovedBy ? {
      displayName: getPersonDisplayName(fields.ApprovedBy),
      email: getPersonEmail(fields.ApprovedBy),
    } : (fields.ApprovedByName || fields.ApprovedByEmail) ? {
      displayName: (fields.ApprovedByName as string) || "",
      email: (fields.ApprovedByEmail as string) || "",
    } : undefined,
    approvalDate: fields.ApprovalDate as string | undefined,
    approvalNotes: fields.ApprovalNotes as string | undefined,
    participantEmails: (fields.ParticipantEmails as string | undefined)
      ? (fields.ParticipantEmails as string).split(/[;,]/).map((e) => e.trim()).filter(Boolean)
      : [],
  };
}

// Transform SharePoint response to Comment
export function mapToComment(item: SharePointListItem): Comment {
  const fields = item.fields as Record<string, unknown>;

  // Handle both old schema (Body) and new schema (CommentBody)
  const commentBody = (fields.CommentBody as string) || (fields.Body as string) || "";

  // Handle old CommentType values (Reply, Private note)
  const rawCommentType = fields.CommentType as string;
  const isPrivateNote = rawCommentType === "Private note";
  const commentType = rawCommentType === "Reply" ? "Comment" :
                      rawCommentType === "Private note" ? "Note" :
                      (rawCommentType as Comment["commentType"]) || "Comment";

  return {
    id: item.id,
    ticketId: (fields.TicketID as number) || 0,
    title: (fields.Title as string) || "",
    commentBody: commentBody,
    isInternal: (fields.IsInternal as boolean) || isPrivateNote,
    commentType: commentType,
    created: item.createdDateTime,
    createdBy: {
      id: item.createdBy.user.id,
      displayName: item.createdBy.user.displayName,
      email: item.createdBy.user.email || "",
    },
    originalAuthor: fields.OriginalAuthor as string | undefined,
    originalCreated: fields.OriginalCreated as string | undefined,
  };
}
