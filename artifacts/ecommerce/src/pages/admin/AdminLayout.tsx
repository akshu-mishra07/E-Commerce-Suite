import { Link, useLocation } from "wouter";
import { type ReactNode } from "react";
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Users,
  Tag,
  ChevronRight,
  Percent,
  RotateCcw,
  Star,
} from "lucide-react";

const navItems = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/orders", label: "Orders", icon: ShoppingBag },
  { href: "/admin/users", label: "Users", icon: Users },
  { href: "/admin/categories", label: "Categories", icon: Tag },
  { href: "/admin/coupons", label: "Coupons", icon: Percent },
  { href: "/admin/returns", label: "Returns", icon: RotateCcw },
  { href: "/admin/reviews", label: "Reviews", icon: Star },
];

export default function AdminLayout({ children }: { children: ReactNode }) {
  const [location] = useLocation();

  return (
    <div className="flex min-h-[calc(100vh-64px)]">
      {/* Sidebar */}
      <aside className="w-56 bg-sidebar text-sidebar-foreground border-r border-sidebar-border shrink-0 hidden md:block">
        <div className="px-3 py-4">
          <p className="text-xs font-semibold text-sidebar-foreground/50 uppercase tracking-wider px-3 mb-2">Admin Panel</p>
          <nav className="space-y-0.5">
            {navItems.map(({ href, label, icon: Icon }) => {
              const isActive = location === href || (href !== "/admin" && location.startsWith(href));
              return (
                <Link key={href} href={href}>
                  <div
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                      isActive
                        ? "bg-sidebar-accent text-sidebar-accent-foreground"
                        : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
                    }`}
                    data-testid={`admin-nav-${label.toLowerCase()}`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    {label}
                    {isActive && <ChevronRight className="w-3 h-3 ml-auto" />}
                  </div>
                </Link>
              );
            })}
          </nav>
        </div>
      </aside>

      {/* Mobile Nav */}
      <div className="md:hidden w-full overflow-x-auto bg-sidebar text-sidebar-foreground">
        <div className="flex gap-1 px-3 py-2">
          {navItems.map(({ href, label, icon: Icon }) => {
            const isActive = location === href || (href !== "/admin" && location.startsWith(href));
            return (
              <Link key={href} href={href}>
                <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${isActive ? "bg-sidebar-accent" : "opacity-70"}`}>
                  <Icon className="w-3.5 h-3.5" />
                  {label}
                </div>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 p-6 overflow-y-auto">
        {children}
      </main>
    </div>
  );
}
