"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  List,
  Menu,
  PlusCircle,
  Sparkles,
  Users,
} from "lucide-react";

import { logoutAction } from "@/app/(dashboard)/actions";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

type DashboardShellProps = {
  children: React.ReactNode;
  userName: string;
  userEmail: string;
};

type NavigationItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
};

const navigationItems: NavigationItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: Home },
  { href: "/pos", label: "POS / Buat Order", icon: PlusCircle },
  { href: "/orders", label: "Orders", icon: List },
  { href: "/services", label: "Services", icon: Sparkles },
  { href: "/dashboard/customers", label: "Customers", icon: Users },
];

function isActivePath(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function getPageTitle(pathname: string) {
  const activeItem = navigationItems.find((item) =>
    isActivePath(pathname, item.href),
  );

  return activeItem?.label ?? "Laundry POS";
}

function getInitials(name: string) {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function SidebarNav({ pathname }: { pathname: string }) {
  return (
    <nav className="flex flex-1 flex-col gap-1.5">
      {navigationItems.map(({ href, label, icon: Icon }) => {
        const active = isActivePath(pathname, href);

        return (
          <Link
            key={href}
            href={href}
            className={cn(
              "group flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-medium transition-colors",
              active
                ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-sm"
                : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
            )}
          >
            <Icon
              className={cn(
                "size-4",
                active
                  ? "text-sidebar-primary-foreground"
                  : "text-sidebar-foreground/70 group-hover:text-sidebar-accent-foreground",
              )}
            />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function Sidebar({ pathname }: { pathname: string }) {
  return (
    <div className="flex h-full flex-col border-r border-sidebar-border bg-sidebar px-4 py-5 text-sidebar-foreground">
      <div className="mb-8 flex items-center gap-3 px-2">
        <div className="flex size-11 items-center justify-center rounded-2xl bg-sidebar-primary text-sidebar-primary-foreground shadow-sm shadow-sky-400/20">
          <Sparkles className="size-5" />
        </div>
        <div>
          <p className="text-sm font-semibold tracking-tight">Laundry POS</p>
          <p className="text-xs text-sidebar-foreground/65">Operator Console</p>
        </div>
      </div>
      <SidebarNav pathname={pathname} />
      <div className="mt-6 rounded-[1.6rem] border border-white/8 bg-white/5 p-4">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-sidebar-foreground/55">
          Shift Hari Ini
        </p>
        <p className="mt-2 text-sm font-medium text-sidebar-foreground">
          Pantau order masuk dan percepat proses checkout.
        </p>
      </div>
    </div>
  );
}

function UserMenu({
  userName,
  userEmail,
}: {
  userName: string;
  userEmail: string;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            className="h-10 gap-3 rounded-full border-border/70 px-2 pr-3"
          />
        }
      >
        <Avatar size="sm">
          <AvatarFallback>{getInitials(userName)}</AvatarFallback>
        </Avatar>
        <div className="hidden text-left sm:block">
          <p className="max-w-32 truncate text-sm font-medium text-foreground">
            {userName}
          </p>
        </div>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="px-3 py-2">
          <div className="space-y-1">
            <p className="text-sm font-medium text-foreground">{userName}</p>
            <p className="text-xs text-muted-foreground">{userEmail}</p>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <form action={logoutAction} className="p-1">
          <Button
            type="submit"
            variant="ghost"
            className="h-9 w-full justify-start rounded-md px-2 text-sm text-destructive hover:bg-destructive/10 hover:text-destructive"
          >
            Logout
          </Button>
        </form>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function MobileTabBar({ pathname }: { pathname: string }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border/70 bg-background/92 px-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-3 backdrop-blur lg:hidden">
      <nav className="grid grid-cols-5 gap-2 rounded-[1.6rem] bg-white/80 p-2 shadow-lg shadow-slate-200/40">
        {navigationItems.map(({ href, label, icon: Icon }) => {
          const active = isActivePath(pathname, href);

          return (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex flex-col items-center justify-center gap-1 rounded-[1.1rem] px-2 py-2 text-[11px] font-medium transition",
                active
                  ? "bg-primary text-primary-foreground shadow-sm"
                  : "text-muted-foreground hover:bg-muted/80 hover:text-foreground",
              )}
            >
              <Icon className="size-4" />
              <span className="truncate">{label.replace(" / Buat Order", "")}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

export function DashboardShell({
  children,
  userName,
  userEmail,
}: DashboardShellProps) {
  const pathname = usePathname();
  const pageTitle = getPageTitle(pathname);

  return (
    <div className="min-h-screen">
      <div className="grid min-h-screen lg:grid-cols-[272px_1fr]">
        <aside className="hidden lg:block">
          <Sidebar pathname={pathname} />
        </aside>

        <div className="flex min-w-0 flex-col">
          <header className="sticky top-0 z-30 border-b border-border/70 bg-background/88 backdrop-blur">
            <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6">
              <div className="flex min-w-0 items-center gap-3">
                <Sheet>
                  <SheetTrigger
                    render={
                      <Button
                        variant="outline"
                        size="icon"
                        className="lg:hidden"
                        aria-label="Buka menu navigasi"
                      />
                    }
                  >
                    <Menu className="size-4" />
                  </SheetTrigger>
                  <SheetContent side="left" className="w-[88vw] max-w-xs border-r-0 p-0">
                    <SheetHeader className="sr-only">
                      <SheetTitle>Menu navigasi</SheetTitle>
                      <SheetDescription>
                        Navigasi utama dashboard Laundry POS.
                      </SheetDescription>
                    </SheetHeader>
                    <Sidebar pathname={pathname} />
                  </SheetContent>
                </Sheet>

                <div className="min-w-0">
                  <p className="text-xs font-medium uppercase tracking-[0.22em] text-muted-foreground">
                    Control Panel
                  </p>
                  <h1 className="truncate text-lg font-semibold tracking-tight text-foreground">
                    {pageTitle}
                  </h1>
                </div>
              </div>

              <UserMenu userEmail={userEmail} userName={userName} />
            </div>
          </header>

          <main className="flex-1 px-4 pb-28 pt-4 sm:px-6 sm:pb-32 sm:pt-6 lg:pb-6">
            {children}
          </main>
        </div>
      </div>
      <MobileTabBar pathname={pathname} />
    </div>
  );
}
