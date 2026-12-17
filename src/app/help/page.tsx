"use client";

import Link from "next/link";
import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { debugCapture, formatDebugForTicket } from "@/lib/debugCapture";
import { useRBAC } from "@/contexts/RBACContext";

interface HelpSection {
  id: string;
  title: string;
  content: React.ReactNode;
}

const helpSections: HelpSection[] = [
  {
    id: "getting-started",
    title: "Getting Started",
    content: (
      <div className="space-y-4">
        <p>
          Welcome to the SkyPark Help Desk! This application allows you to submit,
          view, and manage support tickets for the organization.
        </p>

        <h4 className="font-semibold text-text-primary mt-6">Signing In</h4>
        <ol className="list-decimal list-inside space-y-2 ml-4">
          <li>
            Click the <strong>&quot;Sign in with Microsoft&quot;</strong> button on the
            login page
          </li>
          <li>Enter your SkyPark organizational credentials</li>
          <li>
            After successful authentication, you&apos;ll be redirected to the main
            dashboard
          </li>
        </ol>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-blue-800">
            <strong>Note:</strong> You must have a valid SkyPark Microsoft
            account with appropriate permissions to access the help desk.
          </p>
        </div>

        <h4 className="font-semibold text-text-primary mt-6">Using the Help Desk inside Microsoft Teams</h4>
        <p>
          When you open the Help Desk from its Microsoft Teams tab, it now signs you in{" "}
          <strong>automatically</strong> using your Teams identity — there&apos;s no separate
          sign-in step and no pop-up window. You should land directly on the dashboard, already
          signed in, and be able to add comments, approvals, and edits without interruption.
        </p>
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-blue-800">
            <strong>Tip:</strong> The first time you open the Help Desk in Teams you may see a
            one-time Microsoft consent prompt. After you approve it, sign-in stays seamless. If
            you ever see a &quot;session has expired&quot; banner, just click{" "}
            <strong>Sign in</strong> on it to refresh — your in-progress work is preserved.
          </p>
        </div>

        <h4 className="font-semibold text-text-primary mt-6">
          Interface Overview
        </h4>
        <p>The main interface is divided into key areas:</p>
        <ul className="list-disc list-inside space-y-2 ml-4">
          <li>
            <strong>Header:</strong> The <strong>New</strong> button (a menu when you can create more
            than one kind of item — see below), any <strong>work-queue pills</strong> for your role,
            the refresh and Help buttons, your name, and sign-out
          </li>
          <li>
            <strong>Ticket List (Left Sidebar):</strong> Displays all tickets in
            a scrollable list, with the search box and filter pills at the top
          </li>
          <li>
            <strong>Ticket Detail (Main Area):</strong> Shows the selected
            ticket&apos;s conversation and, on the right, its Details panel
          </li>
        </ul>

        <h4 className="font-semibold text-text-primary mt-6">The Home Screen</h4>
        <p>
          When no ticket is selected, the main area shows a <strong>welcome panel</strong> with a
          greeting and a set of <strong>start-here tiles</strong> — quick shortcuts to
          <em> Report a problem</em>, <em>Make a request</em>, and (where available) start a creative
          brief or a purchase request. Pick a ticket from the list to open it, or click a tile to
          start something new.
        </p>

        <h4 className="font-semibold text-text-primary mt-6">Creating Something New</h4>
        <p>
          The <strong>New</strong> button (top-left of the header) is your entry point for creating
          items. If you can create more than one kind — a ticket, a creative brief (CDW), or a
          purchase request — it opens a menu; each option shows a short description of what it&apos;s
          for. Otherwise it&apos;s a single button that opens the new-ticket form.
        </p>

        <h4 className="font-semibold text-text-primary mt-6">Work-Queue Pills</h4>
        <p>
          Depending on your role, the header shows one or more <strong>work-queue pills</strong> with a
          live count badge (grey when the queue is empty):
        </p>
        <ul className="list-disc list-inside space-y-2 ml-4">
          <li><strong>Approvals</strong> (approvers) — filters the list to tickets awaiting an approval decision. Click again to return to your normal view.</li>
          <li><strong>Needs ordering</strong> (purchasers) — opens the Orders queue of approved items to buy.</li>
          <li><strong>Needs receiving</strong> (inventory) — opens the Receiving queue of ordered items to check in.</li>
        </ul>
      </div>
    ),
  },
  {
    id: "dark-mode",
    title: "Dark Mode",
    content: (
      <div className="space-y-4">
        <p>
          The Help Desk supports dark mode to reduce eye strain in low-light environments.
        </p>

        <h4 className="font-semibold text-text-primary mt-6">
          Order Queue and Receiving Queue (Purchasers and Inventory)
        </h4>
        <p>
          Purchasers and the Inventory team have dedicated queue pages that flatten line items
          across every approved purchase request, so you can batch-process items by vendor without
          opening tickets one at a time.
        </p>
        <ul className="list-disc list-inside space-y-2 ml-4 mt-3">
          <li>
            <strong>Purchasers</strong> — when there are items waiting to be ordered, an{" "}
            <strong>indigo &quot;To Order&quot;</strong> badge appears in the header. Click it to
            open <code>/orders</code>: a list of every approved-but-unordered item, grouped by
            vendor (auto-detected from the URL when not explicitly set). Multi-select rows from one
            or more tickets and click <strong>Mark Ordered</strong> to apply a single vendor +
            order number to all selected items in one shot, with per-item actual cost and expected
            delivery.
          </li>
          <li>
            <strong>Inventory</strong> — a green <strong>&quot;To Receive&quot;</strong> badge
            appears when items have been ordered but not yet received. Click it to open{" "}
            <code>/receiving</code>: similar layout, with bulk-mark-received supporting partial
            receipts (per-item received quantity and date).
          </li>
          <li>
            Both pages have <strong>Awaiting</strong> and <strong>Recently</strong> tabs — the
            &quot;Recently&quot; tab shows items processed in the last 30 days for quick reference.
          </li>
        </ul>

        <h4 className="font-semibold text-text-primary mt-6">
          Refreshing the Ticket List
        </h4>
        <p>
          The app auto-refreshes when you return to a backgrounded tab, but if you want to force an
          immediate update, click the circular arrow <strong>refresh button</strong> in the header
          (left of the Approvals badge). It re-fetches the ticket list and the currently open ticket
          from SharePoint, bypassing any in-memory cache. The icon spins while the refresh is in
          progress.
        </p>
        <p className="mt-2">
          All active tickets are loaded, even when the ticket history is large.
          Active tickets remain available regardless of age; use Load archived tickets for resolved
          or closed tickets created more than 90 days ago. Your permissions and selected
          filters still determine which tickets appear.
        </p>

        <h4 className="font-semibold text-text-primary mt-6">
          Switching Color Modes
        </h4>
        <p>
          Click the color mode toggle button in the header (next to the Help link) to cycle through modes:
        </p>
        <ul className="list-disc list-inside space-y-2 ml-4 mt-3">
          <li>
            <strong>System (monitor icon):</strong> Automatically follows your device&apos;s light/dark preference
          </li>
          <li>
            <strong>Light (sun icon):</strong> Always use light mode
          </li>
          <li>
            <strong>Dark (moon icon):</strong> Always use dark mode
          </li>
        </ul>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-blue-800">
            <strong>Tip:</strong> Your color mode preference is saved automatically and will persist across sessions.
          </p>
        </div>

        <h4 className="font-semibold text-text-primary mt-6">
          Seasonal Themes
        </h4>
        <p>
          The Help Desk features two color themes that change automatically based on the season:
        </p>
        <ul className="list-disc list-inside space-y-2 ml-4 mt-3">
          <li>
            <strong>Forest Adventure:</strong> Default green theme (most of the year)
          </li>
          <li>
            <strong>Santa&apos;s Village:</strong> Festive red theme (November 1 - January 7)
          </li>
        </ul>
        <p className="mt-2">
          Both themes support light and dark modes.
        </p>
      </div>
    ),
  },
  {
    id: "mobile-ipad",
    title: "Mobile & iPad",
    content: (
      <div className="space-y-4">
        <p>
          The Help Desk is optimized for mobile devices and iPads, and can be installed as an app on your device.
        </p>

        <h4 className="font-semibold text-text-primary mt-6">
          Installing on iPad/iPhone
        </h4>
        <ol className="list-decimal list-inside space-y-2 ml-4">
          <li>Open the Help Desk in Safari</li>
          <li>Tap the <strong>Share</strong> button (square with arrow)</li>
          <li>Scroll down and tap <strong>&quot;Add to Home Screen&quot;</strong></li>
          <li>Tap <strong>&quot;Add&quot;</strong> in the top right</li>
        </ol>
        <p className="mt-2">
          The Help Desk will now appear as an app icon on your home screen and launch in full-screen mode.
        </p>

        <h4 className="font-semibold text-text-primary mt-6">
          Phone Layout
        </h4>
        <p>
          On phones (screens narrower than 768px), the layout adapts to single-panel views:
        </p>
        <ul className="list-disc list-inside space-y-2 ml-4 mt-3">
          <li>
            <strong>Ticket list view:</strong> Shows the list of tickets. Tap a ticket to view it.
          </li>
          <li>
            <strong>Ticket detail view:</strong> Use the &quot;← Back to Tickets&quot; button in the header to return to the list.
          </li>
          <li>
            <strong>Comments/Details toggle:</strong> When viewing a ticket, use the tabs at the top to switch between the Comments thread and the Details panel.
          </li>
        </ul>

        <h4 className="font-semibold text-text-primary mt-6">
          Tablet/iPad Layout
        </h4>
        <p>
          On tablets (768px and wider), you get the full split-panel experience:
        </p>
        <ul className="list-disc list-inside space-y-2 ml-4 mt-3">
          <li>
            <strong>Ticket list sidebar:</strong> Always visible on the left
          </li>
          <li>
            <strong>Comments &amp; Details:</strong> Both panels visible side-by-side
          </li>
          <li>
            <strong>Resizable sidebar:</strong> Drag the divider to adjust ticket list width
          </li>
        </ul>

        <h4 className="font-semibold text-text-primary mt-6">
          Mobile-Friendly Features
        </h4>
        <ul className="list-disc list-inside space-y-2 ml-4 mt-3">
          <li>
            <strong>Touch-optimized:</strong> Larger tap targets for easier interaction
          </li>
          <li>
            <strong>Compact headers:</strong> Information adapts to fit smaller screens
          </li>
          <li>
            <strong>Dark mode support:</strong> Works great in both light and dark modes
          </li>
        </ul>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-blue-800">
            <strong>Tip:</strong> For the best experience on iPad, use landscape orientation when viewing ticket details.
          </p>
        </div>
      </div>
    ),
  },
  {
    id: "submitting-tickets",
    title: "Submitting a New Ticket",
    content: (
      <div className="space-y-4">
        <p>
          You can submit a new support ticket directly from the Help Desk application.
        </p>

        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-yellow-900">
            <strong>Always file tickets through this app.</strong> Adding a row directly to
            the SharePoint Tickets list &mdash; including from the Microsoft Lists mobile
            app &mdash; does <strong>not</strong> create a real ticket. It skips
            auto&#8209;assignment, the approval step, and every notification, so nobody is
            told the ticket exists and it can sit untouched for days. If you have the
            Tickets list saved or bookmarked in Lists, use{" "}
            <strong>New Ticket</strong> here instead.
          </p>
        </div>

        <h4 className="font-semibold text-text-primary mt-6">
          Problem vs. Request — Which One?
        </h4>
        <p>
          Every ticket is either a <strong>Problem</strong> or a <strong>Request</strong>. Picking
          the right one routes your ticket correctly and sets the right expectations:
        </p>
        <div className="grid gap-3 sm:grid-cols-2 mt-3">
          <div className="rounded-lg border border-border bg-bg-card p-4">
            <p className="font-semibold text-text-primary">Problem</p>
            <p className="text-sm text-text-secondary mt-1">
              Something is <strong>broken or not working</strong> and needs to be fixed — a printer
              is offline, the Wi-Fi is down, an app throws an error. A Problem is about restoring
              something that should already be working.
            </p>
          </div>
          <div className="rounded-lg border border-border bg-bg-card p-4">
            <p className="font-semibold text-text-primary">Request</p>
            <p className="text-sm text-text-secondary mt-1">
              You <strong>need something new</strong> — access to a system, a new account, a piece
              of equipment, or a purchase. Requests often go through an approval step before work
              begins.
            </p>
          </div>
        </div>
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-3">
          <p className="text-sm text-blue-800">
            <strong>Not sure?</strong> Just start typing — the form suggests a category from your
            wording (see <em>Smart Category Suggestions</em> below), and staff can re-categorize a
            ticket later if needed.
          </p>
        </div>

        <h4 className="font-semibold text-text-primary mt-6">
          How to Submit a Ticket
        </h4>
        <ol className="list-decimal list-inside space-y-2 ml-4">
          <li>
            Click the <strong>New</strong> button in the header (choose <strong>New ticket</strong> if a
            menu appears), or use a start-here tile on the home screen
          </li>
          <li>Fill out the ticket form with the following information:</li>
        </ol>

        <div className="ml-8 mt-3 space-y-3">
          <p><strong>Title</strong> (required): A brief summary of your issue</p>
          <p><strong>Description</strong> (required): Detailed explanation of the problem or request</p>
          <p><strong>Category</strong>: Select &quot;Request&quot; for new features/access, or &quot;Problem&quot; for something broken</p>
          <p><strong>Department</strong> (required): Which team should handle this (Tech, Operations, HR, etc.). The form starts with no department selected — you must pick one before submitting.</p>
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
            <p className="text-sm text-amber-800">
              <strong>&quot;Other&quot; is a last resort.</strong> Check the department list carefully first —
              the team that will do the work is almost always there (for example, design and creative
              requests belong to <strong>Marketing</strong>). Tickets filed under &quot;Other&quot; are routed
              to the General Managers for manual re-routing, which delays your request.
            </p>
          </div>
          <p><strong>Priority</strong>: How urgent is this issue (see Priority Levels below)</p>
          <p><strong>Location</strong> (required): Where the issue is occurring</p>
        </div>

        <h4 className="font-semibold text-text-primary mt-6">
          Smart Category Suggestions
        </h4>
        <p>
          As you type your title and description, the system will analyze your text and
          may suggest a category based on keywords:
        </p>
        <ul className="list-disc list-inside space-y-2 ml-4 mt-3">
          <li>
            <strong>Problem keywords:</strong> &quot;broken&quot;, &quot;not working&quot;, &quot;error&quot;, &quot;crashed&quot;, &quot;down&quot;, etc.
          </li>
          <li>
            <strong>Request keywords:</strong> &quot;need&quot;, &quot;new&quot;, &quot;install&quot;, &quot;access&quot;, &quot;permission&quot;, etc.
          </li>
        </ul>
        <p className="mt-2">
          If the system detects a mismatch, an amber suggestion box will appear. You can
          click &quot;Switch to [Category]&quot; to accept the suggestion, or &quot;Keep [Category]&quot; to dismiss it.
        </p>

        <h4 className="font-semibold text-text-primary mt-6">
          Assignee Preview
        </h4>
        <p>
          After selecting a department, you&apos;ll see a preview of who will be assigned to your ticket.
          This shows:
        </p>
        <ul className="list-disc list-inside space-y-2 ml-4 mt-3">
          <li>The job title(s) of the person or team who will handle your ticket</li>
          <li>If assigned to a group, all team members and their job titles are listed</li>
        </ul>
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-3">
          <p className="text-sm text-blue-800">
            <strong>Note:</strong> The assignee preview updates automatically as you change
            department selections, so you always know who will receive your ticket.
          </p>
        </div>

        <ol className="list-decimal list-inside space-y-2 ml-4" start={3}>
          <li>
            Click <strong>&quot;Submit Ticket&quot;</strong> to create your ticket
          </li>
          <li>You&apos;ll be redirected to the main page where you can view your new ticket</li>
        </ol>

        <h4 className="font-semibold text-text-primary mt-6">
          Priority Levels
        </h4>
        <div className="space-y-3 mt-3">
          <div className="flex items-start gap-3 p-3 border border-gray-200 rounded-lg">
            <span className="text-gray-500 font-medium shrink-0">Low</span>
            <span className="text-sm">Nice to have, no rush. Will be addressed as time permits.</span>
          </div>
          <div className="flex items-start gap-3 p-3 border border-gray-200 rounded-lg">
            <span className="text-blue-600 font-medium shrink-0">Normal</span>
            <span className="text-sm">Standard priority. Addressed within normal workflow.</span>
          </div>
          <div className="flex items-start gap-3 p-3 border border-gray-200 rounded-lg">
            <span className="text-orange-600 font-semibold shrink-0">High</span>
            <span className="text-sm">Important issue requiring prompt attention.</span>
          </div>
          <div className="flex items-start gap-3 p-3 border border-red-200 bg-red-50 rounded-lg">
            <span className="text-red-600 font-bold shrink-0">Urgent</span>
            <div className="text-sm">
              <p className="font-medium text-red-800">Drop everything - full company resources.</p>
              <p className="mt-1 text-red-700">Only use for critical business impact:</p>
              <ul className="list-disc list-inside ml-2 mt-1">
                <li>Complete system outages</li>
                <li>Safety concerns</li>
                <li>Revenue-impacting issues</li>
                <li>Time-sensitive events</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-yellow-800">
            <strong>Important:</strong> Please use Urgent priority sparingly.
            Overuse of Urgent priority reduces its effectiveness and can delay
            truly critical issues.
          </p>
        </div>
      </div>
    ),
  },
  {
    id: "viewing-tickets",
    title: "Viewing Tickets",
    content: (
      <div className="space-y-4">
        <p>
          The ticket list on the left sidebar shows all support tickets. Each
          ticket card displays key information at a glance.
        </p>

        <h4 className="font-semibold text-text-primary mt-6">
          Ticket List Information
        </h4>
        <ul className="list-disc list-inside space-y-2 ml-4">
          <li>
            <strong>Title:</strong> The ticket subject/title
          </li>
          <li>
            <strong>Status Badge:</strong> Current status (New, In Progress,
            On Hold, Resolved, Closed)
          </li>
          <li>
            <strong>Problem Type:</strong> Category of the issue
          </li>
          <li>
            <strong>Requester:</strong> Who submitted the ticket
          </li>
          <li>
            <strong>Time:</strong> When the ticket was created
          </li>
          <li>
            <strong>Priority Flag:</strong> Red &quot;URGENT&quot; or orange &quot;HIGH&quot; label
            for elevated priority tickets
          </li>
        </ul>

        <h4 className="font-semibold text-text-primary mt-6">
          Selecting a Ticket
        </h4>
        <ol className="list-decimal list-inside space-y-2 ml-4">
          <li>Scroll through the ticket list to find the ticket you need</li>
          <li>Click on any ticket to view its full details</li>
          <li>
            The selected ticket will be highlighted with a blue left border
          </li>
          <li>The main area will update to show the ticket&apos;s conversation</li>
        </ol>

        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-yellow-800">
            <strong>Tip:</strong> Look for the red &quot;URGENT&quot; or orange &quot;HIGH&quot;
            labels to quickly identify elevated priority tickets.
          </p>
        </div>
      </div>
    ),
  },
  {
    id: "filtering-searching",
    title: "Filtering & Searching Tickets",
    content: (
      <div className="space-y-4">
        <p>
          The ticket list includes powerful filtering and search capabilities to help
          you quickly find the tickets you need.
        </p>

        <h4 className="font-semibold text-text-primary mt-6">Search Bar</h4>
        <p>
          Type in the search bar to instantly filter tickets. Search matches against:
        </p>
        <ul className="list-disc list-inside space-y-1 ml-4">
          <li>Ticket title</li>
          <li>Ticket ID (e.g. type <em>#123</em> or just <em>123</em>)</li>
          <li>Requester name</li>
          <li>Assignee name</li>
          <li>Location</li>
          <li>Ticket description</li>
        </ul>
        <p className="mt-2 text-sm text-text-secondary">
          Search results update as you type (with a small delay to avoid flickering).
        </p>

        <h4 className="font-semibold text-text-primary mt-6">Filter Pills</h4>
        <p>
          Under the search box is a row of <strong>filter pills</strong>. Click one to open a small
          menu of options; click anywhere outside it to close. Each pill&apos;s
          <strong> label is bold</strong>, and its current selection reads in lighter grey next to it.
        </p>
        <ul className="list-disc list-inside space-y-2 ml-4 mt-3">
          <li><strong>Sort:</strong> always shows the current order — Smart, Priority, Newest, or Oldest.</li>
          <li><strong>Status</strong> and <strong>Priority:</strong> pick one or more from the menu. A small round badge shows how many are selected, and a <em>Clear</em> row inside the menu resets that pill.</li>
          <li><strong>Category:</strong> All, Request, or Problem.</li>
          <li><strong>Department:</strong> narrow the list to a single department.</li>
        </ul>
        <p className="mt-2 text-sm text-text-secondary">
          An active pill is tinted and outlined in the brand colour, so you can see at a glance which
          filters are narrowing your view.
        </p>

        <h4 className="font-semibold text-text-primary mt-6">The &quot;More&quot; Pill</h4>
        <p>
          The <strong>More</strong> pill gathers the extra filters that don&apos;t need their own pill.
          Its badge counts how many of these are active:
        </p>
        <ul className="list-disc list-inside space-y-2 ml-4 mt-3">
          <li><strong>Quick filters</strong> — one-tap, combinable chips: <em>My Dept</em> (support — tickets filed under your department, plus tickets assigned to your department&apos;s queue from another department), <em>Assigned to me</em> (support &amp; admin — tickets assigned to you by name), <em>My requests</em> (everyone), <em>Unassigned</em> (support &amp; admin), and <em>Urgent</em>. The Urgent chip stays in sync with the Priority pill.</li>
          <li><strong>Show resolved &amp; closed</strong> — by default the list shows only active work (New, In Progress, On Hold); tick this to bring Resolved and Closed tickets back in.</li>
          <li><strong>Sub-Category / Specific Type</strong> — appear once you&apos;ve chosen a Department that has them.</li>
          <li><strong>Assignee, Location, and Date Range</strong> — Today, Last 7 days, Last 30 days, or All time.</li>
        </ul>

        <h4 className="font-semibold text-text-primary mt-6">Ticket Count &amp; Clearing Filters</h4>
        <p>
          Just below the pills, the left side shows <strong>&quot;N of M tickets&quot;</strong> — how many match
          out of the total you can see. When any filters are active, a <strong>Clear filters (n)</strong>
          link appears on the right; click it to return to the default view (active tickets only,
          resolved and closed hidden).
        </p>

        <h4 className="font-semibold text-text-primary mt-6">Sort Options</h4>
        <div className="space-y-2 mt-3 ml-4">
          <p><strong>Smart (urgent on top):</strong> Urgent tickets first, then by date, with higher priority shown first for same-day tickets</p>
          <p><strong>By priority:</strong> All urgent first, then high, normal, low</p>
          <p><strong>Newest first:</strong> Most recently created tickets first</p>
          <p><strong>Oldest first:</strong> Oldest tickets first</p>
        </div>

        <h4 className="font-semibold text-text-primary mt-6">Archived Tickets</h4>
        <p>
          To improve performance, resolved and closed tickets older than 90 days are not loaded
          by default. To view these older tickets:
        </p>
        <ol className="list-decimal list-inside space-y-2 ml-4 mt-3">
          <li>Click the <strong>&quot;Load archived tickets (90+ days old)&quot;</strong> button below the filter area</li>
          <li>Wait for the archived tickets to load</li>
          <li>Open <strong>More</strong> and tick <strong>Show resolved &amp; closed</strong> to see them</li>
        </ol>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-blue-800">
            <strong>Tip:</strong> Deselecting every option in the Status or Priority menu means
            &quot;show all&quot; — no filtering is applied for that facet.
          </p>
        </div>
      </div>
    ),
  },
  {
    id: "ticket-details",
    title: "Ticket Details View",
    content: (
      <div className="space-y-4">
        <p>
          When you select a ticket, the main area displays a Jira-style
          conversation view with all the ticket information.
        </p>

        <h4 className="font-semibold text-text-primary mt-6">Header Section</h4>
        <p>At the top of the ticket view you&apos;ll see:</p>
        <ul className="list-disc list-inside space-y-2 ml-4">
          <li>
            <strong>Ticket Type Badge:</strong> Color-coded label showing
            {" "}<span className="px-1.5 py-0.5 rounded text-xs font-medium bg-sky-100 text-sky-700">Request</span>,
            {" "}<span className="px-1.5 py-0.5 rounded text-xs font-medium bg-amber-100 text-amber-700">Problem</span>, or
            {" "}<span className="px-1.5 py-0.5 rounded text-xs font-medium bg-purple-100 text-purple-700">Purchase Request</span>
          </li>
          <li>
            <strong>Location Badge:</strong> Shows the ticket location (if set) in a gray badge
          </li>
          <li>
            <strong>Ticket Title:</strong> The full title of the ticket
          </li>
          <li>
            <strong>Status Badge:</strong> Color-coded status indicator
          </li>
          <li>
            <strong>Ticket ID:</strong> Unique identifier (e.g., #123)
          </li>
          <li>
            <strong>Problem Type:</strong> Category of the issue
          </li>
          <li>
            <strong>Priority:</strong> Color-coded priority level (LOW, NORMAL, HIGH, URGENT)
          </li>
          <li>
            <strong>Copy Link Button:</strong> On the right side of the header. Click to copy a direct
            link to this ticket to your clipboard — handy for pasting into an email, Teams chat, or
            calendar invite so the recipient can click straight through to the ticket.
          </li>
        </ul>

        <h4 className="font-semibold text-text-primary mt-6">
          Conversation Thread
        </h4>
        <p>
          The conversation thread shows the ticket history in chronological
          order:
        </p>
        <ul className="list-disc list-inside space-y-2 ml-4">
          <li>
            <strong>Description (Blue Border):</strong> The original ticket
            description from the requester
          </li>
          <li>
            <strong>Comments:</strong> All responses and updates
          </li>
          <li>
            <strong>Internal Notes (Yellow Background):</strong> Staff-only
            comments not visible to requesters
          </li>
        </ul>

        <p className="mt-4">Each conversation entry shows:</p>
        <ul className="list-disc list-inside space-y-2 ml-4">
          <li>User avatar and name</li>
          <li>Timestamp - relative for today (&quot;2h ago&quot;), &quot;Yesterday&quot;, or full date (Jan 28, 2026)</li>
          <li>Any applicable badges (Description, Internal, Status Change)</li>
          <li>The full message content</li>
        </ul>

        <h4 className="font-semibold text-text-primary mt-6">
          Details Panel (Right Sidebar)
        </h4>
        <p>The right sidebar shows ticket metadata:</p>
        <ul className="list-disc list-inside space-y-2 ml-4">
          <li>
            <strong>Status:</strong> Dropdown to change ticket status (New, In Progress, On Hold, Resolved)
          </li>
          <li>
            <strong>Priority:</strong> Dropdown to change priority (Low, Normal, High, Urgent)
          </li>
          <li>
            <strong>Assignee:</strong> Who is working on the ticket
          </li>
          <li>
            <strong>Requester:</strong> Who submitted the ticket
          </li>
          <li>
            <strong>Category &amp; Problem Type:</strong> Issue classification
          </li>
          <li>
            <strong>Location:</strong> Where the issue occurred (if applicable)
          </li>
          <li>
            <strong>Dates:</strong> Created, Last Updated, and Due Date
          </li>
          <li>
            <strong>Attachments:</strong> Upload, download, and manage file attachments
          </li>
        </ul>
      </div>
    ),
  },
  {
    id: "adding-comments",
    title: "Adding Comments",
    content: (
      <div className="space-y-4">
        <p>
          You can add comments to any ticket to provide updates, ask questions,
          or document progress.
        </p>

        <h4 className="font-semibold text-text-primary mt-6">
          To Add a Comment
        </h4>
        <ol className="list-decimal list-inside space-y-2 ml-4">
          <li>Select the ticket you want to comment on</li>
          <li>
            Scroll to the bottom of the conversation thread to find the comment
            input box
          </li>
          <li>Type your message in the text area</li>
          <li>
            Click <strong>&quot;Post Comment&quot;</strong> to submit
          </li>
        </ol>

        <h4 className="font-semibold text-text-primary mt-6">
          Formatting Your Comments
        </h4>
        <p>
          Comments and ticket descriptions support rich formatting, so you can
          break up long updates, add lists, and include links. Use the
          formatting toolbar above the text box, or type{" "}
          <a
            href="https://www.markdownguide.org/basic-syntax/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-brand-primary underline"
          >
            Markdown
          </a>{" "}
          directly.
        </p>
        <ul className="list-disc list-inside space-y-1 ml-4">
          <li>
            <strong>Toolbar buttons</strong> — Bold, Italic, Underline, headings,
            bulleted &amp; numbered lists, quotes, links, and code
          </li>
          <li>
            <strong>Keyboard shortcuts</strong> — <code>Ctrl/Cmd+B</code> (bold),
            <code>Ctrl/Cmd+I</code> (italic), <code>Ctrl/Cmd+K</code> (link)
          </li>
          <li>
            <strong>Preview tab</strong> — switch between{" "}
            <strong>Write</strong> and <strong>Preview</strong> to see how your
            comment will look before posting
          </li>
        </ul>

        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <p className="mb-2 font-medium text-text-primary">Markdown quick reference</p>
          <ul className="list-disc list-inside space-y-1 ml-4 text-sm">
            <li><code>**bold**</code> and <code>*italic*</code></li>
            <li><code>## Heading</code></li>
            <li><code>- item</code> for bullets, <code>1. item</code> for numbers</li>
            <li><code>&gt; quote</code> for a block quote</li>
            <li><code>[link text](https://example.com)</code></li>
            <li><code>`code`</code> inline, or triple backticks for a code block</li>
          </ul>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-blue-800">
            <strong>Tip:</strong> When you paste content copied from a web page,
            email, or document, its formatting (headings, lists, links, bold
            text) is preserved automatically — no more &quot;wall of text.&quot; You
            can still edit it as Markdown afterward.
          </p>
        </div>

        <h4 className="font-semibold text-text-primary mt-6">
          Internal Notes vs. Public Comments
        </h4>
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <p className="mb-3">
            <strong>Internal Notes</strong> are only visible to staff members
            and are not shown to the person who submitted the ticket. Use these
            for:
          </p>
          <ul className="list-disc list-inside space-y-1 ml-4">
            <li>Private discussions between team members</li>
            <li>Technical troubleshooting notes</li>
            <li>Sensitive information that shouldn&apos;t be shared externally</li>
          </ul>
        </div>

        <h4 className="font-semibold text-text-primary mt-6">
          To Create an Internal Note
        </h4>
        <ol className="list-decimal list-inside space-y-2 ml-4">
          <li>Type your message in the comment box</li>
          <li>
            Check the <strong>&quot;Internal note (hidden from requester)&quot;</strong>{" "}
            checkbox
          </li>
          <li>
            Click <strong>&quot;Post Comment&quot;</strong>
          </li>
        </ol>

        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-yellow-800">
            <strong>Important:</strong> Internal notes are displayed with a
            yellow background and &quot;Internal&quot; badge to clearly distinguish them
            from public comments.
          </p>
        </div>
      </div>
    ),
  },
  {
    id: "file-attachments",
    title: "File Attachments",
    content: (
      <div className="space-y-4">
        <p>
          You can attach files to tickets to provide screenshots, documents, or other
          supporting materials. Attachments are stored securely in SharePoint.
        </p>

        <h4 className="font-semibold text-text-primary mt-6">When Creating a Ticket</h4>
        <p>You can attach files as you fill out the new-ticket form (this also works on the purchase and creative-brief forms):</p>
        <ol className="list-decimal list-inside space-y-2 ml-4">
          <li>Fill out the form as usual (title, description, etc.)</li>
          <li>Scroll down to the <strong>Attachments</strong> section before submitting</li>
          <li>Click to browse for files, or drag and drop them onto the upload zone</li>
          <li>Selected files appear as <strong>staged</strong> items — review or remove any of them before you submit</li>
          <li>Click <strong>&quot;Submit&quot;</strong> to create the ticket with the files attached</li>
        </ol>

        <h4 className="font-semibold text-text-primary mt-6">On an Existing Ticket</h4>
        <p>To add files to a ticket that already exists:</p>
        <ol className="list-decimal list-inside space-y-2 ml-4">
          <li>Select the ticket you want to add files to</li>
          <li>In the Details panel on the right, scroll down to the <strong>Attachments</strong> section</li>
          <li>Either drag and drop files onto the upload zone, or click to browse for files</li>
          <li>Wait for the upload to complete</li>
        </ol>

        <h4 className="font-semibold text-text-primary mt-6">Supported File Types</h4>
        <div className="grid grid-cols-2 gap-3 mt-3">
          <div className="flex items-center gap-2">
            <span className="w-4 h-4 text-purple-500">
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </span>
            <span className="text-sm">Images (PNG, JPG, GIF)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-4 text-red-500">
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
              </svg>
            </span>
            <span className="text-sm">PDFs</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-4 text-blue-500">
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </span>
            <span className="text-sm">Word docs (DOC, DOCX)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-4 text-green-500">
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2" />
              </svg>
            </span>
            <span className="text-sm">Excel files (XLS, XLSX, CSV)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-4 h-4 text-gray-500">
              <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </span>
            <span className="text-sm">Text files (TXT, LOG)</span>
          </div>
        </div>

        <p className="mt-3">
          <strong>iPhone photos (HEIC):</strong> HEIC and HEIF files upload like any other
          image. If a photo looks greyed out in the file picker on an older browser, drag it
          onto the upload box instead. HEIC images are previewed through an
          auto-generated JPEG copy stored next to them (e.g. <code>IMG_0001.HEIC.jpg</code>),
          which is hidden from the attachment list. Note that a file you upload yourself named{" "}
          <code>X.HEIC.jpg</code> sitting next to an <code>X.HEIC</code> is treated as that
          photo&apos;s preview rendition and hidden from the list too.
        </p>

        <h4 className="font-semibold text-text-primary mt-6">File Size Limits</h4>
        <p>
          The maximum file size for attachments is <strong>15 MB</strong> per file.
          Files larger than this will be rejected with an error message. Photos straight
          from a recent iPhone (48 MP, ProRAW, or Live Photos) can exceed this — email
          them to the help desk, or resize before uploading.
        </p>

        <h4 className="font-semibold text-text-primary mt-6">Downloading Attachments</h4>
        <p>
          To download an attachment, hover over the file in the attachment list and click the
          download button (arrow icon). The file will be downloaded to your computer.
        </p>

        <h4 className="font-semibold text-text-primary mt-6">Deleting Attachments</h4>
        <p>
          If you have edit permissions for the ticket, you can delete attachments by hovering
          over the file and clicking the trash icon. You&apos;ll be asked to confirm before the
          file is deleted. The exception is a regular user who is only the ticket&apos;s
          assignee: they can add attachments but not delete them.
        </p>

        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-yellow-800">
            <strong>Important:</strong> Deleted attachments cannot be recovered.
            Make sure you have a backup if needed before deleting.
          </p>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-blue-800">
            <strong>Tip:</strong> Attachments are helpful for providing screenshots of error
            messages, relevant documents, receipts, or any visual information that helps explain
            the issue or request.
          </p>
        </div>
      </div>
    ),
  },
  {
    id: "updating-tickets",
    title: "Updating Ticket Status & Priority",
    content: (
      <div className="space-y-4">
        <p>
          You can update a ticket&apos;s status and priority from the Details panel
          on the right side of the ticket view.
        </p>

        <h4 className="font-semibold text-text-primary mt-6">
          Changing Ticket Status
        </h4>
        <ol className="list-decimal list-inside space-y-2 ml-4">
          <li>Select the ticket you want to update</li>
          <li>
            In the Details panel on the right, find the <strong>Status</strong>{" "}
            dropdown
          </li>
          <li>Click the dropdown and select the new status</li>
          <li>
            Click the <strong>&quot;Save Changes&quot;</strong> button that appears
          </li>
        </ol>

        <h4 className="font-semibold text-text-primary mt-6">
          Available Status Options
        </h4>
        <div className="grid grid-cols-2 gap-3 mt-3">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-blue-500"></span>
            <span>
              <strong>New:</strong> Just submitted
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-green-500"></span>
            <span>
              <strong>In Progress:</strong> Being worked on
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-yellow-500"></span>
            <span>
              <strong>On Hold:</strong> Paused/waiting
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-emerald-500"></span>
            <span>
              <strong>Resolved:</strong> Issue fixed
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-slate-500"></span>
            <span>
              <strong>Closed:</strong> Administratively closed (merged, duplicate, or bulk-closed by an admin)
            </span>
          </div>
        </div>

        <h4 className="font-semibold text-text-primary mt-6">
          Changing Priority
        </h4>
        <ol className="list-decimal list-inside space-y-2 ml-4">
          <li>
            In the Details panel, find the <strong>Priority</strong> dropdown
          </li>
          <li>
            Select from <strong>Low</strong>, <strong>Normal</strong>, <strong>High</strong>, or <strong>Urgent</strong>
          </li>
          <li>
            Click <strong>&quot;Save Changes&quot;</strong> to apply
          </li>
        </ol>

        <h4 className="font-semibold text-text-primary mt-6">
          Priority Levels
        </h4>
        <div className="space-y-2 mt-3">
          <div className="flex items-center gap-2">
            <span className="text-gray-500 font-medium">Low:</span>
            <span>Nice to have, no rush</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-blue-600 font-medium">Normal:</span>
            <span>Standard priority</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-orange-600 font-semibold">High:</span>
            <span>Needs prompt attention</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-red-600 font-bold">Urgent:</span>
            <span>Critical - drop everything</span>
          </div>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-blue-800">
            <strong>Note:</strong> The Save Changes button only appears when you
            have unsaved changes. Your changes are not saved until you click
            this button.
          </p>
        </div>
      </div>
    ),
  },
  {
    id: "approval-workflow",
    title: "Approval Workflow",
    content: (
      <div className="space-y-4">
        <p>
          Some tickets may require manager approval before proceeding. The approval
          workflow allows support staff to request approval from General Managers,
          who can then approve, deny, or request changes.
        </p>

        <h4 className="font-semibold text-text-primary mt-6">Approval Status Badges</h4>
        <div className="space-y-3 mt-3">
          <div className="flex items-center gap-3">
            <span className="px-3 py-1 rounded-full text-sm font-medium bg-yellow-100 text-yellow-800 border border-yellow-300">
              Pending Approval
            </span>
            <span>Waiting for a manager to review and decide</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="px-3 py-1 rounded-full text-sm font-medium bg-green-100 text-green-800 border border-green-300">
              Approved
            </span>
            <span>A manager has approved this ticket</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="px-3 py-1 rounded-full text-sm font-medium bg-red-100 text-red-800 border border-red-300">
              Denied
            </span>
            <span>A manager has denied the request</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="px-3 py-1 rounded-full text-sm font-medium bg-orange-100 text-orange-800 border border-orange-300">
              Changes Requested
            </span>
            <span>A manager has requested modifications before approval</span>
          </div>
        </div>

        <h4 className="font-semibold text-text-primary mt-6">New Request Tickets</h4>
        <ul className="list-disc list-inside space-y-2 ml-4">
          <li>
            <strong>Filed by a General Manager:</strong> approved automatically, with the GM
            recorded as the approver.
          </li>
          <li>
            <strong>Filed by anyone else — including app admins who aren&apos;t GMs:</strong> starts
            as <strong>Pending Approval</strong> and the General Managers are emailed to approve,
            deny, or request changes.
          </li>
        </ul>

        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-yellow-800">
            <strong>Admins:</strong> being an app admin no longer approves your own Requests. If
            you aren&apos;t in the General Managers group, a GM must approve them.
          </p>
        </div>

        <h4 className="font-semibold text-text-primary mt-6">For Support Staff: Requesting Approval</h4>
        <ol className="list-decimal list-inside space-y-2 ml-4">
          <li>Open a ticket you have permission to edit</li>
          <li>
            In the Details panel on the right, find the <strong>&quot;Request Approval&quot;</strong> button
          </li>
          <li>Click the button and confirm your request</li>
          <li>
            An email notification will be sent to all General Managers — except you, if you&apos;re a
            GM yourself. You don&apos;t need an approval email for a request you just filed; approve
            it in the app instead.
          </li>
          <li>The ticket will show a &quot;Pending Approval&quot; badge</li>
        </ol>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-blue-800">
            <strong>Re-requesting Approval:</strong> If a ticket was previously approved, denied,
            or had changes requested, you can request approval again as the ticket evolves with
            new information. The button will show &quot;Re-request Approval&quot; in these cases.
          </p>
        </div>

        <h4 className="font-semibold text-text-primary mt-6">For Managers: Reviewing Approvals</h4>
        <p>Managers can approve or deny tickets in three ways:</p>

        <div className="space-y-3 mt-3">
          <div className="p-3 border border-gray-200 rounded-lg">
            <p className="font-medium">1. Email Buttons</p>
            <p className="text-sm text-gray-600 mt-1">
              Click the Approve, Deny, or Request Changes button directly in the email notification.
              This will open the ticket in the Help Desk where you can add notes and confirm your decision.
              If you aren&apos;t signed in yet, sign in when prompted — the app remembers which ticket
              you were approving and reopens it for you afterwards.
            </p>
          </div>
          <div className="p-3 border border-gray-200 rounded-lg">
            <p className="font-medium">2. Pending Approvals Badge</p>
            <p className="text-sm text-gray-600 mt-1">
              Click the yellow &quot;Approvals&quot; badge in the header to filter the ticket list
              down to only the tickets awaiting a decision (those marked <em>Pending</em> or
              <em> Changes Requested</em>). The badge shows a count of tickets awaiting your decision.
              While the filter is active, an <strong>&quot;Awaiting Approval&quot;</strong> chip appears
              in the filter summary — click its <strong>×</strong> to clear it and return to the full list.
            </p>
          </div>
          <div className="p-3 border border-gray-200 rounded-lg">
            <p className="font-medium">3. In-App on Any Ticket</p>
            <p className="text-sm text-gray-600 mt-1">
              As a manager, you can approve or deny any ticket directly from the Details panel,
              even without a formal approval request. This allows proactive approval when needed.
            </p>
          </div>
        </div>

        <h4 className="font-semibold text-text-primary mt-6">Making an Approval Decision</h4>
        <ol className="list-decimal list-inside space-y-2 ml-4">
          <li>Open the ticket requiring approval</li>
          <li>In the Details panel, you&apos;ll see the Approval Actions section</li>
          <li>Click <strong>Approve</strong>, <strong>Deny</strong>, or <strong>Changes</strong></li>
          <li>
            Add notes (required for Deny and Changes Requested, optional for Approve)
          </li>
          <li>Click Confirm to submit your decision</li>
        </ol>

        <h4 className="font-semibold text-text-primary mt-6">Approval History</h4>
        <p>
          The Details panel shows a timeline of approval activity including:
        </p>
        <ul className="list-disc list-inside space-y-2 ml-4">
          <li>Who requested approval and when</li>
          <li>The decision made (if any)</li>
          <li>Who made the decision and any notes they provided</li>
        </ul>

        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-yellow-800">
            <strong>Automatic Notes:</strong> All approval actions automatically create an internal
            note on the ticket documenting the decision, so there&apos;s always a record of what happened.
          </p>
        </div>

        <h4 className="font-semibold text-text-primary mt-6">Converting a Request to a Problem</h4>
        <p>
          Admins can change a ticket&apos;s <strong>Category</strong> from Request to Problem in the
          Details panel. Because Problems don&apos;t go through approval, converting a Request that is
          still <strong>awaiting a decision</strong> (Pending or Changes Requested) automatically
          removes it from the approval flow — it drops out of the Approvals badge count and the
          &quot;Awaiting Approval&quot; filter, and the approve/deny actions no longer appear.
        </p>
        <ul className="list-disc list-inside space-y-2 ml-4">
          <li>A completed <strong>Approved</strong> or <strong>Denied</strong> record is kept as history.</li>
          <li>The conversion is recorded in the Activity Log.</li>
          <li>
            <strong>Purchase requests cannot be converted to Problems</strong> — they run their own
            purchase workflow, so the Problem option is disabled for them.
          </li>
        </ul>
      </div>
    ),
  },
  {
    id: "approving-by-email",
    title: "Approving by Email",
    content: (
      <div className="space-y-4">
        <p>Approval-request emails now include <strong>Approve</strong>, <strong>Deny</strong>, and <strong>Request Changes</strong> buttons.</p>

        <p className="font-medium text-text-primary">Approving is one tap</p>
        <ol className="list-decimal pl-5 space-y-2">
          <li>Tap <strong>Approve</strong> in the email. A secure page opens — no sign-in required.</li>
          <li>
            It records your approval automatically. Wait for the green
            <strong> ✓ Approved</strong> confirmation, then you can close the tab.
          </li>
        </ol>

        <p className="font-medium text-text-primary">Denying or requesting changes takes a second tap</p>
        <ol className="list-decimal pl-5 space-y-2">
          <li>Tap <strong>Deny</strong> or <strong>Request Changes</strong> in the email.</li>
          <li>Add a message to the team (required for <em>Request Changes</em>).</li>
          <li>Tap <strong>Confirm</strong>. Your decision is recorded and everyone is notified.</li>
        </ol>

        <div className="rounded-lg bg-yellow-50 border border-yellow-200 p-3 text-sm">
          <strong>Important:</strong> your decision only counts once the page confirms it. If the page
          shows an error or says your approval has <strong>NOT</strong> been recorded, tap
          <strong> Try again</strong> — the request is still waiting for you until you see the
          confirmation. (Previously the page needed a second tap to approve, and decisions were being
          lost when the tab was closed too early.)
        </div>

        <div className="rounded-lg bg-blue-50 border border-blue-200 p-3 text-sm">
          <strong>Tip:</strong> Links are personal and expire after 14 days. Once a ticket is approved or denied, the link shows that it was already decided.
        </div>
        <p className="text-sm text-text-secondary">Partial approvals and ordering directly still happen inside the app — those buttons link you to the ticket.</p>
      </div>
    ),
  },
  {
    id: "participants",
    title: "Participants & Notifications",
    content: (
      <div className="space-y-4">
        <p>
          Each ticket has a <strong>Participants</strong> list — everyone who gets notified of new
          activity. You&apos;ll find it in the <strong>Details</strong> panel on the right of the ticket,
          just under the Requester.
        </p>
        <ul className="list-disc pl-5 space-y-1">
          <li><strong>Automatic:</strong> the requester, the assignee, the approver, and anyone who has commented. These appear as read-only rows.</li>
          <li><strong>Manual:</strong> click <strong>+ Add</strong>, type a name or email to pick someone from the company directory, and press Enter or <strong>Add</strong>. Remove a manually-added person with the <strong>×</strong> next to their name.</li>
        </ul>
        <p>Participants are emailed on every new comment, approval decision, and status change.</p>
        <div className="rounded-lg bg-blue-50 border border-blue-200 p-3 text-sm">
          <strong>You never get emailed about your own changes.</strong> Comment, change a status,
          assign a ticket, make an approval decision, or file a request that needs approval — the
          notification goes to everyone else, never back to you. Nothing to turn on; it&apos;s how
          the Help Desk always behaves.
        </div>
        <div className="rounded-lg bg-yellow-50 border border-yellow-200 p-3 text-sm">
          <strong>One exception:</strong> if a ticket is assigned to a shared group address (for
          example an Inventory or department queue), that one email goes to the group and lands in
          every member&apos;s inbox — including yours, even when you were the one who made the
          change. Email to a shared address can&apos;t be filtered per person. Use an Outlook rule
          (see <strong>Outlook Email Rules</strong>) if it gets noisy.
        </div>
        <div className="rounded-lg bg-yellow-50 border border-yellow-200 p-3 text-sm">
          <strong>Note:</strong> Internal staff notes are only sent to staff participants — they are never emailed to the requester or to non-staff people you add.
        </div>
      </div>
    ),
  },
  {
    id: "creative-briefs-cdw",
    title: "Creative Briefs (CDW)",
    content: (
      <div className="space-y-4">
        <p>
          A <strong>Creative Brief (CDW)</strong> is the Campaign &amp; Creative Development Worksheet,
          built into the Help Desk. Use it to request design/creative work — it must be approved by a
          General Manager before it becomes public.
        </p>
        <ol className="list-decimal pl-5 space-y-2">
          <li>Click <strong>New</strong> in the header and choose <strong>New creative brief (CDW)</strong> (or go to <strong>/cdw</strong>).</li>
          <li>Fill out the worksheet: project name, deadline, project manager, audience, specifications, timeline, and so on.</li>
          <li>Choose <strong>who should receive the final deliverable</strong> once the brief is approved.</li>
          <li>Click <strong>Submit for Approval</strong> — or <strong>Save as Draft</strong> to finish later.</li>
        </ol>
        <p>
          On submit, the General Managers are notified. A GM can approve, deny, or request changes
          either inside the app or with the one-click buttons in the email. When a brief is
          <strong> approved</strong> it becomes <strong>public</strong> and the named recipient is emailed that
          they’ll receive the final.
        </p>
        <div className="rounded-lg bg-blue-50 border border-blue-200 p-3 text-sm">
          <strong>Visibility:</strong> Before approval a brief is visible only to its creator, the named
          project manager, and the approvers. Once approved, it’s visible to everyone.
        </div>
        <p className="text-sm text-text-secondary">
          If the “New CDW” option doesn’t appear, the CDW list hasn’t been configured yet (or your
          organization has limited who can create briefs) — ask an administrator.
        </p>
      </div>
    ),
  },
  {
    id: "understanding-badges",
    title: "Understanding Status Badges",
    content: (
      <div className="space-y-4">
        <p>
          Throughout the application, colored badges indicate ticket status and
          comment types. Here&apos;s what each color means:
        </p>

        <h4 className="font-semibold text-text-primary mt-6">Status Badges</h4>
        <div className="space-y-3 mt-3">
          <div className="flex items-center gap-3">
            <span className="px-2 py-1 rounded text-xs font-medium bg-blue-500 text-white">
              New
            </span>
            <span>Newly submitted ticket, not yet addressed</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="px-2 py-1 rounded text-xs font-medium bg-green-500 text-white">
              In Progress
            </span>
            <span>Someone is actively working on this ticket</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="px-2 py-1 rounded text-xs font-medium bg-yellow-500 text-white">
              On Hold
            </span>
            <span>Work paused - waiting for info, resources, or external factors</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="px-2 py-1 rounded text-xs font-medium bg-emerald-500 text-white">
              Resolved
            </span>
            <span>Issue has been fixed, awaiting confirmation</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="px-2 py-1 rounded text-xs font-medium bg-slate-500 text-white">
              Closed
            </span>
            <span>Administratively closed — set by the system (merge) or by admins via bulk actions</span>
          </div>
        </div>

        <h4 className="font-semibold text-text-primary mt-6">Priority Indicators</h4>
        <div className="space-y-3 mt-3">
          <div className="flex items-center gap-3">
            <span className="text-gray-500 text-xs font-medium">LOW</span>
            <span>Lowest priority - no rush</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-blue-600 text-xs font-medium">NORMAL</span>
            <span>Standard priority</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-orange-600 text-xs font-semibold">HIGH</span>
            <span>Elevated priority - needs prompt attention</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-red-600 text-xs font-bold">URGENT</span>
            <span>Critical priority - immediate action required</span>
          </div>
        </div>

        <h4 className="font-semibold text-text-primary mt-6">
          Comment Type Badges
        </h4>
        <div className="space-y-3 mt-3">
          <div className="flex items-center gap-3">
            <span className="px-2 py-1 rounded text-xs font-medium bg-blue-100 text-blue-800">
              Description
            </span>
            <span>The original ticket description</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="px-2 py-1 rounded text-xs font-medium bg-yellow-100 text-yellow-800">
              Internal
            </span>
            <span>Staff-only note (not visible to requester)</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="px-2 py-1 rounded text-xs font-medium bg-gray-100 text-gray-800">
              Status Change
            </span>
            <span>Automatic entry when status was changed</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="px-2 py-1 rounded text-xs font-medium bg-gray-100 text-gray-800">
              Assignment
            </span>
            <span>Automatic entry when ticket was assigned</span>
          </div>
        </div>
      </div>
    ),
  },
  {
    id: "permissions",
    title: "Permissions & Visibility",
    content: (
      <div className="space-y-4">
        <p>
          The Help Desk uses role-based access control (RBAC) to determine what
          tickets you can see and edit based on your role and group memberships.
        </p>

        <h4 className="font-semibold text-text-primary mt-6">User Roles</h4>
        <div className="space-y-3 mt-3">
          <div className="flex items-start gap-3 p-3 border border-purple-200 bg-purple-50 rounded-lg">
            <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800 shrink-0">
              Admin
            </span>
            <div className="text-sm">
              <p className="font-medium">Full access to all tickets</p>
              <p className="text-gray-600 mt-1">Can view, edit, and delete any ticket. See all details.</p>
            </div>
          </div>
          <div className="flex items-start gap-3 p-3 border border-blue-200 bg-blue-50 rounded-lg">
            <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 shrink-0">
              Support
            </span>
            <div className="text-sm">
              <p className="font-medium">Department-based access</p>
              <p className="text-gray-600 mt-1">
                Can view all tickets. Can edit tickets filed under their department, plus any ticket
                assigned to them or to their department&apos;s queue (for example Facilities@), even when it
                was filed under another department.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 p-3 border border-gray-200 rounded-lg">
            <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-600 shrink-0">
              User
            </span>
            <div className="text-sm">
              <p className="font-medium">Limited access</p>
              <p className="text-gray-600 mt-1">
                Can view own tickets and tickets from team members. Can add comments to own tickets.
                A ticket assigned to you by name is yours to work: you can see it, comment on it, add
                attachments, and change its status and priority. (A Request that is still waiting for
                approval appears in your list once a decision has been made.)
              </p>
            </div>
          </div>
        </div>

        <h4 className="font-semibold text-text-primary mt-6">Team-Based Visibility</h4>
        <p>
          Regular users can see tickets created by other members of their Entra ID groups.
          This allows team members to view and collaborate on each other&apos;s requests.
        </p>
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-3">
          <p className="text-sm text-blue-800">
            <strong>Example:</strong> If you and a coworker are both in the &quot;Marketing Team&quot;
            group, you&apos;ll be able to see each other&apos;s tickets even though you&apos;re both regular users.
          </p>
        </div>

        <h4 className="font-semibold text-text-primary mt-6">Read-Only Mode</h4>
        <p>
          If you see a <span className="px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded">Read only</span> badge
          on a ticket, it means you can view the ticket but don&apos;t have permission to edit its status or priority.
          You may still be able to add comments depending on your role.
        </p>
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-3">
          <p className="text-sm text-blue-800">
            <strong>Tip:</strong> Editing follows the assignee. If your team is handling a ticket that
            was filed under another department and it shows Read only, ask an admin to assign it to
            you or to your department&apos;s queue. You can then update and resolve it; the Department
            can stay as it was filed.
          </p>
        </div>

        <h4 className="font-semibold text-text-primary mt-6">Your Ticket Badge</h4>
        <p>
          Tickets you created will show a <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs rounded">Your ticket</span> badge.
          You always have the ability to add comments to your own tickets.
        </p>
      </div>
    ),
  },
  {
    id: "admin-ticket-management",
    title: "Admin: Managing Ticket Details",
    content: (
      <div className="space-y-4">
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <p className="text-sm text-yellow-800">
            <strong>Admin Only:</strong> These features are only available to administrators.
          </p>
        </div>

        <p>
          Administrators have additional editing capabilities in the ticket Details panel.
          Fields marked with <span className="text-brand-blue">(editable)</span> can be modified by admins.
        </p>

        <h4 className="font-semibold text-text-primary mt-6">Editable Fields</h4>
        <ul className="list-disc list-inside space-y-2 ml-4">
          <li>
            <strong>Assignee:</strong> Who is responsible for the ticket (searchable dropdown).
            Assigning also grants edit rights: to the person you pick, or to a department&apos;s support
            staff when you pick that department&apos;s queue address (for example Facilities@). You
            don&apos;t need to change the Department for another team to resolve the ticket.
            The person you assign can read the whole ticket: the description, every comment and
            note, and the attachments. If a ticket holds something only HR or a manager should
            read, do not assign it outside that group.
          </li>
          <li>
            <strong>Category:</strong> Request or Problem
          </li>
          <li>
            <strong>Department:</strong> Which team handles this (Tech, Operations, etc.)
          </li>
          <li>
            <strong>Sub-Category:</strong> More specific category within the department
          </li>
          <li>
            <strong>Specific Type:</strong> Most detailed classification (when available)
          </li>
        </ul>

        <h4 className="font-semibold text-text-primary mt-6">Searching for Assignees</h4>
        <p>
          The assignee field uses a searchable dropdown that lets you find users from your organization:
        </p>
        <ol className="list-decimal list-inside space-y-2 ml-4 mt-3">
          <li>Click on the assignee search box</li>
          <li>Start typing a name or email (at least 2 characters)</li>
          <li>Results will appear showing matching users</li>
          <li>Click on a user to select them</li>
          <li>Click the X button to clear the selection</li>
        </ol>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-blue-800">
            <strong>Tip:</strong> You can search by display name or email address.
            The dropdown shows the user&apos;s job title to help identify the right person.
          </p>
        </div>

        <h4 className="font-semibold text-text-primary mt-6">Auto-Assignment Rules</h4>
        <p>
          When you change the department of a ticket, the system may suggest an automatic assignee
          based on configured rules. A blue suggestion box will appear:
        </p>

        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4 mt-3">
          <div className="flex items-center gap-2">
            <span className="text-xs text-blue-700">Auto-assign: jnunn@skyparksantasvillage.com</span>
            <span className="text-xs text-blue-600 font-medium cursor-pointer">Apply</span>
          </div>
        </div>

        <p className="mt-3">Click &quot;Apply&quot; to accept the suggestion, or search for a different user.</p>

        <h4 className="font-semibold text-text-primary mt-6">Current Auto-Assignment Rules</h4>
        <p className="text-sm text-text-secondary mt-2">
          Administrators manage the rules under <strong>Settings → Auto-Assignment Rules</strong>.
          Each department has a designated address that receives its new tickets automatically.
          Tickets filed under the &quot;Other&quot; department are assigned to the General Managers,
          who re-route them to the right team.
        </p>
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-3">
          <p className="text-sm text-yellow-800">
            <strong>Rules also decide who can edit.</strong> The address a department&apos;s rule
            sends tickets to is treated as that department&apos;s queue: its support staff can edit
            any ticket assigned to that address, whatever department the ticket was filed under.
          </p>
          <ul className="list-disc list-inside text-sm text-yellow-800 space-y-1 mt-2">
            <li>
              Changing a rule&apos;s address moves that right to the new address the next time
              each person loads the app. Tickets still assigned to the old one go back to Read
              only for that team unless they are filed under its department.
            </li>
            <li>
              Pointing a department&apos;s rule at one person&apos;s address lets that whole
              department edit every ticket assigned to that person.
            </li>
            <li>
              Rules limited to a Category or Priority, the &quot;Other&quot; triage address, and
              rules with no department never give edit rights.
            </li>
            <li>
              An address used by an &quot;Other&quot; or &quot;Any Department&quot; rule is never a
              queue, even for a department whose own rule points at it. Give each department
              its own address.
            </li>
            <li>
              A sub-type group (such as POS Admins) does not get an address that any rule also
              routes another part of its department to.
            </li>
          </ul>
        </div>

        <h4 className="font-semibold text-text-primary mt-6">Auto-Assignment on Approval</h4>
        <p className="text-sm text-text-secondary mt-2">
          If a Request ticket is still unassigned when it gets approved (for example, its
          department had no assignment rule when it was created), the system automatically
          assigns it using the current rules at the moment of approval and notifies the new
          assignee by email. This guarantees that approved work always lands in someone&apos;s queue.
        </p>

        <h4 className="font-semibold text-text-primary mt-6">Saving Changes</h4>
        <p>
          After making changes to any fields, click the <strong>&quot;Save Changes&quot;</strong> button
          that appears at the bottom of the Details panel. Changes are not saved until you click this button.
        </p>

        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-yellow-800">
            <strong>Note:</strong> Changing the department or category may affect which team members
            can see and edit the ticket based on their permissions.
          </p>
        </div>
      </div>
    ),
  },
  {
    id: "admin-bulk-actions",
    title: "Admin: Bulk Actions",
    content: (
      <div className="space-y-4">
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <p className="text-sm text-yellow-800">
            <strong>Admin Only:</strong> Bulk actions are only available to administrators.
          </p>
        </div>

        <p>
          Administrators can perform actions on multiple tickets at once using the bulk actions
          feature. This saves time when you need to update status, priority, or assignee for
          several tickets.
        </p>

        <h4 className="font-semibold text-text-primary mt-6">Selecting Tickets</h4>
        <p>When logged in as an admin, checkboxes appear next to each ticket in the list:</p>
        <ul className="list-disc list-inside space-y-2 ml-4 mt-3">
          <li>
            <strong>Single select:</strong> Click the checkbox next to a ticket to select it
          </li>
          <li>
            <strong>Range select:</strong> Hold <strong>Shift</strong> and click another checkbox
            to select all tickets between your last selection and the clicked checkbox
          </li>
          <li>
            <strong>Deselect:</strong> Click a selected checkbox again to deselect it
          </li>
        </ul>

        <h4 className="font-semibold text-text-primary mt-6">Bulk Action Toolbar</h4>
        <p>
          When you have one or more tickets selected, a purple toolbar appears above the ticket
          list showing how many tickets are selected and the available actions:
        </p>

        <div className="bg-brand-primary text-white px-4 py-2 rounded-lg mt-3">
          <span className="font-medium">3 tickets selected</span>
          <span className="ml-4 px-3 py-1 bg-white/20 rounded text-sm">Set Status</span>
          <span className="ml-2 px-3 py-1 bg-white/20 rounded text-sm">Set Priority</span>
          <span className="ml-2 px-3 py-1 bg-white/20 rounded text-sm">Reassign</span>
        </div>

        <h4 className="font-semibold text-text-primary mt-6">Available Bulk Actions</h4>
        <div className="space-y-4 mt-3">
          <div className="p-3 border border-gray-200 rounded-lg">
            <p className="font-medium">Set Status</p>
            <p className="text-sm text-gray-600 mt-1">
              Change the status of all selected tickets to New, In Progress, On Hold, Resolved, or Closed.
              Note: Closed is only available here in bulk actions — it cannot be set from the individual ticket detail view.
            </p>
          </div>
          <div className="p-3 border border-gray-200 rounded-lg">
            <p className="font-medium">Set Priority</p>
            <p className="text-sm text-gray-600 mt-1">
              Change the priority of all selected tickets to Low, Normal, High, or Urgent.
            </p>
          </div>
          <div className="p-3 border border-gray-200 rounded-lg">
            <p className="font-medium">Reassign</p>
            <p className="text-sm text-gray-600 mt-1">
              Reassign all selected tickets to a different user. Type at least 2 characters
              to search for users by name or email.
            </p>
          </div>
        </div>

        <h4 className="font-semibold text-text-primary mt-6">Using Bulk Actions</h4>
        <ol className="list-decimal list-inside space-y-2 ml-4">
          <li>Select the tickets you want to update using the checkboxes</li>
          <li>Click one of the action buttons in the toolbar (Set Status, Set Priority, or Reassign)</li>
          <li>Select the new value from the dropdown menu</li>
          <li>The action will be applied to all selected tickets</li>
          <li>A confirmation will show how many tickets were updated successfully</li>
        </ol>

        <h4 className="font-semibold text-text-primary mt-6">Clearing Selection</h4>
        <p>
          Click the <strong>X</strong> button on the right side of the toolbar to clear all
          selections and hide the bulk action toolbar.
        </p>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-blue-800">
            <strong>Tip:</strong> Use shift-click to quickly select a range of tickets.
            For example, select the first ticket, then shift-click the tenth ticket to
            select all ten at once.
          </p>
        </div>

        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-yellow-800">
            <strong>Note:</strong> If some tickets fail to update (e.g., due to permission
            issues), the toolbar will show how many succeeded and how many failed. Successfully
            updated tickets will reflect their new values immediately.
          </p>
        </div>
      </div>
    ),
  },
  {
    id: "merging-tickets",
    title: "Merging Tickets",
    content: (
      <div className="space-y-4">
        <p>
          When duplicate tickets are submitted for the same issue, you can merge them
          to consolidate all comments and close the duplicate. This keeps your ticket
          history organized and avoids losing any information.
        </p>

        <h4 className="font-semibold text-text-primary mt-6">Who Can Merge Tickets?</h4>
        <div className="space-y-3 mt-3">
          <div className="flex items-start gap-3 p-3 border border-blue-200 bg-blue-50 rounded-lg">
            <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 shrink-0">
              Support
            </span>
            <div className="text-sm">
              <p className="font-medium">Single ticket merge</p>
              <p className="text-gray-600 mt-1">Can merge tickets from the ticket detail view.</p>
            </div>
          </div>
          <div className="flex items-start gap-3 p-3 border border-purple-200 bg-purple-50 rounded-lg">
            <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-purple-100 text-purple-800 shrink-0">
              Admin
            </span>
            <div className="text-sm">
              <p className="font-medium">Single merge + Bulk merge</p>
              <p className="text-gray-600 mt-1">Can merge from ticket detail view and also bulk merge multiple tickets from the ticket list.</p>
            </div>
          </div>
        </div>

        <h4 className="font-semibold text-text-primary mt-6">Merging from Ticket Detail</h4>
        <ol className="list-decimal list-inside space-y-2 ml-4">
          <li>Open the ticket you want to merge (the duplicate)</li>
          <li>
            In the Details panel on the right, click the <strong>&quot;Merge Ticket&quot;</strong> button
          </li>
          <li>Search for the target ticket by number, title, or requester name</li>
          <li>Select the target ticket from the results</li>
          <li>Review the confirmation message and click <strong>&quot;Confirm Merge&quot;</strong></li>
        </ol>

        <h4 className="font-semibold text-text-primary mt-6">Bulk Merging (Admin Only)</h4>
        <ol className="list-decimal list-inside space-y-2 ml-4">
          <li>Select 2 or more tickets using the checkboxes in the ticket list</li>
          <li>
            Click the <strong>&quot;Merge&quot;</strong> button in the bulk action toolbar
          </li>
          <li>Choose which ticket should be the <strong>primary</strong> (the one that stays open)</li>
          <li>Confirm the merge &mdash; all other selected tickets will be merged into the primary</li>
        </ol>

        <h4 className="font-semibold text-text-primary mt-6">What Happens When Tickets Are Merged</h4>
        <ul className="list-disc list-inside space-y-2 ml-4">
          <li>
            All comments from the duplicate ticket are <strong>copied</strong> to the primary ticket,
            each prefixed with the original author and timestamp
          </li>
          <li>
            A reference note is added to both tickets indicating the merge
          </li>
          <li>
            The duplicate ticket is <strong>closed</strong> automatically
          </li>
          <li>
            The merge is recorded in the Activity Log
          </li>
        </ul>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-blue-800">
            <strong>Tip:</strong> The merge search only shows open tickets (not Closed or Resolved)
            to prevent merging into inactive tickets.
          </p>
        </div>

        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-yellow-800">
            <strong>Note:</strong> You cannot merge a ticket that is already closed. If you need to
            merge a closed ticket, reopen it first by changing its status.
          </p>
        </div>
      </div>
    ),
  },
  {
    id: "admin-rbac",
    title: "Admin: Managing Visibility Groups",
    content: (
      <div className="space-y-4">
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <p className="text-sm text-yellow-800">
            <strong>Admin Only:</strong> This section is for administrators who manage
            which groups can share ticket visibility.
          </p>
        </div>

        <h4 className="font-semibold text-text-primary mt-6">How Visibility Groups Work</h4>
        <p>
          The Help Desk uses a SharePoint list called <strong>RBACGroups</strong> to control
          which Entra ID groups are considered for ticket visibility sharing. Only groups
          in this list will allow members to see each other&apos;s tickets.
        </p>

        <h4 className="font-semibold text-text-primary mt-6">Adding a New Visibility Group</h4>
        <ol className="list-decimal list-inside space-y-2 ml-4">
          <li>
            Open the{" "}
            <a
              href="https://skyparksv.sharepoint.com/sites/helpdesk/Lists/RBACGroups"
              target="_blank"
              rel="noopener noreferrer"
              className="text-brand-blue hover:underline"
            >
              RBACGroups SharePoint List
            </a>
          </li>
          <li>Click <strong>+ New</strong> to add a new item</li>
          <li>Fill in the following fields:</li>
        </ol>

        <div className="ml-8 mt-3 space-y-3 bg-gray-50 p-4 rounded-lg">
          <p><strong>Title:</strong> A friendly name for the group (e.g., &quot;Marketing Team&quot;)</p>
          <p><strong>Group ID:</strong> The Entra ID group GUID (find this in Azure Portal → Groups)</p>
          <p><strong>Group Type:</strong> Select <strong>&quot;visibility&quot;</strong> for team ticket sharing</p>
          <p><strong>Is Active:</strong> Set to <strong>Yes</strong> to enable</p>
        </div>

        <h4 className="font-semibold text-text-primary mt-6">Group Types</h4>
        <div className="space-y-3 mt-3">
          <div className="flex items-start gap-3">
            <span className="font-mono text-sm bg-gray-100 px-2 py-0.5 rounded shrink-0">visibility</span>
            <span className="text-sm">Members can see each other&apos;s tickets (for regular users/teams)</span>
          </div>
          <div className="flex items-start gap-3">
            <span className="font-mono text-sm bg-gray-100 px-2 py-0.5 rounded shrink-0">department</span>
            <span className="text-sm">Support staff group - can edit tickets in their department, and tickets assigned to the address the department&apos;s Auto-Assignment rule routes to</span>
          </div>
          <div className="flex items-start gap-3">
            <span className="font-mono text-sm bg-gray-100 px-2 py-0.5 rounded shrink-0">admin</span>
            <span className="text-sm">Full admin access to all tickets</span>
          </div>
        </div>

        <h4 className="font-semibold text-text-primary mt-6">Finding a Group ID</h4>
        <ol className="list-decimal list-inside space-y-2 ml-4">
          <li>Go to <a href="https://portal.azure.com" target="_blank" rel="noopener noreferrer" className="text-brand-blue hover:underline">Azure Portal</a></li>
          <li>Navigate to <strong>Groups</strong></li>
          <li>Search for and select the group</li>
          <li>Copy the <strong>Object ID</strong> (a GUID like &quot;146e05ff-0c79-4bf3-b22f-1777838cf9c1&quot;)</li>
        </ol>

        <h4 className="font-semibold text-text-primary mt-6">When Changes Take Effect</h4>
        <p>
          Changes to the RBACGroups list take effect within <strong>5 minutes</strong> due to caching.
          Users may need to sign out and back in, or wait for the cache to refresh.
        </p>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-blue-800">
            <strong>Important:</strong> Admin and support staff tickets are excluded from
            group-based visibility. If an admin creates a ticket, regular team members
            won&apos;t see it through group sharing (only the admin themselves or other admins/support can see it).
          </p>
        </div>
      </div>
    ),
  },
  {
    id: "admin-locations",
    title: "Adding Locations (Admin)",
    content: (
      <div className="space-y-4">
        <p className="text-text-secondary">
          The <strong>Location</strong> dropdown on the new ticket form can be extended without a code change.
        </p>
        <ol className="list-decimal list-inside space-y-1 text-text-secondary">
          <li>Go to <strong>Settings → Locations</strong> (admins only).</li>
          <li>Type the new location name and click <strong>Add Location</strong>.</li>
          <li>It shows up in the ticket form dropdown, sorted A–Z with the built-in locations ("Other" and "N/A" stay last).</li>
          <li>Use <strong>Remove</strong> to take an added location out of the dropdown. Existing tickets keep their location.</li>
        </ol>
        <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-800">
          Built-in locations are listed on the same tab but can only be changed in code.
        </div>
      </div>
    ),
  },
  {
    id: "notification-optout",
    title: "Notification Opt-Out (Admin)",
    content: (
      <div className="space-y-4">
        <p className="text-text-secondary">
          The <strong>Notification Opt-Out</strong> list lets an admin stop <em>all</em> help desk
          notification email to a specific person <strong>without removing any of their access</strong>.
          It&apos;s the right tool when someone&apos;s notifications come from a role they still need — for
          example a General Manager or Purchaser whose email is driven by group membership.
        </p>

        <h4 className="font-semibold text-text-primary">When to use it</h4>
        <p className="text-text-secondary">
          Use it when a person wants to keep signing in and using the system, but no longer wants the
          email. Because notifications follow a person&apos;s role (GM, Purchaser, etc.), you can&apos;t
          stop the email by editing groups without also taking away their access — this list solves that.
        </p>

        <h4 className="font-semibold text-text-primary">Add someone to the opt-out list</h4>
        <ol className="list-decimal list-inside space-y-2 ml-4 text-text-secondary">
          <li>Go to <strong>Settings → Notification Opt-Out</strong> (admins only).</li>
          <li>Enter the person&apos;s <strong>email address</strong> (name and reason are optional).</li>
          <li>Click <strong>Add Opt-Out</strong>. They stop receiving help desk email within about a minute.</li>
        </ol>

        <h4 className="font-semibold text-text-primary">Pause or remove</h4>
        <ul className="list-disc list-inside space-y-2 ml-4 text-text-secondary">
          <li>The <strong>green toggle</strong> pauses an entry without deleting it — flip it off to let email
            resume temporarily, on again to suppress.</li>
          <li>The <strong>trash icon</strong> removes the entry entirely; that person immediately goes back to
            receiving notifications.</li>
        </ul>

        <h4 className="font-semibold text-text-primary">What gets suppressed</h4>
        <p className="text-text-secondary">
          Every help desk email to that address: approval requests and decisions, purchase-request and
          &quot;ready to order&quot; notices, escalation alerts, comment notifications, status-change emails,
          and assignment emails. Suppression is enforced on the server, so no notification path slips through.
        </p>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-blue-800">
            <strong>Access is never affected.</strong> An opted-out person keeps their exact same sign-in,
            admin rights, and RBAC roles — a GM stays a GM, a Purchaser stays a Purchaser. Only email delivery stops.
          </p>
        </div>

        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-yellow-800">
            <strong>Heads up:</strong> if you opt out a GM or Purchaser, they will no longer be <em>emailed</em>
            approval requests or purchase orders they may be expected to act on. They can still see and act on
            those items directly in the app — just make sure that&apos;s the intent before opting them out.
          </p>
        </div>
      </div>
    ),
  },
  {
    id: "tips",
    title: "Tips & Best Practices",
    content: (
      <div className="space-y-4">
        <h4 className="font-semibold text-text-primary">
          Efficient Ticket Management
        </h4>
        <ul className="list-disc list-inside space-y-2 ml-4">
          <li>
            <strong>Check priority labels:</strong> Look for red URGENT or orange HIGH
            labels in the ticket list to identify elevated priority tickets
          </li>
          <li>
            <strong>Update status promptly:</strong> Change status to &quot;In
            Progress&quot; when you start working on a ticket
          </li>
          <li>
            <strong>Use internal notes:</strong> Document troubleshooting steps
            that shouldn&apos;t be visible to the requester
          </li>
          <li>
            <strong>Check dates:</strong> Pay attention to due dates in the
            Details panel
          </li>
        </ul>

        <h4 className="font-semibold text-text-primary mt-6">
          Submitting Good Tickets
        </h4>
        <ul className="list-disc list-inside space-y-2 ml-4">
          <li>Write a clear, descriptive title</li>
          <li>Include all relevant details in the description</li>
          <li>Select the correct department so it gets routed properly</li>
          <li>Use the appropriate priority level - reserve Urgent for true emergencies</li>
          <li>Include the location if it&apos;s relevant to the issue</li>
        </ul>

        <h4 className="font-semibold text-text-primary mt-6">
          Communication Best Practices
        </h4>
        <ul className="list-disc list-inside space-y-2 ml-4">
          <li>Be clear and concise in your comments</li>
          <li>
            When asking for more information, be specific about what you need
          </li>
          <li>Use internal notes for technical details or team discussions</li>
          <li>
            Update the ticket status when waiting for information (use
            &quot;On Hold&quot;)
          </li>
        </ul>

        <h4 className="font-semibold text-text-primary mt-6">
          Status Workflow
        </h4>
        <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
          <p className="text-sm">Recommended status progression:</p>
          <div className="flex flex-wrap items-center gap-2 mt-2 text-sm">
            <span className="px-2 py-1 rounded bg-blue-500 text-white">New</span>
            <span>→</span>
            <span className="px-2 py-1 rounded bg-green-500 text-white">
              In Progress
            </span>
            <span>→</span>
            <span className="px-2 py-1 rounded bg-yellow-500 text-white">
              On Hold
            </span>
            <span className="text-gray-400">(if waiting)</span>
            <span>→</span>
            <span className="px-2 py-1 rounded bg-emerald-500 text-white">
              Resolved
            </span>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            <span className="px-1.5 py-0.5 rounded bg-slate-500 text-white text-xs">Closed</span>
            {" "}is set automatically when tickets are merged, or by admins via bulk actions.
          </p>
        </div>
      </div>
    ),
  },
  {
    id: "outlook-rules",
    title: "Organizing Help Desk Emails",
    content: (
      <div className="space-y-4">
        <p>
          If you receive Help Desk notification emails and want to keep your inbox organized,
          you can create an Outlook rule to automatically move these emails to a dedicated folder.
        </p>

        <h4 className="font-semibold text-text-primary mt-6">Creating the Folder</h4>
        <ol className="list-decimal list-inside space-y-2 ml-4">
          <li>In Outlook, right-click on <strong>Inbox</strong> in the folder list</li>
          <li>Select <strong>New Folder</strong></li>
          <li>Name it something like &quot;Help Desk&quot; or &quot;Support Tickets&quot;</li>
          <li>Press Enter to create the folder</li>
        </ol>

        <h4 className="font-semibold text-text-primary mt-6">Creating the Rule in Outlook Desktop</h4>
        <ol className="list-decimal list-inside space-y-2 ml-4">
          <li>Go to <strong>File → Manage Rules &amp; Alerts</strong></li>
          <li>Click <strong>New Rule...</strong></li>
          <li>Select <strong>&quot;Apply rule on messages I receive&quot;</strong> and click Next</li>
          <li>
            Check <strong>&quot;with specific words in the subject&quot;</strong>
          </li>
          <li>
            Click <strong>&quot;specific words&quot;</strong> and add: <code className="bg-gray-100 px-1 rounded">[Ticket #</code>
          </li>
          <li>Click <strong>Add</strong>, then <strong>OK</strong>, then <strong>Next</strong></li>
          <li>
            Check <strong>&quot;move it to the specified folder&quot;</strong>
          </li>
          <li>Click <strong>&quot;specified&quot;</strong> and select your Help Desk folder</li>
          <li>Click <strong>Next</strong>, then <strong>Finish</strong></li>
          <li>Click <strong>Apply</strong> and <strong>OK</strong></li>
        </ol>

        <h4 className="font-semibold text-text-primary mt-6">Creating the Rule in Outlook on the Web</h4>
        <ol className="list-decimal list-inside space-y-2 ml-4">
          <li>
            Click the <strong>Settings</strong> gear icon in the top right
          </li>
          <li>Click <strong>View all Outlook settings</strong> at the bottom</li>
          <li>Go to <strong>Mail → Rules</strong></li>
          <li>Click <strong>+ Add new rule</strong></li>
          <li>Name the rule (e.g., &quot;Help Desk Emails&quot;)</li>
          <li>
            Under &quot;Add a condition&quot;, select <strong>Subject includes</strong>
          </li>
          <li>
            Enter: <code className="bg-gray-100 px-1 rounded">[Ticket #</code>
          </li>
          <li>
            Under &quot;Add an action&quot;, select <strong>Move to</strong>
          </li>
          <li>Select your Help Desk folder</li>
          <li>Click <strong>Save</strong></li>
        </ol>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-blue-800">
            <strong>Tip:</strong> All Help Desk emails include the ticket number in the subject line
            (e.g., &quot;[Ticket #123] Your ticket has been updated&quot;). This makes it easy to filter
            them with a single rule.
          </p>
        </div>

        <h4 className="font-semibold text-text-primary mt-6">Alternative: Filter by Sender</h4>
        <p>
          You can also filter by the sender email address if you prefer. Help Desk emails
          come from the system&apos;s notification address. Ask your administrator for the exact
          sender address if you&apos;d like to use this method.
        </p>

        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-yellow-800">
            <strong>Note:</strong> After creating the rule, existing emails won&apos;t be moved automatically.
            You can run the rule manually on existing messages, or just let it organize new emails going forward.
          </p>
        </div>
      </div>
    ),
  },
  {
    id: "teams-notifications",
    title: "Teams Notifications",
    content: (
      <div className="space-y-4">
        <p>
          The Help Desk can automatically post notifications to Microsoft Teams channels
          when certain ticket events occur. This helps teams stay informed about new
          and updated tickets without needing to constantly check the Help Desk.
        </p>

        <h4 className="font-semibold text-text-primary mt-6">What Triggers a Teams Notification?</h4>
        <p>
          Teams notifications are sent for tickets with <strong>Normal, High, or Urgent</strong>{" "}
          priority. Low priority tickets do not trigger Teams notifications.
        </p>

        <div className="space-y-3 mt-3">
          <div className="flex items-start gap-3 p-3 border border-blue-200 bg-blue-50 rounded-lg">
            <span className="px-2 py-1 rounded text-xs font-medium bg-blue-500 text-white shrink-0">
              New Ticket
            </span>
            <div className="text-sm">
              <p className="font-medium">When a new ticket is created</p>
              <p className="text-gray-600">
                Posts a card with ticket ID, title, priority, category, department,
                requester, location, and description preview.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 p-3 border border-gray-200 rounded-lg">
            <span className="px-2 py-1 rounded text-xs font-medium bg-gray-500 text-white shrink-0">
              Status Change
            </span>
            <div className="text-sm">
              <p className="font-medium">When a ticket status is updated</p>
              <p className="text-gray-600">
                Shows the old status → new status transition and who made the change.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 p-3 border border-orange-200 bg-orange-50 rounded-lg">
            <span className="px-2 py-1 rounded text-xs font-medium bg-orange-500 text-white shrink-0">
              Priority Escalation
            </span>
            <div className="text-sm">
              <p className="font-medium">When priority is increased</p>
              <p className="text-gray-600">
                Posts an attention-grabbing card when priority is escalated (e.g., Normal → High).
                De-escalations do not trigger notifications.
              </p>
            </div>
          </div>
        </div>

        <h4 className="font-semibold text-text-primary mt-6">Department-Specific Channels</h4>
        <p>
          Each department (Tech, Operations, HR, etc.) can have its own dedicated Teams channel.
          Notifications are routed to the appropriate channel based on the ticket&apos;s department.
        </p>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-blue-800">
            <strong>Note:</strong> If your department doesn&apos;t have a Teams channel configured,
            no notification will be sent. Contact your administrator to set up Teams integration
            for your department.
          </p>
        </div>

        <h4 className="font-semibold text-text-primary mt-6">What the Card Shows</h4>
        <p>
          Notification cards are deliberately compact so a busy channel stays readable — everything
          you need to decide whether to pick the ticket up fits in four lines:
        </p>
        <ul className="list-disc list-inside space-y-2 ml-4 mt-3">
          <li>
            <strong>Headline</strong> — ticket number, priority, category and time. High and Urgent
            tickets are bolded and colored (orange / red) so they stand out while scrolling.
          </li>
          <li>
            <strong>Title</strong> — the ticket subject, in bold.
          </li>
          <li>
            <strong>Details line</strong> — department path, location, requester, who it&apos;s
            assigned to (or a <strong>⚠️ Unassigned</strong> flag), and the due date if one is set.
          </li>
          <li>
            <strong>Description</strong> — the first few lines of what the requester wrote.
          </li>
        </ul>
        <p className="mt-3">
          Status change and escalation cards use the same shape, with the transition
          (for example <em>New → 🔄 In Progress</em>) on the headline and the person who made the
          change at the end of the details line.
        </p>

        <h4 className="font-semibold text-text-primary mt-6">Card Buttons</h4>
        <ul className="list-disc list-inside space-y-2 ml-4 mt-3">
          <li>
            <strong>Open Ticket</strong> — opens the ticket in the Help Desk.
          </li>
          <li>
            <strong>Email</strong> — starts an email to the requester with the ticket number and
            title already in the subject line.
          </li>
          <li>
            <strong>Chat</strong> — opens a Teams chat with the requester.
          </li>
        </ul>
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-blue-800">
            <strong>Tip:</strong> Email and Chat only appear when the Help Desk knows the
            requester&apos;s email address. Tickets filed from a shared kiosk without an email show
            the Open Ticket button alone.
          </p>
        </div>

        <h4 className="font-semibold text-text-primary mt-6">Minimum Priority Threshold</h4>
        <p>
          Each Teams channel can be configured with a minimum priority threshold. For example,
          a channel might only receive notifications for High and Urgent tickets, ignoring
          Normal priority. This helps reduce noise in channels that only need to see critical issues.
        </p>

        <h4 className="font-semibold text-text-primary mt-6">Purchase Request Notifications</h4>
        <p>
          Purchase request tickets do <strong>not</strong> trigger a Teams notification when first
          created. Instead, the Teams notification is sent <strong>after</strong> a GM or
          administrator approves the purchase request. This prevents premature notifications
          for requests that may be denied.
        </p>

        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-yellow-800">
            <strong>Important:</strong> Teams notifications are &quot;fire-and-forget&quot; - if a
            notification fails to post (e.g., due to network issues), it won&apos;t block the
            ticket operation. The ticket will still be created or updated successfully.
          </p>
        </div>
      </div>
    ),
  },
  {
    id: "admin-deployment",
    title: "Admin: Deployment & Environment Setup",
    content: (
      <div className="space-y-4">
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <p className="text-sm text-yellow-800">
            <strong>Admin Only:</strong> This section covers deployment configuration
            for administrators setting up or maintaining the Help Desk application.
          </p>
        </div>

        <p>
          The Help Desk uses Azure Static Web Apps with GitHub Actions for deployment.
          Environment variables are configured in two places depending on when they&apos;re needed.
        </p>

        <h4 className="font-semibold text-text-primary mt-6">Build-Time vs Runtime Variables</h4>
        <div className="space-y-3 mt-3">
          <div className="p-3 border border-blue-200 bg-blue-50 rounded-lg">
            <p className="font-medium">Build-Time (NEXT_PUBLIC_*)</p>
            <p className="text-sm text-gray-600 mt-1">
              Variables starting with <code className="bg-blue-100 px-1 rounded">NEXT_PUBLIC_</code> are
              baked into the app at build time. These must be configured in <strong>GitHub Actions</strong>.
            </p>
          </div>
          <div className="p-3 border border-gray-200 rounded-lg">
            <p className="font-medium">Runtime</p>
            <p className="text-sm text-gray-600 mt-1">
              Server-side variables can be configured in Azure Portal, but this app uses static export
              so most configuration is build-time.
            </p>
          </div>
        </div>

        <h4 className="font-semibold text-text-primary mt-6">Configuring GitHub Secrets</h4>
        <p>
          Sensitive values (API keys, function URLs) should be stored as GitHub repository secrets:
        </p>
        <ol className="list-decimal list-inside space-y-2 ml-4 mt-3">
          <li>Go to your GitHub repository</li>
          <li>Navigate to <strong>Settings → Secrets and variables → Actions</strong></li>
          <li>Click <strong>New repository secret</strong></li>
          <li>Add each secret with its name and value</li>
        </ol>

        <h4 className="font-semibold text-text-primary mt-6">Required GitHub Secrets</h4>
        <div className="overflow-x-auto mt-3">
          <table className="min-w-full text-sm border border-gray-200 rounded-lg">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-2 text-left font-medium">Secret Name</th>
                <th className="px-4 py-2 text-left font-medium">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              <tr>
                <td className="px-4 py-2 font-mono text-xs">AZURE_STATIC_WEB_APPS_API_TOKEN_*</td>
                <td className="px-4 py-2">Auto-generated deployment token</td>
              </tr>
              <tr>
                <td className="px-4 py-2 font-mono text-xs">NEXT_PUBLIC_COMMENTS_LIST_ID</td>
                <td className="px-4 py-2">SharePoint Comments list GUID</td>
              </tr>
              <tr>
                <td className="px-4 py-2 font-mono text-xs">NEXT_PUBLIC_EMAIL_FUNCTION_URL</td>
                <td className="px-4 py-2">Azure Function URL for sending emails (includes API key)</td>
              </tr>
              <tr>
                <td className="px-4 py-2 font-mono text-xs">NEXT_PUBLIC_ESCALATION_FUNCTION_URL</td>
                <td className="px-4 py-2">Azure Function URL for escalation checks (includes API key)</td>
              </tr>
            </tbody>
          </table>
        </div>

        <h4 className="font-semibold text-text-primary mt-6">GitHub Actions Workflow</h4>
        <p>
          The workflow file is located at <code className="bg-gray-100 px-1 rounded">.github/workflows/azure-static-web-apps-*.yml</code>.
          Non-sensitive environment variables are configured directly in this file:
        </p>
        <div className="bg-gray-900 text-green-400 p-3 rounded-lg font-mono text-xs mt-3 overflow-x-auto">
          <pre>{`env:
  NEXT_PUBLIC_CLIENT_ID: "your-client-id"
  NEXT_PUBLIC_TENANT_ID: "your-tenant-id"
  NEXT_PUBLIC_SHAREPOINT_SITE_ID: "site-id"
  NEXT_PUBLIC_TICKETS_LIST_ID: "list-guid"
  NEXT_PUBLIC_AUTO_ASSIGN_LIST_ID: "list-guid"
  NEXT_PUBLIC_ESCALATION_LIST_ID: "list-guid"
  NEXT_PUBLIC_ACTIVITY_LOG_LIST_ID: "list-guid"
  # Secrets referenced like this:
  NEXT_PUBLIC_EMAIL_FUNCTION_URL: \${{ secrets.NEXT_PUBLIC_EMAIL_FUNCTION_URL }}`}</pre>
        </div>

        <h4 className="font-semibold text-text-primary mt-6">Adding a New SharePoint List</h4>
        <p>When you create a new SharePoint list through the app (e.g., AutoAssign Rules, Escalation Rules):</p>
        <ol className="list-decimal list-inside space-y-2 ml-4 mt-3">
          <li>Note the list ID shown after creation</li>
          <li>Add the environment variable to your local <code className="bg-gray-100 px-1 rounded">.env.local</code></li>
          <li>Add the same variable to the GitHub Actions workflow file</li>
          <li>Commit and push to trigger a rebuild</li>
        </ol>

        <h4 className="font-semibold text-text-primary mt-6">Finding SharePoint List IDs</h4>
        <p>To find an existing list&apos;s ID:</p>
        <ol className="list-decimal list-inside space-y-2 ml-4 mt-3">
          <li>Go to your SharePoint site → Site Contents</li>
          <li>Click on the list</li>
          <li>Click the gear icon → <strong>List Settings</strong></li>
          <li>Look at the URL - find <code className="bg-gray-100 px-1 rounded">List=%7B...%7D</code></li>
          <li>The GUID is between the encoded braces (decode %7B as {"{"} and %7D as {"}"})</li>
        </ol>

        <h4 className="font-semibold text-text-primary mt-6">Triggering a Rebuild</h4>
        <p>
          After changing environment variables, you must trigger a new build for changes to take effect:
        </p>
        <div className="bg-gray-900 text-green-400 p-3 rounded-lg font-mono text-sm mt-3">
          git commit --allow-empty -m &quot;Trigger rebuild&quot; &amp;&amp; git push
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-blue-800">
            <strong>Tip:</strong> For a complete deployment guide including Azure AD setup,
            SharePoint configuration, and Azure Functions, see the{" "}
            <code className="bg-blue-100 px-1 rounded">DEPLOYMENT.md</code> file in the repository.
          </p>
        </div>

        <h4 className="font-semibold text-text-primary mt-6">Connecting Another System to the Help Desk</h4>
        <p>
          If you want a monitoring tool, script, or automation to file tickets, post
          comments, or close tickets on its own, everything it needs is documented in{" "}
          <code className="bg-gray-100 px-1 rounded">docs/INTEGRATION.md</code> in the
          repository — every endpoint, the keys each one requires, the SharePoint
          columns, and the limits. <code className="bg-gray-100 px-1 rounded">docs/openapi.yaml</code>{" "}
          is the same information in machine-readable form.
        </p>
        <ul className="list-disc list-inside space-y-2 ml-4 mt-3">
          <li>
            <strong>Uptime Kuma</strong> needs no custom script — point a Webhook
            notification at the ticket-intake endpoint and it handles the rest
            (see <em>Automatic Monitoring Tickets</em> above)
          </li>
          <li>
            <strong>Headless agents and cron jobs</strong> should use the command-line
            tool in <code className="bg-gray-100 px-1 rounded">tools/helpdesk-agent/</code>{" "}
            rather than writing to SharePoint directly — writing directly skips the
            email notifications and the activity log
          </li>
        </ul>

        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-yellow-800">
            <strong>Note:</strong> Ticket creation and the agent API use{" "}
            <strong>different keys</strong>. Reading, commenting, and changing status use
            the agent key; creating a ticket uses an Azure Functions host key. The
            integration guide explains which is which.
          </p>
        </div>
      </div>
    ),
  },
  {
    id: "admin-teams-config",
    title: "Admin: Teams Channel Configuration",
    content: (
      <div className="space-y-4">
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <p className="text-sm text-yellow-800">
            <strong>Admin Only:</strong> This section is for administrators who configure
            Teams channel mappings.
          </p>
        </div>

        <p>
          Teams notifications are configured through a SharePoint list called{" "}
          <strong>TeamsChannels</strong>. Each item in the list maps a department to a
          specific Teams channel.
        </p>

        <h4 className="font-semibold text-text-primary mt-6">SharePoint List Structure</h4>
        <div className="overflow-x-auto mt-3">
          <table className="min-w-full text-sm border border-gray-200 rounded-lg">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-2 text-left font-medium">Column</th>
                <th className="px-4 py-2 text-left font-medium">Type</th>
                <th className="px-4 py-2 text-left font-medium">Description</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              <tr>
                <td className="px-4 py-2 font-mono text-xs">Title</td>
                <td className="px-4 py-2">Text</td>
                <td className="px-4 py-2">Friendly name (e.g., &quot;Tech Support Channel&quot;)</td>
              </tr>
              <tr>
                <td className="px-4 py-2 font-mono text-xs">Department</td>
                <td className="px-4 py-2">Text</td>
                <td className="px-4 py-2">Must match ticket problemType exactly (Tech, Operations, HR)</td>
              </tr>
              <tr>
                <td className="px-4 py-2 font-mono text-xs">TeamId</td>
                <td className="px-4 py-2">Text</td>
                <td className="px-4 py-2">Microsoft Teams Team ID (GUID)</td>
              </tr>
              <tr>
                <td className="px-4 py-2 font-mono text-xs">ChannelId</td>
                <td className="px-4 py-2">Text</td>
                <td className="px-4 py-2">Channel ID (format: 19:xxx@thread.tacv2)</td>
              </tr>
              <tr>
                <td className="px-4 py-2 font-mono text-xs">IsActive</td>
                <td className="px-4 py-2">Yes/No</td>
                <td className="px-4 py-2">Enable or disable notifications for this channel</td>
              </tr>
              <tr>
                <td className="px-4 py-2 font-mono text-xs">MinPriority</td>
                <td className="px-4 py-2">Choice</td>
                <td className="px-4 py-2">Minimum priority to notify (Low, Normal, High, Urgent)</td>
              </tr>
            </tbody>
          </table>
        </div>

        <h4 className="font-semibold text-text-primary mt-6">Finding Team and Channel IDs</h4>
        <ol className="list-decimal list-inside space-y-2 ml-4">
          <li>Open Microsoft Teams and navigate to the team and channel</li>
          <li>Click the three dots (...) next to the channel name</li>
          <li>Select &quot;Get link to channel&quot;</li>
          <li>The link contains both IDs in encoded format</li>
          <li>
            Alternatively, use the{" "}
            <a
              href="https://developer.microsoft.com/en-us/graph/graph-explorer"
              target="_blank"
              rel="noopener noreferrer"
              className="text-brand-blue hover:underline"
            >
              Microsoft Graph Explorer
            </a>{" "}
            to query your teams and channels
          </li>
        </ol>

        <div className="bg-red-50 border border-red-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-red-800 font-semibold">⚠️ Critical: Decode URL-Encoded Channel IDs</p>
          <p className="text-sm text-red-700 mt-2">
            When copying the ChannelId from a Teams link, you <strong>must decode</strong> URL-encoded characters
            or notifications will go to the wrong channel:
          </p>
          <ul className="list-disc list-inside text-sm text-red-700 mt-2 ml-2">
            <li><code className="bg-red-100 px-1 rounded">%3A</code> → <code className="bg-red-100 px-1 rounded">:</code> (colon)</li>
            <li><code className="bg-red-100 px-1 rounded">%40</code> → <code className="bg-red-100 px-1 rounded">@</code> (at sign)</li>
          </ul>
          <div className="mt-3 text-sm text-red-700">
            <strong>Example:</strong>
            <div className="font-mono text-xs mt-1 bg-red-100 p-2 rounded">
              ❌ Wrong: 19%3A1234abcd5678%40thread.tacv2<br />
              ✅ Correct: 19:1234abcd5678@thread.tacv2
            </div>
          </div>
        </div>

        <h4 className="font-semibold text-text-primary mt-6">Azure AD Permissions</h4>
        <p>
          The Help Desk app registration requires the <strong>ChannelMessage.Send</strong>{" "}
          delegated permission to post messages to Teams channels.
        </p>
        <ol className="list-decimal list-inside space-y-2 ml-4 mt-3">
          <li>Go to Azure Portal → App Registrations → Your App</li>
          <li>Navigate to API Permissions</li>
          <li>Add <strong>Microsoft Graph → Delegated → ChannelMessage.Send</strong></li>
          <li>Grant admin consent for the organization</li>
        </ol>

        <h4 className="font-semibold text-text-primary mt-6">Environment Variables</h4>
        <p>
          Set the following environment variables to configure Teams notifications:
        </p>
        <div className="bg-gray-900 text-green-400 p-3 rounded-lg font-mono text-sm mt-3 space-y-2">
          <div># Enable Teams notifications (disabled by default)</div>
          <div>NEXT_PUBLIC_TEAMS_NOTIFICATIONS_ENABLED=true</div>
          <div></div>
          <div># Only notify for tickets created on/after this date (YYYY-MM-DD)</div>
          <div># Prevents notification floods for migrated/old tickets</div>
          <div>NEXT_PUBLIC_TEAMS_NOTIFICATIONS_START_DATE=2026-01-23</div>
          <div></div>
          <div># SharePoint list ID for channel configuration</div>
          <div>NEXT_PUBLIC_TEAMS_CHANNELS_LIST_ID=your-list-guid-here</div>
        </div>

        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-yellow-800">
            <strong>Important:</strong> Teams notifications are <strong>disabled by default</strong>.
            You must set <code className="bg-yellow-100 px-1 rounded">NEXT_PUBLIC_TEAMS_NOTIFICATIONS_ENABLED=true</code>{" "}
            to enable them. This prevents accidental notification floods during setup or migration.
          </p>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-blue-800">
            <strong>Tip:</strong> Use the <code className="bg-blue-100 px-1 rounded">NEXT_PUBLIC_TEAMS_NOTIFICATIONS_START_DATE</code>{" "}
            variable to prevent notifications for old or migrated tickets. Set it to today&apos;s date
            when you&apos;re ready to go live, and only tickets created from that point forward will
            trigger Teams notifications.
          </p>
        </div>

        <h4 className="font-semibold text-text-primary mt-6">Testing</h4>
        <ol className="list-decimal list-inside space-y-2 ml-4">
          <li>Create a TeamsChannels list item for a test department</li>
          <li>Set IsActive to Yes and MinPriority to Normal</li>
          <li>Create a Normal priority ticket in that department</li>
          <li>Verify the notification appears in the Teams channel</li>
          <li>Create a Low priority ticket - it should NOT post to Teams</li>
        </ol>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-blue-800">
            <strong>Tip:</strong> Configuration changes are cached for 5 minutes.
            After updating the SharePoint list, wait a few minutes for the cache
            to refresh, or sign out and back in.
          </p>
        </div>
      </div>
    ),
  },
  {
    id: "purchase-requests",
    title: "Purchase Requests",
    content: (
      <div className="space-y-4">
        <p>
          A purchase request lets you request one or more items to buy. It follows a
          dedicated workflow — <strong>General Manager approval → purchasing → inventory
          receiving</strong> — separate from regular support tickets.
        </p>

        <h4 className="font-semibold text-text-primary mt-6">
          How to Make a Purchase Request
        </h4>
        <p>
          Purchase requests have their own dedicated form (the <strong>/purchase</strong> page),
          separate from regular tickets, and must be approved by a General Manager before
          purchasing can order them.
        </p>
        <ol className="list-decimal list-inside space-y-2 ml-4">
          <li>Click <strong>+ New</strong> in the header and choose <strong>New Purchase Request</strong> (or go to <strong>/purchase</strong>).</li>
          <li>Add a title, your item(s) — each needs a name or an http(s) link, a quantity, and an estimated cost — and a justification (a project/budget code is optional).</li>
          <li>Click <strong>Submit for Approval</strong> — the General Managers are emailed with one-click approve / deny / request-changes links, and can also decide inside the app.</li>
        </ol>
        <div className="rounded-lg bg-yellow-50 border border-yellow-200 p-3 text-sm">
          <strong>Approvers:</strong> tapping <strong>Approve</strong> in the email records the decision
          for you — just wait for the green <strong>✓ Approved</strong> confirmation before closing the
          page. If it doesn&apos;t confirm, the request is still pending and the purchasers won&apos;t
          see it, so tap <strong>Try again</strong> or open the request in the app.
        </div>
        <p>
          Already have a ticket for it? Open the ticket and use{" "}
          <strong>Convert to Purchase Request</strong> in the details panel — the new request is
          prefilled from the ticket, and the ticket is resolved and linked to it.
        </p>

        <h4 className="font-semibold text-text-primary mt-6">
          Adding Multiple Items
        </h4>
        <p>
          You can include multiple products in a single purchase request. Each
          item has its own row of fields:
        </p>
        <ul className="list-disc list-inside space-y-2 ml-4 mt-3">
          <li>
            <strong>Item Name</strong>: A short description of the item (e.g.,{" "}
            &quot;Motorola CP200d&quot;)
          </li>
          <li>
            <strong>Link / URL</strong>: A product page or supplier link —
            paste the URL here if you have one
          </li>
          <li>
            <strong>Quantity</strong>: How many of this item you need
          </li>
          <li>
            <strong>Estimated Cost Per Item</strong>: The approximate price of
            one unit
          </li>
        </ul>
        <p className="mt-3">
          Click <strong>&quot;+ Add Another Item&quot;</strong> to add more rows.
          The estimated total updates automatically as you type.
        </p>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-2">
          <p className="text-sm text-blue-800">
            <strong>Tip:</strong> Each item needs at least an Item Name{" "}
            <em>or</em> a URL — both together is fine, but one is required.
            Providing both makes it easier for the purchasing team to identify
            and order the correct product.
          </p>
        </div>

        <h4 className="font-semibold text-text-primary mt-6">
          Shared Purchase Fields
        </h4>
        <p>
          These fields apply to the entire purchase request, not to individual
          items:
        </p>
        <div className="ml-4 mt-3 space-y-3">
          <p>
            <strong>Justification</strong> (required): Explain why this
            purchase is needed. This covers all items in the request.
          </p>
          <p>
            <strong>Project</strong> (optional): Tag the request to a project
            name. This applies to all items in the request.
          </p>
        </div>

        <h4 className="font-semibold text-text-primary mt-6">
          Purchase Request Workflow
        </h4>
        <p>
          Purchase requests follow a multi-step workflow. Each step sends email
          notifications to the relevant parties:
        </p>
        <div className="space-y-3 mt-3">
          <div className="p-3 border border-gray-200 rounded-lg">
            <p className="font-medium">1. Employee Submits Request</p>
            <p className="text-sm text-gray-600 mt-1">
              The employee creates a purchase request ticket with one or more
              items, quantities, cost estimates, and a justification. The
              General Manager is notified.
            </p>
          </div>
          <div className="p-3 border border-gray-200 rounded-lg">
            <p className="font-medium">2. General Manager Reviews</p>
            <p className="text-sm text-gray-600 mt-1">
              The approval banner appears at the <strong>top of the ticket
              page</strong>, above the conversation thread. It shows a summary
              of all requested items and their estimated totals so the GM can
              review everything at a glance. The GM can take one of the
              following actions:
            </p>
            <ul className="list-disc list-inside space-y-2 ml-4 mt-2 text-sm text-gray-600">
              <li>
                <strong>Approve:</strong> Approves all items and sends the
                request to the purchasing team
              </li>
              <li>
                <strong>Deny:</strong> Rejects the request with a reason
              </li>
              <li>
                <strong>Approve with Changes:</strong> Shows a checklist of all
                items — the GM can untick individual items to remove them from
                the order. The approval notes auto-fill to explain what was
                removed. Only the ticked items proceed to purchasing.
              </li>
              <li>
                <strong>Approve &amp; Order (+Order):</strong> Approves and
                records order details immediately — the GM fills in a vendor
                name and order number per item. A{" "}
                <strong>&quot;Same as above&quot;</strong> checkbox on each row
                copies the previous row&apos;s vendor and order number, which
                saves time when multiple items come from the same supplier.
              </li>
            </ul>
          </div>
          <div className="p-3 border border-gray-200 rounded-lg">
            <p className="font-medium">3. Purchaser Places Order</p>
            <p className="text-sm text-gray-600 mt-1">
              The purchasing team places the order and records the vendor name,
              order confirmation number, actual cost, and expected delivery
              date. The inventory team is notified.
            </p>
          </div>
          <div className="p-3 border border-gray-200 rounded-lg">
            <p className="font-medium">4. Inventory Confirms Receipt</p>
            <p className="text-sm text-gray-600 mt-1">
              The inventory team confirms that the item(s) have been received,
              recording the received date and any notes about condition or
              discrepancies. The original requester is notified.
            </p>
          </div>
        </div>

        <h4 className="font-semibold text-text-primary mt-6">Editing &amp; Resubmitting</h4>
        <p>
          If the approver chooses <strong>Request Changes</strong>, the request comes back to
          you: open it and click <strong>Edit</strong>, make your changes, then either{" "}
          <strong>Save &amp; Resubmit for Approval</strong> (re-enters the approval queue and
          re-emails the approvers) or <strong>Save without Resubmitting</strong> to keep revising.
          If the approval email didn&apos;t go out, use <strong>Re-send approval request</strong>{" "}
          on the request page.
        </p>
        <p>
          Before a request is approved, the <strong>requester</strong> (or an admin) can edit it.{" "}
          <strong>Once it has been approved</strong>, the requester is locked out — only an{" "}
          <strong>admin/GM (approver)</strong> or a <strong>purchaser</strong> can edit an approved
          request, and doing so just saves the changes (it does <em>not</em> re-enter the approval
          queue).
        </p>
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-2">
          <p className="text-sm text-yellow-800">
            <strong>Reason required after ordering:</strong> once a request is{" "}
            <strong>Ordered</strong>, <strong>Purchased</strong>, or <strong>Received</strong>,
            editing it requires a <strong>reason</strong>. The reason is recorded on the
            request&apos;s message thread and emailed to everyone involved (requester, approver,
            purchaser, and inventory).
          </p>
        </div>

        <h4 className="font-semibold text-text-primary mt-6">Cancelling a Request</h4>
        <p>
          The <strong>requester</strong>, an <strong>admin/GM</strong>, or a{" "}
          <strong>purchaser</strong> can <strong>cancel</strong> a request at any live stage using{" "}
          <strong>Cancel request</strong> on the request page. Cancelling marks it{" "}
          <strong>Cancelled</strong> (a terminal status) and removes it from the order and receiving
          queues. A <strong>reason is required</strong> if the request has already been ordered
          (Ordered/Purchased/Received) and optional before that; everyone involved is notified.
          Already-<strong>Denied</strong> or already-<strong>Cancelled</strong> requests can&apos;t
          be cancelled or edited.
        </p>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-blue-800">
            <strong>Visibility:</strong> A purchase request is visible to admins, purchasers,
            inventory, and its creator/requester. Approved requests flow into the same{" "}
            <strong>Order Queue</strong> (/orders) and <strong>Receiving Queue</strong> (/receiving)
            regardless of how they were started.
          </p>
        </div>

        <p className="text-sm text-text-secondary">
          If the &quot;New Purchase Request&quot; option doesn&apos;t appear in the + New menu, the
          PurchaseRequests list hasn&apos;t been configured yet — ask an administrator.
        </p>
      </div>
    ),
  },
  {
    id: "purchase-queue",
    title: "Purchase Queue (Purchasers)",
    content: (
      <div className="space-y-4">
        <p>
          The Purchase Queue shows approved purchase requests that are waiting to be
          ordered. This view is primarily used by the purchasing team to manage and
          fulfill approved requests.
        </p>

        <div className="rounded-lg bg-blue-50 border border-blue-200 p-3 text-sm">
          <strong>You&apos;re emailed the moment something is ready to order.</strong> Every
          purchaser gets a <strong>&quot;Purchase Approved — Ready to Order&quot;</strong> email
          when a GM approves a request, whether they approved it inside the app or with the
          one-click buttons in their email. <strong>Approve with Changes</strong> notifies you
          too — check the approver&apos;s notes, since some items may have been removed.
          <strong> Approve &amp; Ordered</strong> does not, because the GM already placed that
          order themselves.
        </div>

        <div className="rounded-lg bg-yellow-50 border border-yellow-200 p-3 text-sm">
          <strong>Not getting these?</strong> You need to be a member of a group marked as{" "}
          <strong>purchaser</strong> in Settings → RBAC Groups — that same membership is what
          shows you this queue. Also check you&apos;re not on the Notification Opt-Out list,
          which silences help desk email without touching your access.
        </div>

        <h4 className="font-semibold text-text-primary mt-6">
          Viewing the Purchase Queue
        </h4>
        <ol className="list-decimal list-inside space-y-2 ml-4">
          <li>
            In the ticket list, click the <strong>&quot;Purchase Queue&quot;</strong>{" "}
            preset view button
          </li>
          <li>
            The list will filter to show only approved purchase requests that have
            not yet been ordered
          </li>
          <li>
            Click on a purchase request ticket to see the full purchase details in
            the right panel
          </li>
        </ol>

        <h4 className="font-semibold text-text-primary mt-6">
          Marking a Purchase as Ordered
        </h4>
        <p>
          When you have placed the order for a purchase request, record the order
          details:
        </p>
        <ol className="list-decimal list-inside space-y-2 ml-4 mt-3">
          <li>Open the purchase request ticket from the Purchase Queue</li>
          <li>
            In the right panel, click <strong>&quot;Mark as Purchased&quot;</strong>
          </li>
          <li>Fill in the required order details:</li>
        </ol>

        <div className="ml-8 mt-3 space-y-3">
          <p>
            <strong>Vendor Name</strong> (required): The supplier or vendor where the
            order was placed
          </p>
          <p>
            <strong>Order Confirmation Number</strong> (required): The order or
            confirmation number from the vendor
          </p>
          <p>
            <strong>Actual Cost</strong> (required): The actual total cost of the
            order
          </p>
          <p>
            <strong>Expected Delivery Date</strong> (required): When the order is
            expected to arrive
          </p>
          <p>
            <strong>Notes</strong> (optional): Any additional information about the
            order
          </p>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-blue-800">
            <strong>Tip:</strong> Once marked as purchased, the inventory team is
            automatically notified via email so they can prepare to receive the order.
          </p>
        </div>
      </div>
    ),
  },
  {
    id: "receiving-orders",
    title: "Receiving Orders (Inventory)",
    content: (
      <div className="space-y-4">
        <p>
          The Incoming Orders view shows purchased items that are waiting to be
          received. This view is used by the inventory team to track and confirm
          delivery of ordered items.
        </p>

        <h4 className="font-semibold text-text-primary mt-6">
          Viewing Incoming Orders
        </h4>
        <ol className="list-decimal list-inside space-y-2 ml-4">
          <li>
            In the ticket list, click the <strong>&quot;Incoming Orders&quot;</strong>{" "}
            preset view button
          </li>
          <li>
            The list will filter to show only purchased items that have not yet been
            received
          </li>
          <li>
            Click on a ticket to see the full purchase and order details in the
            right panel
          </li>
        </ol>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-blue-800">
            <strong>Adjust expected delivery:</strong> In the{" "}
            <strong>Awaiting Receipt</strong> tab, the <strong>Delivery</strong>{" "}
            column is editable — pick a new date to update an item&apos;s expected
            delivery and it saves automatically. Any Inventory team member can do
            this (you can also change it on the purchase request&apos;s detail page).
            Keeping delivery dates accurate is what drives the receiving reminders.
          </p>
        </div>

        <h4 className="font-semibold text-text-primary mt-6">
          Confirming Receipt of an Order
        </h4>
        <p>
          When an ordered item arrives, confirm its receipt:
        </p>
        <ol className="list-decimal list-inside space-y-2 ml-4 mt-3">
          <li>Open the ticket from the Incoming Orders view</li>
          <li>
            Review the purchase and order details (vendor, confirmation number,
            expected delivery date)
          </li>
          <li>
            Click <strong>&quot;Mark as Received&quot;</strong> in the right panel
          </li>
          <li>Fill in the receipt details:</li>
        </ol>

        <div className="ml-8 mt-3 space-y-3">
          <p>
            <strong>Received Date</strong> (defaults to today): The date the item was
            received
          </p>
          <p>
            <strong>Notes</strong> (optional): Any notes about condition,
            discrepancies, or other observations
          </p>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-blue-800">
            <strong>Tip:</strong> Once marked as received, the original requester is
            automatically notified via email that their purchase has arrived.
          </p>
        </div>

        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-yellow-800">
            <strong>Note:</strong> Use the Notes field to document any issues with the
            delivery, such as damaged items, incorrect quantities, or other
            discrepancies. This creates a record for follow-up if needed.
          </p>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-blue-800">
            <strong>Daily reminder:</strong> Each morning the help desk emails an{" "}
            <strong>&quot;Items Awaiting Receipt&quot;</strong> digest of anything
            still waiting to be checked in. It is sent to the shared{" "}
            <strong>Inventory</strong> group address, so the whole inventory team is
            covered. To keep it out of your personal inbox while keeping your access
            and the Receiving queue, <strong>unsubscribe</strong> from the Inventory
            group in Outlook (open the group → <strong>•••</strong> →{" "}
            <strong>Unsubscribe</strong>). You stay a member — you just stop getting
            the group&apos;s mail in your inbox.
          </p>
        </div>
      </div>
    ),
  },
  {
    id: "recurring-order-sheets",
    title: "Recurring Order Sheets",
    content: (
      <div className="space-y-4">
        <p>
          Departments that reorder the same supplies every week (janitorial, office,
          food &amp; beverage, and so on) can order from a shared{" "}
          <strong>Order Sheet</strong> instead of filling out a purchase request by
          hand.
        </p>

        <h4 className="font-semibold text-text-primary mt-6">
          Placing a recurring order
        </h4>
        <ol className="list-decimal list-inside space-y-2 ml-4">
          <li>
            Go to <strong>Purchase</strong> and click{" "}
            <strong>&quot;+ Order Sheet&quot;</strong>.
          </li>
          <li>
            The list opens filtered to <strong>your department</strong> (plus shared
            items). Switch the department, category, or vendor filters, or search, to
            order other things.
          </li>
          <li>
            Type the quantity you need next to each item. Only items with a quantity
            are ordered.
          </li>
          <li>
            When you enter a quantity, a small hint shows the{" "}
            <strong>last time that item was ordered</strong> and how many — a quick
            guide for how much to reorder.
          </li>
          <li>
            Click <strong>Submit Order</strong>. It goes to a General Manager for
            approval.
          </li>
        </ol>
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-blue-800">
            <strong>Tip:</strong> Order sheets are quiet — they don&apos;t send an
            approval email. Approvers and purchasers see them via a badge, and a
            reminder digest goes out only if an order sits unhandled for more than a
            few days.
          </p>
        </div>

        <h4 className="font-semibold text-text-primary mt-6">
          Ordering by vendor (purchasers)
        </h4>
        <p>
          The Order Queue groups approved items by <strong>vendor / store</strong> by
          default and shows each item&apos;s <strong>SKU</strong> and department, so
          you can order everything from one supplier together.
        </p>

        <h4 className="font-semibold text-text-primary mt-6">
          Managing the catalog (admins &amp; purchasers)
        </h4>
        <ol className="list-decimal list-inside space-y-2 ml-4">
          <li>
            From <strong>Purchase</strong>, click{" "}
            <strong>&quot;Manage catalog&quot;</strong>.
          </li>
          <li>
            Add, edit, price, or retire items. Set each item&apos;s department,
            category, vendor, SKU, size, and unit price.
          </li>
          <li>
            Deactivate items to remove them from order sheets without losing order
            history; reactivate them anytime.
          </li>
        </ol>

        <h4 className="font-semibold text-text-primary mt-6">
          Messages on a request
        </h4>
        <p>
          Every purchase request has a <strong>Messages</strong> section at the
          bottom. A purchaser can ask the requester and approver a question (for
          example, &quot;out of stock — OK to substitute?&quot;), and everyone on the
          request is emailed so they can read and answer.
        </p>
      </div>
    ),
  },
  {
    id: "request-visibility",
    title: "Request Visibility by Job Title",
    content: (
      <div className="space-y-4">
        <p>
          By default, pending Request tickets (awaiting GM approval) are hidden from
          support staff and regular users. The <strong>Request Visibility</strong> feature
          allows certain users — identified by keywords in their job title — to see and
          comment on these pending requests before they are approved.
        </p>

        <h4 className="font-semibold text-text-primary mt-6">How It Works</h4>
        <ol className="list-decimal list-inside space-y-2 ml-4">
          <li>
            An administrator configures visibility keywords in{" "}
            <strong>Settings &rarr; Request Visibility</strong> (e.g., &quot;manager&quot;,
            &quot;supervisor&quot;, &quot;chef&quot;)
          </li>
          <li>
            When a user logs in, the system checks their Entra ID job title against the
            active keywords
          </li>
          <li>
            If their job title contains any active keyword (case-insensitive), they can see
            pending Request tickets in their ticket list
          </li>
          <li>
            These users can <strong>view</strong> and <strong>comment on</strong> pending
            requests, but cannot change the ticket status, assignment, or other fields
          </li>
        </ol>

        <h4 className="font-semibold text-text-primary mt-6">Admin: Configuring Keywords</h4>
        <ol className="list-decimal list-inside space-y-2 ml-4">
          <li>Go to <strong>Settings &rarr; Request Visibility</strong></li>
          <li>Type a keyword (e.g., &quot;manager&quot;) and click <strong>Add Keyword</strong></li>
          <li>
            The keyword will match any job title containing that word — for example,
            &quot;manager&quot; matches &quot;Operations Manager&quot;, &quot;General Manager&quot;,
            and &quot;Assistant Manager&quot;
          </li>
          <li>Toggle keywords on/off without deleting them using the active switch</li>
          <li>Delete keywords that are no longer needed</li>
        </ol>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-blue-800">
            <strong>Tip:</strong> Keywords are cached for 5 minutes. After adding or
            changing keywords, users may need to refresh the page for the changes to
            take effect.
          </p>
        </div>

        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-yellow-800">
            <strong>Note:</strong> This feature requires a{" "}
            <strong>RequestVisibilityKeywords</strong> SharePoint list. If the list has not
            been created yet, an administrator can create it from the Settings page.
          </p>
        </div>
      </div>
    ),
  },
  {
    id: "nudge-approval",
    title: "Nudge for Approval",
    content: (
      <div className="space-y-4">
        <p>
          Users who can see pending Request tickets (via the Request Visibility feature)
          have access to a <strong>Nudge for Approval</strong> button. This sends an email
          reminder to all General Managers asking them to review and approve the ticket.
        </p>

        <h4 className="font-semibold text-text-primary mt-6">How to Use</h4>
        <ol className="list-decimal list-inside space-y-2 ml-4">
          <li>Open a pending Request ticket</li>
          <li>
            Look for the <strong>Nudge for Approval</strong> button in the ticket header
          </li>
          <li>Click the button to send a reminder email to all GMs</li>
          <li>
            The email includes the ticket number, title, and a direct link to view the
            ticket
          </li>
        </ol>

        <h4 className="font-semibold text-text-primary mt-6">Cooldown Period</h4>
        <p>
          To prevent excessive emails, each ticket can only be nudged once every{" "}
          <strong>24 hours</strong>. If a nudge was already sent recently, the button will
          show the remaining cooldown time. The cooldown is tracked per-ticket and
          per-browser.
        </p>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-blue-800">
            <strong>Tip:</strong> The nudge email is sent to all members of the General
            Managers group. If you&apos;re unsure whether a GM has already seen the request,
            check the ticket comments for any GM activity before nudging.
          </p>
        </div>
      </div>
    ),
  },
  {
    id: "vikunja-sync",
    title: "Vikunja Task Sync",
    content: (
      <div className="space-y-4">
        <p>
          Tickets in the <strong>Tech</strong> department automatically sync with
          Vikunja, our task management platform. This keeps both systems in sync
          so the tech team can work from whichever tool they prefer.
        </p>

        <h4 className="font-semibold text-text-primary mt-6">What Gets Synced</h4>
        <ul className="list-disc list-inside space-y-2 ml-4">
          <li>
            <strong>New Tech tickets</strong> automatically create a task in
            Vikunja with the format{" "}
            <code className="bg-bg-subtle px-1 rounded">[HD-123] Ticket Title</code>
          </li>
          <li>
            <strong>Status changes</strong> are posted as comments on the
            Vikunja task
          </li>
          <li>
            <strong>Priority changes</strong> update the Vikunja task priority
          </li>
          <li>
            <strong>Public comments</strong> added to a Help Desk ticket appear
            on the Vikunja task
          </li>
          <li>
            <strong>Comments on Vikunja tasks</strong> appear on the Help Desk
            ticket (prefixed with &quot;Synced from Vikunja&quot;)
          </li>
          <li>
            <strong>Resolving a ticket</strong> marks the Vikunja task as done,
            and vice versa
          </li>
        </ul>

        <h4 className="font-semibold text-text-primary mt-6">What Does NOT Sync</h4>
        <ul className="list-disc list-inside space-y-2 ml-4">
          <li>Tickets in departments other than Tech</li>
          <li>Internal/private comments</li>
          <li>File attachments</li>
          <li>Purchase request workflow details</li>
        </ul>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-blue-800">
            <strong>Tip:</strong> Synced comments are clearly marked with
            &quot;[Synced from Help Desk]&quot; or &quot;[Synced from Vikunja]&quot; so you always
            know where a message originated.
          </p>
        </div>

        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-yellow-800">
            <strong>Note:</strong> Sync happens automatically in the background.
            If you notice a comment or status not syncing, it may take a few
            seconds to appear on the other side. If issues persist, contact your
            system administrator.
          </p>
        </div>
      </div>
    ),
  },
  {
    id: "todo-sync",
    title: "Microsoft To Do Sync",
    content: (
      <div className="space-y-4">
        <p>
          Assigned <strong>Tech</strong> tickets automatically appear as tasks in a
          Microsoft To Do list called{" "}
          <strong>SkyPark Tech Tickets</strong>. This gives the tech lead a personal,
          check-off-able view of the assigned Tech queue right inside the To Do app on
          desktop, web, and phone.
        </p>

        <h4 className="font-semibold text-text-primary mt-6">What Creates a Task</h4>
        <ul className="list-disc list-inside space-y-2 ml-4">
          <li>
            A ticket in the <strong>Tech</strong> department that has an{" "}
            <strong>assignee</strong> creates a task titled{" "}
            <code className="bg-bg-subtle px-1 rounded">[HD-123] Ticket Title</code>
          </li>
          <li>
            The ticket <strong>priority</strong> maps to the task&apos;s importance
            (Urgent/High → High), and each task links straight back to the ticket
          </li>
          <li>
            A Tech ticket created without an assignee gets its task the moment someone
            is assigned
          </li>
        </ul>

        <h4 className="font-semibold text-text-primary mt-6">Staying in Sync</h4>
        <ul className="list-disc list-inside space-y-2 ml-4">
          <li>
            <strong>Resolving or closing</strong> a ticket checks the task off;
            reopening it un-checks it
          </li>
          <li>
            <strong>Title and priority changes</strong> update the task automatically
          </li>
          <li>
            Moving a ticket <strong>out of the Tech department</strong>, or removing its
            assignee, checks the task off and stops mirroring it
          </li>
        </ul>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-blue-800">
            <strong>Tip:</strong> Tap a task&apos;s link to jump straight to the ticket
            in the Help Desk. Add the task to <em>My Day</em> in To Do to keep it front
            and center.
          </p>
        </div>

        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-yellow-800">
            <strong>Note:</strong> The sync is one-directional (Help Desk → To Do).
            Checking a task off in To Do does <strong>not</strong> resolve the ticket —
            always update the ticket in the Help Desk itself.
          </p>
        </div>
      </div>
    ),
  },
  {
    id: "weekly-summary",
    title: "Weekly Summary Email",
    content: (
      <div className="space-y-4">
        <p>
          Staff who are signed up get one email every <strong>Tuesday at 10 AM</strong>{" "}
          (Pacific) summarizing the week since the previous Tuesday at 10 AM. It is
          sent from the support desk mailbox and replaces nothing — your normal
          ticket emails keep coming.
        </p>

        <h4 className="font-semibold text-text-primary mt-6">What&apos;s in It</h4>
        <ul className="list-disc list-inside space-y-2 ml-4">
          <li>
            <strong>Assigned to you</strong> — every open ticket assigned to you, with
            what changed this week (status, priority, reassignment, approvals,
            comments and internal notes). Tickets that changed are listed first.
          </li>
          <li>
            <strong>Queues</strong> — the same view for any shared queue address you
            watch (for example <code className="bg-bg-subtle px-1 rounded">itav@</code>)
          </li>
          <li>
            <strong>Resolved or closed this week</strong> — tickets from either list
            that were closed during the week. Monitoring alerts that Uptime Kuma
            closed automatically after recovering are folded into a single line.
          </li>
          <li>
            <strong>Your purchase requests</strong> — requests you submitted, approved,
            ordered, received, cancelled or are on, that were approved, denied,
            ordered, received, cancelled or messaged this week. Changes recorded
            with only a date (no time) that fall on the Tuesday itself show up in
            the following week&apos;s email.
          </li>
        </ul>

        <h4 className="font-semibold text-text-primary mt-6">Signing Someone Up</h4>
        <p>
          The list of people (and the queues each one watches) is the{" "}
          <code className="bg-bg-subtle px-1 rounded">WEEKLY_DIGEST_RECIPIENTS</code>{" "}
          setting on the Function App, for example{" "}
          <code className="bg-bg-subtle px-1 rounded">
            person@skyparksantasvillage.com=itav@skyparksantasvillage.com
          </code>
          . Separate people with commas and queues with semicolons.
        </p>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-blue-800">
            <strong>Tip:</strong> Every ticket and purchase request in the email is a
            link straight to it in the Help Desk.
          </p>
        </div>

        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-yellow-800">
            <strong>Note:</strong> Don&apos;t reply to the summary — replies aren&apos;t
            read. Comment on the ticket itself. The summary includes internal notes, so
            only sign up staff. People on the Notification Opt-Out list don&apos;t
            receive it.
          </p>
        </div>
      </div>
    ),
  },
  {
    id: "quick-fix-log",
    title: "Quick Fix Log (IT)",
    content: (
      <div className="space-y-4">
        <p>
          The <strong>Quick Fix Log</strong> is where the IT team records fixes that never had a
          ticket — someone waves you over, you clear a printer jam, and it&apos;s done. Logging it
          takes a few taps and shows how much untracked work happens and which locations and
          devices keep breaking.
        </p>
        <p>
          It&apos;s separate from tickets: a logged fix <strong>never sends an email or Teams
          message</strong>, isn&apos;t assigned to anyone, and doesn&apos;t count as a ticket or
          appear in the weekly summary. The one exception is a <em>new location</em> (see
          &quot;Missing Locations&quot;), which opens a normal ticket for Justin. Only the IT team
          and admins can see the log.
        </p>

        <h4 className="font-semibold text-text-primary mt-6">Logging a Fix</h4>
        <ol className="list-decimal list-inside space-y-2 ml-4">
          <li>
            Open <strong>Fix Log</strong> from the workspace switcher at the top, or choose{" "}
            <strong>+ New → Log a quick fix</strong>
          </li>
          <li>
            Pick the <strong>location</strong>. Places you&apos;ve used recently appear as buttons
            above the list. If it isn&apos;t in the list, choose <strong>Other (not in the
            list)…</strong> and type its name — see &quot;Missing Locations&quot; below.
          </li>
          <li>
            Pick the <strong>issue</strong>. The boxes work like folders: a box showing a number
            and <strong>›</strong> opens more options inside it (e.g. <em>POS › Card reader ›
            Not reading cards</em>); any other box picks that issue. Use the path at the top to
            go back up. If nothing fits, tap <strong>Other…</strong> in whichever folder
            you&apos;re in and type it.
          </li>
          <li>
            Optionally add the <strong>resolution</strong> (what fixed it), a{" "}
            <strong>note</strong> (anything else, such as what was wrong), the{" "}
            <strong>device</strong> (e.g. &quot;Register 2&quot;), the <strong>person at the
            station</strong>, and <strong>photos</strong>
          </li>
          <li>
            <strong>When</strong> defaults to now. Tap <strong>Change</strong> to log something
            you fixed earlier.
          </li>
          <li>
            Tap <strong>Log fix</strong>. The form clears so you can log the next one.
          </li>
        </ol>

        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-yellow-800">
            <strong>Photos:</strong> photograph the equipment only — no guests, children, staff
            faces, or screens showing a guest&apos;s name or card details. If anyone is in the
            frame, delete it and retake. You must tick the box confirming this before saving. Only
            still photos (JPEG, PNG, HEIC, WebP) are accepted. On most phones the photo button opens
            the camera directly, which usually keeps the picture out of your camera roll — if it
            doesn&apos;t on your phone, delete the copy from your camera roll afterwards.
          </p>
        </div>

        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-yellow-800">
            <strong>Person at the station</strong> is optional and only there so IT can follow up
            about the fix. It is never used to evaluate anyone, and the log has no way to list or
            count fixes by that person. Describe the equipment and the fix in notes, not people.
          </p>
        </div>

        <h4 className="font-semibold text-text-primary mt-6">Missing Locations</h4>
        <p>
          The Fix Log uses the same location list as the ticket form. When you type a location
          under <strong>Other</strong>, the fix is saved with that name and a ticket titled{" "}
          <em>Add location: …</em> is opened for Justin to add it to the official list (no
          email is sent). If the same name is already waiting in an open ticket, we normally
          reuse it instead of opening another; once in a while (for example two people typing
          the same new place at the same moment) Justin may get a second one and just closes it. Typing an existing name with different capitals or spacing just uses
          the official one.
        </p>

        <h4 className="font-semibold text-text-primary mt-6">Looking Back</h4>
        <ul className="list-disc list-inside space-y-2 ml-4">
          <li>
            <strong>Recent fixes</strong> lists everything in the chosen period (last 30 days by
            default), newest first
          </li>
          <li>
            Filter by <strong>location</strong>, <strong>issue</strong>, or <strong>Only
            mine</strong>, or search resolutions, notes and devices
          </li>
          <li>
            The summary boxes show the total plus the <strong>top locations</strong> and{" "}
            <strong>top issues</strong> for whatever is shown
          </li>
          <li>
            Tap a fix to see it in full, including when it was fixed and when it was logged.
            Whoever logged it (or an admin) can <strong>Edit</strong>, <strong>Delete</strong>, or add
            and remove photos; SharePoint enforces the same rule
          </li>
        </ul>

        <h4 className="font-semibold text-text-primary mt-6">Managing the Issue Buttons</h4>
        <p>
          Tap <strong>Manage issues</strong> on the Fix Log page (admins also find it under{" "}
          <strong>Settings → Quick Fix Issues</strong>). It works like the form: open folders
          to move around. Anyone on the IT team can:
        </p>
        <ul className="list-disc list-inside space-y-2 ml-4">
          <li>Add an option to the folder you&apos;re in</li>
          <li>
            Tap <strong>Add sub-options ›</strong> on any option to put options inside it — that
            turns it into a folder
          </li>
          <li>Rename, move up or down, or <strong>Move to…</strong> another folder</li>
          <li>
            <strong>Retire</strong> an option to hide it (and everything inside it) from the form
          </li>
          <li>
            <strong>Delete</strong> an option (and everything inside it). Fixes already logged keep
            their issue text either way.
          </li>
        </ul>

        <h4 className="font-semibold text-text-primary mt-6">How Long Things Are Kept (Admins)</h4>
        <ul className="list-disc list-inside space-y-2 ml-4">
          <li>Photos: 90 days</li>
          <li>Person at the station: 12 months, then cleared</li>
          <li>The rest of the entry: 3 years</li>
        </ul>
        <p>
          Cleanup is manual. About once a month an admin opens{" "}
          <strong>Retention cleanup (admins)</strong> at the bottom of the Fix Log page, taps{" "}
          <strong>Check what&apos;s due</strong>, and runs each cleanup that has items waiting.
          Deleted items stay in the SharePoint recycle bin until it empties.
        </p>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-blue-800">
            <strong>Tip:</strong> If a fix turns out to be bigger than a quick fix, open a normal
            ticket for it so it gets tracked and assigned.
          </p>
        </div>
      </div>
    ),
  },
  {
    id: "monitoring-alerts",
    title: "Automatic Monitoring Tickets",
    content: (
      <div className="space-y-4">
        <p>
          <strong>Uptime Kuma</strong> watches our network gear, servers and
          printers. When something stops responding it files a Help Desk ticket
          on its own — no person has to notice and report it. These tickets are
          created in the <strong>Tech</strong> department as{" "}
          <strong>Problem</strong> tickets, and the sender shows as{" "}
          <strong>API</strong>.
        </p>

        <h4 className="font-semibold text-text-primary mt-6">How to Recognize One</h4>
        <ul className="list-disc list-inside space-y-2 ml-4">
          <li>
            The title reads{" "}
            <code className="bg-bg-subtle px-1 rounded">
              &lt;device name&gt; is DOWN
            </code>
          </li>
          <li>
            The description includes the device&apos;s address and the raw check
            result (ping statistics, connection errors, and so on)
          </li>
          <li>Comments from the monitoring system are attributed to <strong>API</strong></li>
        </ul>

        <h4 className="font-semibold text-text-primary mt-6">Priority Comes From the Monitor</h4>
        <p>
          The priority is set by the tag on the monitor in Uptime Kuma, not by a
          person:
        </p>
        <ul className="list-disc list-inside space-y-2 ml-4">
          <li>
            <strong>Critical</strong> tag → <strong>Urgent</strong> ticket
          </li>
          <li>
            <strong>Important</strong> tag → <strong>High</strong> ticket
          </li>
          <li>
            <strong>Moderate</strong> or untagged → <strong>Normal</strong> ticket
          </li>
        </ul>

        <h4 className="font-semibold text-text-primary mt-6">You Only Get One Ticket Per Device</h4>
        <p>
          A device that keeps dropping in and out does not create a pile of
          duplicate tickets. While a ticket for that device is still open, every
          repeat alert is folded into it as a comment instead — and those
          comments are limited to one every 30 minutes so the ticket stays
          readable.
        </p>

        <h4 className="font-semibold text-text-primary mt-6">Tickets Close Themselves When the Device Recovers</h4>
        <p>
          If the device comes back online and <strong>stays</strong> online for a
          full hour, the ticket is closed automatically with a comment noting
          when it recovered. This only happens when:
        </p>
        <ul className="list-disc list-inside space-y-2 ml-4">
          <li>
            The ticket is still <strong>New</strong> — nobody has moved it to In
            Progress or On Hold
          </li>
          <li>Nobody has commented on it or replied to it by email</li>
        </ul>
        <p>
          The moment you comment on one of these tickets or change its status, it
          is yours — the system will leave it alone and you close it when the
          real problem is fixed.
        </p>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-blue-800">
            <strong>Tip:</strong> If a device drops again before the hour is up,
            the countdown resets. A ticket only auto-closes after a genuinely
            steady recovery, so a flapping switch keeps its ticket.
          </p>
        </div>

        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-yellow-800">
            <strong>Note:</strong> An auto-closed ticket means the device
            answered again — not necessarily that the underlying fault is fixed.
            If you know the real cause is still outstanding, reopen the ticket or
            file a new one so the work isn&apos;t forgotten.
          </p>
        </div>
      </div>
    ),
  },
  {
    id: "session-troubleshooting",
    title: "Sign-In & Session Issues",
    content: (
      <div className="space-y-4">
        <p>
          For security, your sign-in session expires after a period of
          inactivity. The Help Desk renews it automatically in most cases, but
          sometimes you need to sign in again — especially when using the Help
          Desk <strong>inside Microsoft Teams</strong>.
        </p>

        <h4 className="font-semibold text-text-primary mt-6">
          &quot;Your session has expired&quot;
        </h4>
        <p>
          If you see a session-expired message or banner, click the{" "}
          <strong>Sign in</strong> / <strong>Sign in again</strong> button next
          to it. A sign-in window opens (in Teams, this window is opened by
          Teams itself); it usually closes again within a second or two without
          asking for your password. Afterwards, simply continue what you were
          doing.
        </p>

        <h4 className="font-semibold text-text-primary mt-6">
          &quot;Failed to submit ticket&quot;
        </h4>
        <ol className="list-decimal list-inside space-y-2 ml-4">
          <li>
            If a <strong>Sign in again</strong> button is shown with the error,
            click it, then click <strong>Submit</strong> again — everything you
            typed is kept.
          </li>
          <li>
            If the error keeps happening, open the Help Desk in your web
            browser at{" "}
            <code className="bg-bg-subtle px-1 rounded">
              tickets.spsvent.net
            </code>{" "}
            and submit the ticket there.
          </li>
          <li>
            If it fails in the browser too, use{" "}
            <strong>Help → Report an Issue</strong> to send the IT team
            diagnostic details.
          </li>
        </ol>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-blue-800">
            <strong>Tip:</strong> You do not need to change your browser&apos;s
            pop-up blocker settings. The sign-in window used by the Help Desk
            is allowed automatically, both in the browser and in Teams.
          </p>
        </div>

        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-4">
          <p className="text-sm text-yellow-800">
            <strong>Note:</strong> If the app looks signed in but nothing
            loads, your cached session has likely expired. Watch for the
            yellow &quot;session expired&quot; banner at the top of the page and use
            its Sign in button.
          </p>
        </div>
      </div>
    ),
  },
  {
    id: "report-issue",
    title: "Report an Issue",
    content: "REPORT_ISSUE_PLACEHOLDER",
  },
];

function ReportIssueSection() {
  const router = useRouter();
  const errorCount = debugCapture.getErrorCount();

  const handleReportIssue = () => {
    // Log the action
    debugCapture.logAction("Report Issue clicked", "From help page");

    // Get the debug bundle
    const debugText = formatDebugForTicket();

    // Store pre-fill data in sessionStorage
    const preFillData = {
      title: "Help Desk Application Issue",
      description: `Please describe the issue you encountered:\n\n---\n\n${debugText}`,
      category: "Problem",
      priority: "Normal",
      problemType: "Tech",
      problemTypeSub: "HelpDesk",
    };

    sessionStorage.setItem("newTicketPreFill", JSON.stringify(preFillData));

    // Navigate to new ticket page
    router.push("/new");
  };

  return (
    <div className="space-y-4">
      <p>
        Encountered a bug or issue with the Help Desk application itself? Use the
        button below to automatically create a support ticket with diagnostic
        information attached.
      </p>

      <h4 className="font-semibold text-text-primary mt-6">
        What Gets Captured
      </h4>
      <p>
        When you click &quot;Report Issue&quot;, the following diagnostic information is
        automatically included in your ticket:
      </p>
      <ul className="list-disc list-inside space-y-2 ml-4">
        <li>
          <strong>Console Errors:</strong> JavaScript errors and warnings that
          occurred during your session
        </li>
        <li>
          <strong>Page Information:</strong> Current URL, screen size, and browser
          details
        </li>
        <li>
          <strong>Recent Actions:</strong> Navigation and key actions you took
          before the issue
        </li>
        <li>
          <strong>Network Failures:</strong> Any API requests that failed
        </li>
        <li>
          <strong>Session Duration:</strong> How long you&apos;ve been using the app
        </li>
      </ul>

      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-4">
        <p className="text-sm text-yellow-800">
          <strong>Privacy Note:</strong> No passwords, personal data, or sensitive
          ticket content is captured. Only technical debugging information is
          included.
        </p>
      </div>

      <h4 className="font-semibold text-text-primary mt-6">
        Current Session Status
      </h4>
      <div className="bg-bg-card border border-border rounded-lg p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-text-secondary">Errors captured this session:</p>
            <p className={`text-2xl font-bold ${errorCount > 0 ? "text-red-600" : "text-green-600"}`}>
              {errorCount}
            </p>
          </div>
          <button
            onClick={handleReportIssue}
            className="px-6 py-3 bg-brand-primary text-white rounded-lg font-medium hover:bg-brand-primary-light transition-colors flex items-center gap-2"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
            Report Issue
          </button>
        </div>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-4">
        <p className="text-sm text-blue-800">
          <strong>Tip:</strong> Before clicking &quot;Report Issue&quot;, try to reproduce
          the problem if possible. This ensures the relevant errors are captured
          in the diagnostic report.
        </p>
      </div>

      <h4 className="font-semibold text-text-primary mt-6">
        What to Include in Your Description
      </h4>
      <p>
        After clicking the button, you&apos;ll be taken to the new ticket form with
        debug information pre-filled. Please also describe:
      </p>
      <ol className="list-decimal list-inside space-y-2 ml-4">
        <li>What you were trying to do when the issue occurred</li>
        <li>What you expected to happen</li>
        <li>What actually happened (error messages, unexpected behavior)</li>
        <li>Whether the issue happens consistently or intermittently</li>
      </ol>
    </div>
  );
}

// Staff Resources section - only shown to admin and support staff
const staffResourcesSection: HelpSection = {
  id: "staff-resources",
  title: "Staff Resources",
  content: (
    <div className="space-y-4">
      <p>
        Documentation and guides for Support Staff and Administrators.
      </p>

      <div className="bg-green-50 border border-green-200 rounded-lg p-4 mt-4">
        <p className="text-sm text-green-800">
          <strong>Note:</strong> This section is only visible to Support Staff and Administrators.
        </p>
      </div>

      <h4 className="font-semibold text-text-primary mt-6">
        Support Staff User Guide
      </h4>
      <p>
        Comprehensive guide covering ticket management, workflows, and standard operating procedures for support staff.
      </p>
      <ul className="list-disc list-inside space-y-2 ml-4">
        <li>Standard Operating Procedures (SOP) for ticket handling</li>
        <li>Ticket creation authorization policies</li>
        <li>Request vs. Problem workflow differences</li>
        <li>Project and purchase approval requirements</li>
        <li>Step-by-step instructions with screenshots</li>
      </ul>

      <div className="flex gap-3 mt-4">
        <a
          href="/support-user-guide.html"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2 bg-brand-primary text-white rounded-lg hover:bg-brand-primary-dark transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
          </svg>
          View Guide
        </a>
        <a
          href="/support-user-guide.html"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-4 py-2 border border-border text-text-primary rounded-lg hover:bg-gray-50 transition-colors"
          onClick={(e) => {
            e.preventDefault();
            const printWindow = window.open('/support-user-guide.html', '_blank');
            if (printWindow) {
              printWindow.onload = () => {
                printWindow.print();
              };
            }
          }}
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
          </svg>
          Print Guide
        </a>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-6">
        <p className="text-sm text-blue-800">
          <strong>Tip:</strong> The guide is optimized for double-sided printing on 8.5&quot; x 11&quot; paper. Use your browser&apos;s print function or click &quot;Print Guide&quot; above.
        </p>
      </div>
    </div>
  ),
};

// FAQ landing — the most-asked questions, each jumping straight to its full topic.
const popularQuestions: { q: string; hint: string; target: string }[] = [
  {
    q: "How do I make a purchase request?",
    hint: "Use the New Purchase Request form, and how approval works.",
    target: "purchase-requests",
  },
  {
    q: "What's the difference between a Problem and a Request?",
    hint: "When to file a Problem vs. a Request — and what happens next.",
    target: "submitting-tickets",
  },
  {
    q: "Why can't I see my request?",
    hint: "How visibility works, and why some tickets are hidden from you.",
    target: "request-visibility",
  },
  {
    q: "Will I get emails about updates?",
    hint: "Which changes send a notification, and how to manage them.",
    target: "participants",
  },
  {
    q: "How do I approve a request?",
    hint: "Approving from inside the app or straight from the email.",
    target: "approval-workflow",
  },
  {
    q: "How do I attach a file or screenshot?",
    hint: "Add images, PDFs, and documents to a ticket.",
    target: "file-attachments",
  },
];

// Sidebar taxonomy: the whole topic library organized into categories. Each entry
// lists section ids (from helpSections / staffResourcesSection) in display order.
// Admin-only categories are gated behind the staff check.
const helpCategories: {
  id: string;
  label: string;
  staffOnly?: boolean;
  sectionIds: string[];
}[] = [
  {
    id: "getting-started",
    label: "Getting Started",
    sectionIds: ["getting-started", "dark-mode", "mobile-ipad", "session-troubleshooting"],
  },
  {
    id: "tickets",
    label: "Working with Tickets",
    sectionIds: [
      "submitting-tickets",
      "viewing-tickets",
      "filtering-searching",
      "ticket-details",
      "adding-comments",
      "file-attachments",
      "updating-tickets",
      "understanding-badges",
    ],
  },
  {
    id: "approvals",
    label: "Approvals",
    sectionIds: ["approval-workflow", "approving-by-email", "nudge-approval"],
  },
  {
    id: "purchasing",
    label: "Purchasing & Inventory",
    sectionIds: ["purchase-requests", "purchase-queue", "receiving-orders", "recurring-order-sheets"],
  },
  {
    id: "creative",
    label: "Creative Briefs",
    sectionIds: ["creative-briefs-cdw"],
  },
  {
    id: "notifications",
    label: "Notifications & Email",
    sectionIds: ["participants", "outlook-rules", "teams-notifications"],
  },
  {
    id: "access",
    label: "Access & Visibility",
    sectionIds: ["permissions", "request-visibility"],
  },
  {
    id: "it-team",
    label: "IT Team",
    staffOnly: true,
    sectionIds: ["quick-fix-log"],
  },
  {
    id: "admin",
    label: "Admin & Setup",
    staffOnly: true,
    sectionIds: [
      "admin-ticket-management",
      "admin-bulk-actions",
      "merging-tickets",
      "admin-rbac",
      "notification-optout",
      "admin-locations",
      "admin-deployment",
      "admin-teams-config",
      "vikunja-sync",
      "todo-sync",
      "weekly-summary",
      "staff-resources",
    ],
  },
  {
    id: "help-support",
    label: "Help & Support",
    sectionIds: ["tips", "report-issue"],
  },
];

function PopularQuestions({ onNavigate }: { onNavigate: (id: string) => void }) {
  return (
    <div className="space-y-6">
      <p className="text-text-secondary">
        New here? These are the questions people ask most — pick one to jump straight to the full
        guide. You can also browse every topic by category in the sidebar.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        {popularQuestions.map((item) => (
          <button
            key={item.target + item.q}
            onClick={() => onNavigate(item.target)}
            className="group relative block h-full overflow-hidden rounded-[14px] border-[1.5px] border-border bg-bg-card py-4 pl-5 pr-4 text-left transition-all duration-150 hover:border-brand-primary hover:-translate-y-0.5 hover:shadow-md"
          >
            <span className="block text-[15px] font-semibold text-text-primary">{item.q}</span>
            <span className="mt-1 block text-[13px] text-text-secondary">{item.hint}</span>
            <span className="mt-3 inline-flex items-center gap-1 text-[13px] font-medium text-brand-blue">
              Read the guide
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}

// Section ids a deep link (/help#<id>) may target. Kept module-scope so it's a
// stable reference for the hash listener regardless of the signed-in user's role.
const DEEP_LINK_IDS = new Set<string>([
  "popular",
  ...helpSections.map((s) => s.id),
  staffResourcesSection.id,
]);

// Small "Copy link" control shown next to a topic heading, so a specific topic
// can be shared directly (copies the current /help#<id> URL to the clipboard).
function CopyLinkButton({ sectionId }: { sectionId: string }) {
  const [copied, setCopied] = useState(false);
  const copy = () => {
    const url = `${window.location.origin}${window.location.pathname}#${sectionId}`;
    const done = () => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    };
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).then(done).catch(() => {});
    }
  };
  return (
    <button
      onClick={copy}
      title="Copy a link to this topic"
      className="shrink-0 inline-flex items-center gap-1.5 text-sm text-text-secondary hover:text-brand-blue transition-colors"
    >
      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M13.828 10.172a4 4 0 010 5.656l-3 3a4 4 0 01-5.656-5.656l1.5-1.5m6.828 1.828a4 4 0 010-5.656l3-3a4 4 0 015.656 5.656l-1.5 1.5"
        />
      </svg>
      {copied ? "Copied!" : "Copy link"}
    </button>
  );
}

export default function HelpPage() {
  const [activeSection, setActiveSection] = useState("popular");
  const { permissions, loading } = useRBAC();

  // Include staff-only resources for admin and support roles.
  const isStaff = !loading && (permissions.role === "admin" || permissions.role === "support");
  const allSections = isStaff ? [...helpSections, staffResourcesSection] : helpSections;
  const sectionById = new Map(allSections.map((s) => [s.id, s] as const));

  // Only show categories the current user is allowed to see.
  const visibleCategories = helpCategories.filter((cat) => !cat.staffOnly || isStaff);

  const activeSectionObj = activeSection === "popular" ? null : sectionById.get(activeSection);

  // Deep-linking: open the topic named in the URL hash (/help#purchase-requests),
  // and react to hash changes (shared links, back/forward, manual edits).
  useEffect(() => {
    const applyHash = () => {
      const id = decodeURIComponent(window.location.hash.replace(/^#/, ""));
      if (!id) {
        setActiveSection("popular");
      } else if (DEEP_LINK_IDS.has(id)) {
        setActiveSection(id);
      }
    };
    applyHash();
    window.addEventListener("hashchange", applyHash);
    return () => window.removeEventListener("hashchange", applyHash);
  }, []);

  // Switch topic AND reflect it in the URL hash, so the address bar always points
  // at the current topic and can be copied/shared directly.
  const navigate = useCallback((id: string) => {
    setActiveSection(id);
    const url =
      id === "popular" ? window.location.pathname + window.location.search : `#${id}`;
    window.history.replaceState(null, "", url);
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-bg-subtle">
      {/* Header */}
      <header className="bg-bg-card border-b border-border px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link
            href="/"
            className="text-brand-blue hover:text-brand-blue-light transition-colors"
          >
            ← Back to Tickets
          </Link>
          <h1 className="text-xl font-semibold text-text-primary">
            Help &amp; Documentation
          </h1>
        </div>
      </header>

      {/* Main content */}
      <div className="flex-1 flex">
        {/* Navigation sidebar */}
        <aside className="w-64 border-r border-border bg-bg-card overflow-y-auto">
          <nav className="p-4 space-y-5">
            {/* Popular Questions — pinned landing */}
            <button
              onClick={() => navigate("popular")}
              className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2 ${
                activeSection === "popular"
                  ? "bg-blue-50 text-brand-blue"
                  : "text-text-primary hover:bg-gray-50"
              }`}
            >
              <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.196-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"
                />
              </svg>
              Popular Questions
            </button>

            {/* Topic library, grouped by category */}
            {visibleCategories.map((cat) => (
              <div key={cat.id}>
                <h2 className="text-xs font-semibold text-text-secondary uppercase tracking-wide mb-2 px-3">
                  {cat.label}
                </h2>
                <ul className="space-y-1">
                  {cat.sectionIds.map((sid) => {
                    const section = sectionById.get(sid);
                    if (!section) return null;
                    return (
                      <li key={sid}>
                        <button
                          onClick={() => navigate(sid)}
                          className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                            activeSection === sid
                              ? "bg-blue-50 text-brand-blue font-medium"
                              : "text-text-secondary hover:bg-gray-50 hover:text-text-primary"
                          }`}
                        >
                          {section.title}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
        </aside>

        {/* Content area */}
        <main className="flex-1 overflow-y-auto p-8">
          <div className="max-w-3xl">
            {activeSectionObj ? (
              <>
                <div className="flex items-start justify-between gap-3 mb-6">
                  <h2 className="text-2xl font-bold text-text-primary">
                    {activeSectionObj.title}
                  </h2>
                  <CopyLinkButton sectionId={activeSectionObj.id} />
                </div>
                <div className="prose prose-slate max-w-none text-text-primary">
                  {activeSectionObj.id === "report-issue" ? (
                    <ReportIssueSection />
                  ) : (
                    activeSectionObj.content
                  )}
                </div>
              </>
            ) : (
              <>
                <h2 className="text-2xl font-bold text-text-primary mb-6">Popular Questions</h2>
                <PopularQuestions onNavigate={navigate} />
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
