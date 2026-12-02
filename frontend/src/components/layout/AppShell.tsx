import { useState } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useTheme } from "@/contexts/ThemeContext";
import { collabApi } from "@/lib/api";
import { cn } from "@/lib/utils";
import {
  Activity,
  Bell,
  ChartBar,
  FileText,
  FolderKanban,
  GraduationCap,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  Moon,
  Settings,
  Shield,
  ShieldCheck,
  Sparkle,
  Sun,
  Target,
  Users,
  X,
} from "@/components/icons";

type IconType = typeof LayoutDashboard;
type NavItem = { to: string; label: string; icon: IconType; end?: boolean; badge?: number };
type NavGroup = { label: string; items: NavItem[] };

export function AppShell() {
  const { profile, signOut } = useAuth();
  const { theme, toggle } = useTheme();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const { data: notifications } = useQuery({
    queryKey: ["notifications", "unread"],
    queryFn: () => collabApi.notifications(true),
    refetchInterval: 60_000,
  });

  const unread = notifications?.length ?? 0;

  const groups: NavGroup[] = [
    {
      label: "Overview",
      items: [{ to: "/app/dashboard", label: "Dashboard", icon: LayoutDashboard }],
    },
    {
      label: "Workspace",
      items: [
        { to: "/app/projects", label: "My projects", icon: FolderKanban },
        { to: "/app/team", label: "My team", icon: Users },
        { to: "/app/tasks", label: "Tasks", icon: ListChecks },
      ],
    },
    {
      label: "Tracking",
      items: [
        { to: "/app/contributions", label: "Contributions", icon: Target },
        { to: "/app/activity", label: "Activity timeline", icon: Activity },
        { to: "/app/evidence", label: "Evidence", icon: ShieldCheck },
      ],
    },
    {
      label: "Intelligence",
      items: [
        { to: "/app/analysis", label: "Contribution analysis", icon: Sparkle },
        { to: "/app/analytics", label: "Analytics", icon: ChartBar },
      ],
    },
    {
      label: "Reporting",
      items: [{ to: "/app/reports", label: "Reports", icon: FileText }],
    },
    {
      label: "Preferences",
      items: [
        { to: "/app/notifications", label: "Notifications", icon: Bell, badge: unread },
        { to: "/app/integrations", label: "Integrations", icon: Sparkle },
        { to: "/app/settings", label: "Settings", icon: Settings },
      ],
    },
  ];

  if (profile?.role === "faculty" || profile?.role === "administrator") {
    groups.push({
      label: "Teaching",
      items: [{ to: "/faculty/dashboard", label: "Faculty workspace", icon: GraduationCap }],
    });
  }
  if (profile?.role === "administrator") {
    groups.push({
      label: "Administration",
      items: [{ to: "/app/admin", label: "Admin console", icon: Shield }],
    });
  }

  async function handleSignOut() {
    await signOut();
    navigate("/");
  }

  const sidebar = (
    <div className="flex h-full flex-col gap-6 overflow-y-auto p-4">
      <Link to="/app/dashboard" className="px-2 py-1" onClick={() => setMobileOpen(false)} aria-label="ChainedLens workspace">
        <Logo />
      </Link>

      <nav className="flex-1 space-y-5" aria-label="Workspace">
        {groups.map((group) => (
          <div key={group.label}>
            <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted-foreground/70">
              {group.label}
            </p>
            <ul className="mt-2 space-y-0.5">
              {group.items.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      cn(
                        "group flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors duration-200",
                        isActive
                          ? "bg-accent/10 text-foreground"
                          : "text-muted-foreground hover:bg-muted hover:text-foreground",
                      )
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <item.icon
                          className={cn(
                            "h-4 w-4 shrink-0 transition-colors",
                            isActive ? "text-accent" : "text-muted-foreground group-hover:text-foreground",
                          )}
                        />
                        <span className="flex-1 font-medium">{item.label}</span>
                        {item.badge ? (
                          <span className="rounded-md bg-accent px-2 py-0.5 text-xs font-semibold text-accent-foreground">
                            {item.badge}
                          </span>
                        ) : null}
                      </>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="rounded-2xl border border-border bg-card/60 p-3">
        <div className="flex items-center gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-accent/30 bg-accent/10 font-display text-sm font-semibold text-accent">
            {(profile?.full_name ?? "?").slice(0, 1).toUpperCase()}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{profile?.full_name ?? "Signed in"}</p>
            <p className="truncate text-xs text-muted-foreground">{profile?.email}</p>
          </div>
        </div>
        <Button variant="outline" size="sm" className="mt-3 w-full" onClick={handleSignOut}>
          <LogOut className="h-4 w-4" /> Sign out
        </Button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-border bg-card/30 lg:block">{sidebar}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 border-r border-border bg-background">
            <button
              type="button"
              className="absolute right-3 top-3 rounded-lg p-2 text-muted-foreground transition-colors duration-150 ease-smooth hover:bg-muted hover:text-foreground"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
            {sidebar}
          </aside>
        </div>
      )}

      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-background/80 px-4 backdrop-blur-xl sm:px-6">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" className="lg:hidden" onClick={() => setMobileOpen(true)} aria-label="Open navigation">
              <Menu className="h-5 w-5" />
            </Button>
            <span className="hidden text-sm text-muted-foreground lg:block">Contribution tracking workspace</span>
          </div>
          <div className="flex items-center gap-1">
            <Button variant="ghost" size="icon" onClick={toggle} aria-label="Toggle theme">
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
