"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import {
  LayoutDashboard,
  ClipboardList,
  Printer,
  Wallet,
  LogOut,
  ExternalLink,
  Sparkles,
  Users,
  MessageSquare,
  MailOpen,
} from "lucide-react";

interface NavItem {
  name: string;
  href: string;
  icon: React.ElementType;
  section: string;
  roles: ("ADMIN" | "FLOOR" | "CASHIER")[];
}

const ALL_NAV_ITEMS: NavItem[] = [
  {
    name: "Income & Reports",
    href: "/dashboard/admin",
    icon: LayoutDashboard,
    section: "Owner Control",
    roles: ["ADMIN"],
  },
  {
    name: "Detailing Services",
    href: "/dashboard/admin/services",
    icon: Sparkles,
    section: "Owner Control",
    roles: ["ADMIN"],
  },
  {
    name: "Staff & Role Access",
    href: "/dashboard/admin/staff",
    icon: Users,
    section: "Owner Control",
    roles: ["ADMIN"],
  },
  {
    name: "SMS & WhatsApp",
    href: "/dashboard/admin/marketing",
    icon: MessageSquare,
    section: "Owner Control",
    roles: ["ADMIN"],
  },
  {
    name: "Customer Inquiries",
    href: "/dashboard/admin/inquiries",
    icon: MailOpen,
    section: "Owner Control",
    roles: ["ADMIN"],
  },
  {
    name: "Floor Tablet Job Cards",
    href: "/dashboard/floor",
    icon: ClipboardList,
    section: "Floor & POS Operations",
    roles: ["FLOOR", "ADMIN"],
  },
  {
    name: "Cashier POS & 80mm Print",
    href: "/dashboard/cashier",
    icon: Printer,
    section: "Floor & POS Operations",
    roles: ["CASHIER", "ADMIN"],
  },
  {
    name: "Credit Ledger & Settlements",
    href: "/dashboard/cashier/credits",
    icon: Wallet,
    section: "Floor & POS Operations",
    roles: ["CASHIER", "ADMIN"],
  },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data: session } = useSession();

  const userRole = (session?.user?.role as "ADMIN" | "FLOOR" | "CASHIER") || "FLOOR";
  const visibleItems = ALL_NAV_ITEMS.filter((item) => item.roles.includes(userRole));
  const sections = Array.from(new Set(visibleItems.map((item) => item.section)));

  return (
    <div className="min-h-screen bg-[#0B111E] text-slate-100 flex flex-col md:flex-row">
      {/* Sidebar (Hidden on 80mm thermal print) */}
      <aside className="no-print w-full md:w-68 bg-[#101726] border-b md:border-b-0 md:border-r border-slate-800/80 flex flex-col justify-between shrink-0">
        <div className="p-5 space-y-6">
          {/* Brand Logo */}
          <div className="flex items-center gap-3 pb-4 border-b border-slate-800/80">
            <img
              src="/images/logo.png"
              alt="Thunder Shine Logo"
              className="w-11 h-11 rounded-xl object-cover border border-amber-500/40 shrink-0"
            />
            <div>
              <h1 className="text-base font-extrabold text-white tracking-tight">Thunder Shine</h1>
              <p className="text-[11px] font-semibold text-amber-500 uppercase">
                {userRole} Portal
              </p>
            </div>
          </div>

          {/* Role-Filtered Navigation */}
          <nav className="space-y-5">
            {sections.map((sectionName) => (
              <div key={sectionName} className="space-y-1.5">
                <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  {sectionName}
                </p>
                {visibleItems
                  .filter((item) => item.section === sectionName)
                  .map((item) => {
                    const Icon = item.icon;
                    const isActive = pathname === item.href;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                          isActive
                            ? "bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/10"
                            : "text-slate-300 hover:bg-slate-800/70 hover:text-white"
                        }`}
                      >
                        <Icon className="w-4 h-4 shrink-0" />
                        <span>{item.name}</span>
                      </Link>
                    );
                  })}
              </div>
            ))}
          </nav>
        </div>

        {/* User Footer & Logout */}
        <div className="p-4 border-t border-slate-800/80 space-y-3">
          <Link
            href="/"
            target="_blank"
            className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#0B111E] hover:bg-slate-900 text-xs text-slate-400 hover:text-white transition-colors"
          >
            <span>Public Booking Site</span>
            <ExternalLink className="w-3.5 h-3.5 text-amber-500" />
          </Link>

          <div className="flex items-center justify-between px-2">
            <div className="truncate">
              <p className="text-xs font-bold text-white truncate">
                {session?.user?.name || "Staff Member"}
              </p>
              <p className="text-[10px] text-slate-500 truncate">{session?.user?.email}</p>
            </div>
            <button
              type="button"
              onClick={() => signOut({ callbackUrl: "/login" })}
              className="p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 p-5 md:p-8 overflow-y-auto">{children}</main>
    </div>
  );
}