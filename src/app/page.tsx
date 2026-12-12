"use client";

import { useEffect, useState, useMemo, useCallback, useRef } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useMsal, useIsAuthenticated } from "@azure/msal-react";
import { InteractionStatus } from "@azure/msal-browser";
import { loginRequest } from "@/lib/msalConfig";
import { isRunningInTeams, openTeamsAuthPopup, isNaaActive } from "@/lib/teamsAuth";
import { getGraphClient, getTickets, getArchivedTickets, getTicket, invalidateTicketsCache } from "@/lib/graphClient";
import { Ticket } from "@/types/ticket";
import { TicketFilters, DEFAULT_FILTERS, PRESET_VIEWS, EMPTY_FILTERS } from "@/types/filters";
import { filterTickets, sortTickets } from "@/lib/filterUtils";
import TicketList from "@/components/TicketList";
import TicketDetail from "@/components/TicketDetail";
import TicketFiltersComponent from "@/components/TicketFilters";
import PendingApprovalsBadge from "@/components/PendingApprovalsBadge";
import PurchaseApprovalsSection from "@/components/PurchaseApprovalsSection";
import WorkspaceSwitcher from "@/components/WorkspaceSwitcher";
import AwaitingOrderBadge from "@/components/AwaitingOrderBadge";
import AwaitingReceiptBadge from "@/components/AwaitingReceiptBadge";
import BulkActionToolbar from "@/components/BulkActionToolbar";
import DarkModeToggle from "@/components/DarkModeToggle";
import NewFormMenu from "@/components/NewFormMenu";
import WelcomePanel from "@/components/WelcomePanel";
import LoadingSpinner from "@/components/LoadingSpinner";
import { useRBAC } from "@/contexts/RBACContext";
import { debugCapture } from "@/lib/debugCapture";

// Where an email deep link (?ticket=N&action=approve) is parked while the user
// signs in, since the MSAL redirect returns to the bare origin without them.
const PENDING_DEEP_LINK_KEY = "helpdesk.pendingDeepLink";

