"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { logoutToLanding } from "@/app/_actions/auth";
import { BRAND_NAME, PawIcon } from "@/app/_components/brand";
import { requestNewPost } from "@/app/_components/new-post-trigger";
import type { SidebarUser } from "@/app/_data/session";

type SidebarPanel = "staff" | "family";

interface SidebarProps {
  user: SidebarUser;
  panel: SidebarPanel;
  // Nombre de la guardería para el subtítulo del panel staff (por sesión);
  // el panel familia muestra "Familia" y no lo necesita.
  daycareName?: string;
}

interface SidebarContentProps extends SidebarProps {
  onNavigate?: () => void;
}

interface NavItem {
  href: string;
  label: string;
  icon: ReactNode;
}

function PlusIcon() {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="#fff"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

function MenuIcon() {
  return (
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 6h16M4 12h16M4 18h16" />
    </svg>
  );
}

function HomeIcon() {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 9.5 12 3l9 6.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />
    </svg>
  );
}

function UsersIcon() {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="9" cy="7" r="3" />
      <circle cx="17" cy="9" r="2.4" />
      <path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 20a5 5 0 0 1 5.5-4.9" />
    </svg>
  );
}

function BuildingIcon() {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M6 22V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18Z" />
      <path d="M6 12H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2" />
      <path d="M18 9h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-2" />
      <path d="M10 6h4M10 10h4M10 14h4M10 18h4" />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  );
}

function BellIcon() {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0" />
    </svg>
  );
}

function UserIcon() {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

function LogoutIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9" />
    </svg>
  );
}

// Nav por panel: el rol ya está garantizado por el proxy (/staff/* solo
// staff/admin, /family/* solo parent).
const navItemsByPanel: Record<SidebarPanel, NavItem[]> = {
  staff: [
    { href: "/staff", label: "Feed", icon: <HomeIcon /> },
    { href: "/staff/kids", label: "Niños", icon: <UsersIcon /> },
    { href: "/staff/announcements", label: "Avisos", icon: <BellIcon /> },
    { href: "/account", label: "Mi cuenta", icon: <UserIcon /> },
  ],
  family: [
    { href: "/family", label: "Feed", icon: <HomeIcon /> },
    { href: "/family/daily-summary", label: "Resumen del día", icon: <SunIcon /> },
    { href: "/family/kids", label: "Mis hijos", icon: <UsersIcon /> },
    { href: "/family/daycare", label: "Guardería", icon: <BuildingIcon /> },
    { href: "/account", label: "Mi cuenta", icon: <UserIcon /> },
  ],
};

function panelHomeHref(panel: SidebarPanel): string {
  return panel === "staff" ? "/staff" : "/family";
}

function isActivePath(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function SidebarContent({
  user,
  panel,
  daycareName,
  onNavigate,
}: SidebarContentProps) {
  const router = useRouter();
  const pathname = usePathname();
  const navItems = navItemsByPanel[panel];
  // El item activo es el de href más largo que prefija el pathname:
  // en /staff/kids se resalta "Niños", no "Feed".
  const activeHref =
    navItems
      .filter((item) => isActivePath(pathname, item.href))
      .map((item) => item.href)
      .sort((a, b) => b.length - a.length)[0] ?? "";

  async function handleLogout() {
    // Server action (ver app/_actions/auth.ts): un push("/") reutilizaría el
    // redirect "/" → panel que cacheó el login.
    await logoutToLanding();
  }

  return (
    <>
      <Link
        href={panelHomeHref(panel)}
        onClick={onNavigate}
        className="flex items-center gap-[11px] px-2 pb-[22px] pt-1"
      >
        <div className="flex size-[38px] flex-none items-center justify-center rounded-xl bg-[linear-gradient(155deg,#F8C3A8,#F2937A)]">
          <PawIcon />
        </div>
        <div>
          <div className="font-display text-[17px] font-semibold leading-none text-ink">
            {BRAND_NAME}
          </div>
          <div className="mt-0.5 text-[11.5px] text-muted-strong">
            {panel === "family" ? "Familia" : daycareName}
          </div>
        </div>
      </Link>

      {panel === "staff" && (
        <button
          type="button"
          onClick={() => {
            requestNewPost();
            if (pathname !== "/staff") {
              router.push("/staff");
            }
            onNavigate?.();
          }}
          className="mb-[18px] flex w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] border-none bg-[linear-gradient(180deg,#F4977E,#EE8164)] p-3 text-[14.5px] font-extrabold text-white shadow-[0_8px_18px_-8px_rgba(238,129,100,0.75)]"
        >
          <PlusIcon />
          Nueva publicación
        </button>
      )}

      <nav className="flex flex-1 flex-col gap-1">
        {navItems.map((item) => {
          const isActive = activeHref === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              className={
                isActive
                  ? "flex items-center gap-3 rounded-xl bg-accent-ghost px-3 py-[11px] text-[14.5px] font-extrabold text-accent"
                  : "flex items-center gap-3 rounded-xl bg-transparent px-3 py-[11px] text-[14.5px] font-semibold text-[#6E6359]"
              }
            >
              {item.icon}
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-2.5 border-t border-border pt-3.5">
        <div className="flex items-center gap-[11px] px-2 py-1.5">
          <div className="flex size-[38px] flex-none items-center justify-center rounded-full bg-[#F2937A] font-display text-[16px] font-semibold text-white">
            {user.initial}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[14px] font-extrabold text-ink">
              {user.name}
            </div>
            <div className="text-[12px] text-muted-strong">{user.role}</div>
          </div>
          <button
            type="button"
            title="Cerrar sesión"
            onClick={handleLogout}
            className="flex size-8 flex-none cursor-pointer items-center justify-center rounded-[10px] bg-cream text-[#94887B]"
          >
            <LogoutIcon />
          </button>
        </div>
      </div>
    </>
  );
}

export function Sidebar({ user, panel, daycareName }: SidebarProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-surface px-4 lg:hidden">
        <button
          type="button"
          aria-label="Abrir menú"
          aria-expanded={open}
          onClick={() => setOpen(true)}
          className="flex size-9 flex-none items-center justify-center rounded-[10px] text-[#6E6359]"
        >
          <MenuIcon />
        </button>
        <Link href={panelHomeHref(panel)} className="flex items-center gap-2.5">
          <div className="flex size-8 flex-none items-center justify-center rounded-lg bg-[linear-gradient(155deg,#F8C3A8,#F2937A)]">
            <PawIcon />
          </div>
          <span className="font-display text-[16px] font-semibold text-ink">
            {BRAND_NAME}
          </span>
        </Link>
      </header>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-black/40"
            onClick={() => setOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 flex w-[248px] flex-col border-r border-border bg-surface px-4 py-6">
            <SidebarContent
              user={user}
              panel={panel}
              daycareName={daycareName}
              onNavigate={() => setOpen(false)}
            />
          </div>
        </div>
      )}

      <aside className="sticky top-0 hidden h-screen w-[248px] flex-none flex-col border-r border-border bg-surface px-4 py-6 lg:flex">
        <SidebarContent user={user} panel={panel} daycareName={daycareName} />
      </aside>
    </>
  );
}