export default function Home() {
  const { instance, accounts, inProgress } = useMsal();
  const isAuthenticated = useIsAuthenticated();
  const searchParams = useSearchParams();
  const { permissions, loading: rbacLoading, canView, canApprove, isVisibleWithApproval } = useRBAC();
  const [tickets, setTickets] = useState<Ticket[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<Ticket | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<TicketFilters>(DEFAULT_FILTERS);
  const [archivedLoaded, setArchivedLoaded] = useState(false);
  const [loadingArchived, setLoadingArchived] = useState(false);
  const [pendingApprovalAction, setPendingApprovalAction] = useState<string | null>(null);

  // Mobile view state - which panel to show on small screens
  type MobileView = "list" | "detail";
  const [mobileView, setMobileView] = useState<MobileView>("list");
  const [isMobile, setIsMobile] = useState(false);

  // Detect mobile screen size
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // Switch to detail view when ticket is selected on mobile
  const handleSelectTicket = useCallback((ticket: Ticket | null) => {
    setSelectedTicket(ticket);
    if (ticket) {
      debugCapture.logAction("View ticket", `#${ticket.ticketNumber} - ${ticket.title}`);
    }
    if (ticket && isMobile) {
      setMobileView("detail");
    }
  }, [isMobile]);

  // Bulk selection state (admin only)
  const [checkedIds, setCheckedIds] = useState<Set<string>>(new Set());
  const [lastCheckedId, setLastCheckedId] = useState<string | null>(null);

  // Sidebar resize state - responsive default based on screen width
  const getDefaultSidebarWidth = () => {
    if (typeof window === "undefined") return 384;
    if (window.innerWidth < 768) return 280; // Mobile
    if (window.innerWidth < 1024) return 320; // Tablet
    return 384; // Desktop
  };
  const [sidebarWidth, setSidebarWidth] = useState(384);
  const isResizing = useRef(false);
  const MIN_SIDEBAR_WIDTH = 260;
  const MAX_SIDEBAR_WIDTH = 600;

  // Set responsive sidebar width on mount and resize
  useEffect(() => {
    const handleResize = () => {
      if (!isResizing.current) {
        const defaultWidth = getDefaultSidebarWidth();
        setSidebarWidth((prev) => {
          // Only adjust if close to a default value (user hasn't manually resized much)
          if (Math.abs(prev - 384) < 50 || Math.abs(prev - 320) < 50 || Math.abs(prev - 280) < 50) {
            return defaultWidth;
          }
          return prev;
        });
      }
    };

    // Set initial value
    setSidebarWidth(getDefaultSidebarWidth());

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Handle sidebar resize
  const startResizing = useCallback(() => {
    isResizing.current = true;
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
  }, []);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isResizing.current) return;
      const newWidth = Math.min(MAX_SIDEBAR_WIDTH, Math.max(MIN_SIDEBAR_WIDTH, e.clientX));
      setSidebarWidth(newWidth);
    };

    const handleMouseUp = () => {
      if (isResizing.current) {
        isResizing.current = false;
        document.body.style.cursor = "";
        document.body.style.userSelect = "";
      }
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
  }, []);

  // Memoized filter change handler
  const handleFiltersChange = useCallback((newFilters: TicketFilters) => {
    setFilters(newFilters);
    // Log filter changes for debugging
    const changes = [];
    if (newFilters.search) changes.push(`search: "${newFilters.search}"`);
    if (newFilters.problemType) changes.push(`dept: ${newFilters.problemType}`);
    if (newFilters.status.length < 5) changes.push(`status: ${newFilters.status.join(",")}`);
    if (changes.length > 0) {
      debugCapture.logAction("Filter tickets", changes.join(", "));
    }
  }, []);

  // Load archived tickets (resolved/closed older than 90 days)
  const loadArchivedTickets = useCallback(async () => {
    if (!accounts[0] || archivedLoaded) return;

    setLoadingArchived(true);
    try {
      const client = getGraphClient(instance, accounts[0]);
      const archived = await getArchivedTickets(client);
      setTickets((prev) => [...prev, ...archived]);
      setArchivedLoaded(true);
    } catch (e) {
      console.error("Failed to load archived tickets:", e);
    } finally {
      setLoadingArchived(false);
    }
  }, [accounts, instance, archivedLoaded]);

  // Filter tickets based on RBAC permissions and approval gate
  const rbacFilteredTickets = useMemo(() => {
    let filtered = tickets;

    // First, apply basic RBAC visibility
    if (permissions && !permissions.canSeeAllTickets) {
      // Regular users only see tickets they have access to
      filtered = filtered.filter((ticket) => canView(ticket));
    }

    // Then, apply approval gate (hides pending Request tickets from support staff)
    // Admins see all, users see their own, support staff don't see pending Requests
    filtered = filtered.filter((ticket) => isVisibleWithApproval(ticket));

    return filtered;
  }, [tickets, permissions, canView, isVisibleWithApproval]);

  // Apply user filters and sort on top of RBAC filtering
  const filteredAndSortedTickets = useMemo(() => {
    // Viewer powers the combinable quick-filter chips (My Dept / Assigned to me /
    // My requests). Undefined until permissions load, which simply leaves those
    // chips' filters inert — they aren't rendered yet either.
    const viewer = permissions
      ? {
          email: permissions.email,
          editableDepartments: permissions.editableDepartments,
          queueEmails: permissions.queueEmails,
        }
      : undefined;
    const filtered = filterTickets(rbacFilteredTickets, filters, viewer);
    return sortTickets(filtered, filters.sort);
  }, [rbacFilteredTickets, filters, permissions]);

  // The "Awaiting Approval" view is active when the approval-status filter is set —
  // that's when we also surface pending purchase-request approvals (their own list)
  // alongside the ticket approvals.
  const approvalsViewActive = (filters.approvalStatus?.length ?? 0) > 0;

  // Pre-compute ticket IDs and index map for O(1) lookups in checkbox handler
  const { ticketIds, ticketIndexMap } = useMemo(() => {
    const ids = filteredAndSortedTickets.map((t) => t.id);
    const indexMap = new Map<string, number>();
    for (let i = 0; i < ids.length; i++) {
      indexMap.set(ids[i], i);
    }
    return { ticketIds: ids, ticketIndexMap: indexMap };
  }, [filteredAndSortedTickets]);

  // Handle bulk checkbox toggle (with shift-click range selection)
  const handleToggleCheck = useCallback(
    (ticketId: string, shiftKey: boolean) => {
      setCheckedIds((prev) => {
        const newSet = new Set(prev);

        if (shiftKey && lastCheckedId) {
          // Range selection - use O(1) index lookup
          const lastIndex = ticketIndexMap.get(lastCheckedId);
          const currentIndex = ticketIndexMap.get(ticketId);

          if (lastIndex !== undefined && currentIndex !== undefined) {
            const start = Math.min(lastIndex, currentIndex);
            const end = Math.max(lastIndex, currentIndex);
            for (let i = start; i <= end; i++) {
              newSet.add(ticketIds[i]);
            }
          }
        } else {
          // Toggle single item
          if (newSet.has(ticketId)) {
            newSet.delete(ticketId);
          } else {
            newSet.add(ticketId);
          }
        }

        return newSet;
      });
      setLastCheckedId(ticketId);
    },
    [lastCheckedId, ticketIds, ticketIndexMap]
  );

  // Clear bulk selection
  const clearBulkSelection = useCallback(() => {
    setCheckedIds(new Set());
    setLastCheckedId(null);
  }, []);

  // Reload tickets after bulk action
  const handleBulkActionComplete = useCallback(async () => {
    if (!accounts[0]) return;
    try {
      const client = getGraphClient(instance, accounts[0]);
      const freshTickets = await getTickets(client);
      setTickets(freshTickets);

      // Update selected ticket if it was part of the bulk action
      if (selectedTicket) {
        const updatedSelectedTicket = freshTickets.find(t => t.id === selectedTicket.id);
        if (updatedSelectedTicket) {
          setSelectedTicket(updatedSelectedTicket);
        }
      }

      clearBulkSelection();
    } catch (e) {
      console.error("Failed to refresh tickets:", e);
    }
  }, [accounts, instance, clearBulkSelection, selectedTicket]);

  // Handle login. Under NAA the Teams host brokers loginPopup (no real window);
  // down-level Teams uses the Teams SDK popup; the browser uses a redirect.
  const handleLogin = async () => {
    try {
      if (isNaaActive()) {
        await instance.loginPopup(loginRequest);
      } else if (isRunningInTeams()) {
        console.log("Running in Teams (down-level), using Teams SDK auth popup");
        const result = await openTeamsAuthPopup();
        if (result) {
          console.log("Teams auth popup returned:", result);
          // Reload to pick up the new auth state
          window.location.reload();
        } else {
          console.log("Teams auth popup failed or was cancelled");
          // Fallback: try MSAL popup first, then redirect as last resort
          try {
            console.log("Falling back to MSAL popup");
            await instance.loginPopup(loginRequest);
          } catch (popupError) {
            console.warn("MSAL popup failed, falling back to redirect:", popupError);
            // Last resort: redirect-based login (works in Teams Web when popups are blocked)
            await instance.loginRedirect(loginRequest);
          }
        }
      } else {
        await instance.loginRedirect(loginRequest);
      }
    } catch (e) {
      console.error("Login failed:", e);
    }
  };

  // Handle logout
  const handleLogout = () => {
    instance.logoutRedirect();
  };

  // Handle URL parameters for email action buttons.
  //
  // These links arrive from email, so the recipient is often NOT signed in yet.
  // MSAL's loginRedirect sends them to Entra and back to the bare origin, which
  // drops ?ticket=&action= — the approve intent then vanished silently and the
  // ticket sat Pending while the approver believed they'd acted on it. So the
  // intent is stashed before auth and replayed once sign-in completes.
  useEffect(() => {
    const urlTicketId = searchParams.get("ticket");
    const urlAction = searchParams.get("action");

    if (urlTicketId && !isAuthenticated) {
      try {
        sessionStorage.setItem(
          PENDING_DEEP_LINK_KEY,
          JSON.stringify({ ticket: urlTicketId, action: urlAction })
        );
      } catch {
        // Private mode / storage disabled — the link still works when signed in.
      }
      return;
    }

    // Signed in: prefer the live URL, else replay whatever survived the redirect.
    let ticketId = urlTicketId;
    let action = urlAction;
    if (!ticketId && isAuthenticated) {
      try {
        const stashed = sessionStorage.getItem(PENDING_DEEP_LINK_KEY);
        if (stashed) {
          const parsed = JSON.parse(stashed) as { ticket?: string; action?: string | null };
          ticketId = parsed.ticket ?? null;
          action = parsed.action ?? null;
        }
      } catch {
        // Ignore unreadable/corrupt stash — nothing to replay.
      }
    }
    if (ticketId && isAuthenticated && accounts[0] && !loading) {
      // Consume the stash only now that it's actually being acted on — clearing
      // it earlier would lose the intent while tickets are still loading.
      try {
        sessionStorage.removeItem(PENDING_DEEP_LINK_KEY);
      } catch {
        // Non-fatal.
      }
      // Load the specific ticket from URL
      const targetTicketId = ticketId;
      const loadTicketFromUrl = async () => {
        try {
          const client = getGraphClient(instance, accounts[0]);
          const ticket = await getTicket(client, targetTicketId);
          setSelectedTicket(ticket);

          // Store the action if provided (will be handled by TicketDetail)
          if (action && canApprove() && ["approve", "deny", "changes"].includes(action)) {
            setPendingApprovalAction(action);
          }

          // Clear URL params after processing
          const newUrl = window.location.pathname;
          window.history.replaceState({}, "", newUrl);
        } catch (e) {
          console.error("Failed to load ticket from URL:", e);
        }
      };

      loadTicketFromUrl();
    }
  }, [searchParams, isAuthenticated, accounts, instance, loading, canApprove]);

  // Toggle the Approvals work-queue view: apply the "awaiting an approval decision"
  // (Pending / Changes Requested) preset, or restore the default view if it's already
  // active. Clicking also deselects any open ticket so the filtered list is visible.
  const handlePendingApprovalsClick = useCallback(() => {
    setFilters((prev) =>
      prev.approvalStatus && prev.approvalStatus.length > 0
        ? { ...DEFAULT_FILTERS }
        : ({ ...EMPTY_FILTERS, ...PRESET_VIEWS.pendingApprovals.filters } as TicketFilters)
    );
    setSelectedTicket(null);
    setMobileView("list");
  }, []);

  // Fetch tickets when authenticated
  const fetchTickets = useCallback(async (options?: { silent?: boolean }) => {
    if (!isAuthenticated || !accounts[0]) return;

    if (!options?.silent) {
      setLoading(true);
      setError(null);
    }

    try {
      const client = getGraphClient(instance, accounts[0]);
      const ticketList = await getTickets(client);
      setTickets(ticketList);
      // Sync the selected ticket from the fresh list so its badges
      // (status, approval, purchase) update on background refresh.
      setSelectedTicket((prev) => {
        if (!prev) return prev;
        const match = ticketList.find((t) => t.id === prev.id);
        return match ?? prev;
      });
      if (!options?.silent) setError(null);
    } catch (e: unknown) {
      console.error("Failed to fetch tickets:", e);

      // Suppress error UI on background refresh — user still has stale-but-usable data
      if (options?.silent) return;

      // Try to provide a more helpful error message based on the error type
      const err = e as { statusCode?: number; code?: string; message?: string };

      if (err.statusCode === 403 || err.code === "accessDenied") {
        setError("You don't have permission to view tickets. Please contact your administrator to request access to the Help Desk site.");
      } else if (err.statusCode === 404 || err.code === "itemNotFound") {
        setError("The tickets list could not be found. Please contact your administrator.");
      } else if (err.statusCode === 401 || err.code === "InvalidAuthenticationToken" || err.code === "interaction_required") {
        setError("Your session has expired. Please sign out and sign back in.");
      } else {
        setError("Unable to load tickets. Please try again or contact support if the problem persists.");
      }
    } finally {
      if (!options?.silent) setLoading(false);
    }
  }, [isAuthenticated, accounts, instance]);

  useEffect(() => {
    fetchTickets();
  }, [fetchTickets]);

  // Refresh tickets when the tab becomes visible again (catches users
  // returning to a tab that's been backgrounded for a while). Using
  // visibilitychange (not focus) avoids firing when the user merely
  // alt-tabs to another window with this tab still visible.
  useEffect(() => {
    if (!isAuthenticated || !accounts[0]) return;

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        invalidateTicketsCache();
        fetchTickets({ silent: true });
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, [isAuthenticated, accounts, fetchTickets]);

  // Hard refresh — busts the in-memory ticket cache, re-fetches the list, and
  // re-fetches the selected ticket if one is open. Backed by the same callback
  // used by visibilitychange but loud (sets the loading spinner) so the user
  // sees feedback. Local state for the spinning icon animation.
  const [refreshing, setRefreshing] = useState(false);
  const handleHardRefresh = useCallback(async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      invalidateTicketsCache();
      await fetchTickets();
      if (selectedTicket && accounts[0]) {
        try {
          const client = getGraphClient(instance, accounts[0]);
          const fresh = await getTicket(client, selectedTicket.id);
          setSelectedTicket(fresh);
        } catch (e) {
          console.error("Failed to refresh selected ticket:", e);
        }
      }
    } finally {
      setRefreshing(false);
    }
  }, [refreshing, fetchTickets, selectedTicket, accounts, instance]);

  // Show loading while MSAL initializes
  if (inProgress !== InteractionStatus.None) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <LoadingSpinner message="Authenticating..." size="large" />
      </div>
    );
  }

  // Show login screen if not authenticated
  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg-subtle">
        <div className="bg-bg-card p-8 rounded-lg shadow-lg text-center max-w-md">
          <h1 className="text-2xl font-bold text-text-primary mb-2">
            SkyPark Help Desk
          </h1>
          <p className="text-text-secondary mb-6">
            Sign in with your Microsoft account to continue.
          </p>
          <button
            onClick={handleLogin}
            className="inline-flex items-center gap-2.5 bg-brand-primary hover:bg-brand-primary-light text-white px-6 py-3 rounded-lg font-medium transition-colors"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
              <rect x="0" y="0" width="7" height="7" fill="#F25022" />
              <rect x="9" y="0" width="7" height="7" fill="#7FBA00" />
              <rect x="0" y="9" width="7" height="7" fill="#00A4EF" />
              <rect x="9" y="9" width="7" height="7" fill="#FFB900" />
            </svg>
            Sign in with Microsoft
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      {/* Header */}
      <header className="bg-bg-card border-b border-border px-3 sm:px-6 py-2 sm:py-3 flex items-center justify-between shrink-0 safe-area-inset">
        <div className="flex items-center gap-2 sm:gap-4">
          <h1 className="text-lg sm:text-xl font-semibold text-text-primary hidden sm:block">
            SkyPark Help Desk
          </h1>
          <h1 className="text-lg font-semibold text-text-primary sm:hidden">
            Help Desk
          </h1>
          {/* Manifest-driven "+ New" entry point. One creatable module → a single
              link (unchanged); add-on modules (e.g. CDW) make it a dropdown. */}
          <NewFormMenu permissions={permissions} />
          {/* Manifest-driven workspace switcher (Tickets · Purchase · CDW · …). */}
          <WorkspaceSwitcher />
        </div>
        <div className="flex items-center gap-2 sm:gap-4">
          {/* Role-gated work-queue pills. Approvals filters the in-page list (toggle);
              ordering/receiving navigate to their line-item pages. Grouped together
              with a 1px divider before the icon buttons. */}
          {(canApprove() || permissions?.isPurchaser || permissions?.isInventory) && (
            <div className="hidden sm:flex items-center gap-2">
              <PendingApprovalsBadge
                active={!!filters.approvalStatus && filters.approvalStatus.length > 0}
                onClick={handlePendingApprovalsClick}
              />
              <AwaitingOrderBadge />
              <AwaitingReceiptBadge />
              <div className="w-px h-[22px] bg-border mx-1" aria-hidden="true" />
            </div>
          )}
          <button
            type="button"
            onClick={handleHardRefresh}
            disabled={refreshing}
            title="Refresh tickets"
            aria-label="Refresh tickets"
            className="text-text-secondary hover:text-text-primary p-1.5 rounded transition-colors touch-manipulation disabled:opacity-50 disabled:cursor-wait"
          >
            <svg
              className={`w-5 h-5 ${refreshing ? "animate-spin" : ""}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
              />
            </svg>
          </button>
          <DarkModeToggle />
          <Link
            href="/help"
            className="text-sm text-text-secondary hover:text-text-primary p-1 touch-manipulation hidden sm:block"
          >
            Help
          </Link>
          {permissions?.role === "admin" && (
            <Link
              href="/settings"
              className="text-sm text-text-secondary hover:text-text-primary p-1 touch-manipulation hidden sm:block"
            >
              Settings
            </Link>
          )}
          <div className="flex items-center gap-2">
            <span className="text-sm text-text-secondary hidden md:block">
              {accounts[0]?.name || accounts[0]?.username}
            </span>
            {permissions && (
              <span
                className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                  permissions.role === "admin"
                    ? "bg-purple-100 text-purple-800"
                    : permissions.role === "support"
                    ? "bg-brand-primary/15 text-brand-primary"
                    : "bg-gray-100 text-gray-600"
                }`}
              >
                {permissions.role === "admin"
                  ? "Admin"
                  : permissions.role === "support"
                  ? "Support"
                  : "User"}
              </span>
            )}
          </div>
          <button
            onClick={handleLogout}
            className="text-sm text-text-secondary hover:text-text-primary p-1 touch-manipulation"
          >
            Sign out
          </button>
        </div>
      </header>

      {/* Main content */}
      <div className="flex-1 flex min-h-0">
        {/* Ticket list sidebar - hidden on mobile when viewing detail */}
        <aside
          className={`border-r border-border bg-bg-card overflow-hidden flex flex-col shrink-0 ${
            isMobile && mobileView === "detail" ? "hidden" : ""
          } ${isMobile ? "w-full" : ""}`}
          style={isMobile ? undefined : { width: sidebarWidth }}
        >
          {/* Filters */}
          <TicketFiltersComponent
            filters={filters}
            onFiltersChange={handleFiltersChange}
            totalCount={rbacFilteredTickets.length}
            filteredCount={filteredAndSortedTickets.length}
            archivedLoaded={archivedLoaded}
            loadingArchived={loadingArchived}
            onLoadArchived={loadArchivedTickets}
            tickets={rbacFilteredTickets}
            permissions={permissions}
          />

          {/* Bulk Action Toolbar (admin only) */}
          {permissions?.role === "admin" && checkedIds.size > 0 && (
            <BulkActionToolbar
              selectedIds={Array.from(checkedIds)}
              onClearSelection={clearBulkSelection}
              onActionComplete={handleBulkActionComplete}
              tickets={filteredAndSortedTickets}
            />
          )}

          {/* Ticket List */}
          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="p-4 text-center text-text-secondary">
                Loading tickets...
              </div>
            ) : error ? (
              <div className="p-6 text-center">
                <div className="text-red-500 mb-3">
                  <svg className="w-10 h-10 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                </div>
                <p className="text-sm text-text-secondary mb-4">{error}</p>
                <button
                  onClick={() => window.location.reload()}
                  className="text-sm text-brand-primary hover:underline"
                >
                  Try again
                </button>
              </div>
            ) : rbacLoading ? (
              <div className="p-4 text-center text-text-secondary">
                Loading permissions...
              </div>
            ) : (
              <>
                {/* Merged approvals view: when the "Awaiting Approval" filter is active,
                    surface pending purchase-request approvals (own list) as a distinct
                    block above the ticket approvals. */}
                {approvalsViewActive && <PurchaseApprovalsSection />}
                <TicketList
                  tickets={filteredAndSortedTickets}
                  selectedId={selectedTicket?.id}
                  onSelect={handleSelectTicket}
                  showCheckboxes={permissions?.role === "admin" && !isMobile}
                  checkedIds={checkedIds}
                  onToggleCheck={handleToggleCheck}
                />
              </>
            )}
          </div>
        </aside>

        {/* Resize handle - hidden on mobile */}
        {!isMobile && (
          <div
            onMouseDown={startResizing}
            className="w-1 cursor-col-resize hover:bg-brand-primary/30 active:bg-brand-primary/50 transition-colors shrink-0"
            title="Drag to resize"
          />
        )}

        {/* Ticket detail - hidden on mobile when viewing list */}
        <main className={`flex-1 bg-bg-subtle overflow-y-auto min-w-0 flex flex-col ${
          isMobile && mobileView === "list" ? "hidden" : ""
        }`}>
          {/* Mobile back button */}
          {isMobile && selectedTicket && (
            <div className="bg-bg-card border-b border-border px-4 py-2 shrink-0">
              <button
                onClick={() => setMobileView("list")}
                className="flex items-center gap-2 text-brand-primary font-medium touch-manipulation"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                Back to Tickets
              </button>
            </div>
          )}
          {selectedTicket ? (
            <div className="flex-1 overflow-y-auto">
              <TicketDetail
                ticket={selectedTicket}
                onUpdate={(updated) => {
                  setSelectedTicket(updated);
                  setTickets((prev) =>
                    prev.map((t) => (t.id === updated.id ? updated : t))
                  );
                }}
              />
            </div>
          ) : isMobile ? (
            <div className="h-full flex items-center justify-center text-text-secondary">
              <button
                onClick={() => setMobileView("list")}
                className="text-brand-primary font-medium"
              >
                ← View Tickets
              </button>
            </div>
          ) : (
            <WelcomePanel
              userName={accounts[0]?.name || accounts[0]?.username}
              permissions={permissions}
            />
          )}
        </main>
      </div>
    </div>
  );
}
