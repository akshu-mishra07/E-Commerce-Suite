import { Link, useLocation } from "wouter";
import { ShoppingCart, User, Package, LayoutDashboard, LogOut, Menu, X, Search, Bell, Heart, GitCompare, Zap, Tag, RotateCcw } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useGetCart } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { api, type Notification, type SearchSuggestion } from "@/lib/api";
import { useQuery, useQueryClient } from "@tanstack/react-query";

function NotificationBell() {
  const { data, refetch } = useQuery<{ notifications: Notification[]; unreadCount: number }>({
    queryKey: ["notifications"],
    queryFn: () => api.get("/notifications"),
    refetchInterval: 30000,
  });
  const qc = useQueryClient();
  const [, setLocation] = useLocation();
  const unread = data?.unreadCount ?? 0;
  const items = data?.notifications ?? [];

  const markRead = async (id: number) => {
    await api.patch(`/notifications/${id}/read`, {});
    qc.invalidateQueries({ queryKey: ["notifications"] });
  };

  const markAllRead = async () => {
    await api.patch("/notifications/read-all", {});
    qc.invalidateQueries({ queryKey: ["notifications"] });
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative" data-testid="btn-notifications">
          <Bell className="w-5 h-5" />
          {unread > 0 && (
            <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 max-h-96 overflow-y-auto">
        <div className="flex items-center justify-between px-3 py-2 border-b">
          <p className="font-semibold text-sm">Notifications</p>
          {unread > 0 && (
            <button onClick={markAllRead} className="text-xs text-primary hover:underline">Mark all read</button>
          )}
        </div>
        {items.length === 0 && (
          <div className="px-3 py-6 text-center text-sm text-muted-foreground">No notifications yet</div>
        )}
        {items.map(n => (
          <div
            key={n.id}
            onClick={() => { markRead(n.id); if (n.link) setLocation(n.link); }}
            className={`px-3 py-3 border-b last:border-0 cursor-pointer hover:bg-muted/50 transition-colors ${!n.isRead ? "bg-primary/5" : ""}`}
          >
            <div className="flex items-start gap-2">
              {!n.isRead && <span className="mt-1.5 w-2 h-2 rounded-full bg-primary shrink-0" />}
              {n.isRead && <span className="mt-1.5 w-2 h-2 shrink-0" />}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{n.title}</p>
                <p className="text-xs text-muted-foreground line-clamp-2">{n.message}</p>
                <p className="text-xs text-muted-foreground mt-1">{new Date(n.createdAt).toLocaleDateString("en-IN")}</p>
              </div>
            </div>
          </div>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function SearchBar() {
  const [q, setQ] = useState("");
  const [focused, setFocused] = useState(false);
  const [, setLocation] = useLocation();
  const wrapRef = useRef<HTMLDivElement>(null);

  const { data } = useQuery<SearchSuggestion>({
    queryKey: ["search-suggestions", q],
    queryFn: () => api.get(`/search/suggestions?q=${encodeURIComponent(q)}`),
    enabled: q.trim().length >= 2,
    staleTime: 5000,
  });

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setFocused(false);
      }
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const handleSearch = () => {
    if (q.trim()) { setLocation(`/products?search=${encodeURIComponent(q.trim())}`); setQ(""); setFocused(false); }
  };

  const showDropdown = focused && q.trim().length >= 2 && (data?.products.length || data?.categories.length);

  return (
    <div ref={wrapRef} className="relative hidden md:block w-64">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          className="pl-9 pr-4 h-9 text-sm"
          placeholder="Search products..."
          value={q}
          onChange={e => setQ(e.target.value)}
          onFocus={() => setFocused(true)}
          onKeyDown={e => e.key === "Enter" && handleSearch()}
          data-testid="input-search"
        />
      </div>
      {showDropdown ? (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-border rounded-xl shadow-lg z-50 overflow-hidden">
          {data!.categories.length > 0 && (
            <div>
              <p className="px-3 py-1.5 text-xs font-semibold text-muted-foreground bg-muted/40">Categories</p>
              {data!.categories.map(c => (
                <button key={c.id} onClick={() => { setLocation(`/products?category=${c.id}`); setQ(""); setFocused(false); }}
                  className="w-full px-3 py-2 text-sm text-left hover:bg-muted flex items-center gap-2">
                  <Tag className="w-3.5 h-3.5 text-muted-foreground" />
                  {c.name}
                </button>
              ))}
            </div>
          )}
          {data!.products.length > 0 && (
            <div>
              <p className="px-3 py-1.5 text-xs font-semibold text-muted-foreground bg-muted/40">Products</p>
              {data!.products.map(p => (
                <button key={p.id} onClick={() => { setLocation(`/products/${p.id}`); setQ(""); setFocused(false); }}
                  className="w-full px-3 py-2 text-sm text-left hover:bg-muted flex items-center gap-2">
                  <img src={p.imageUrl} alt={p.name} className="w-8 h-8 rounded object-cover shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="truncate font-medium">{p.name}</p>
                    <p className="text-xs text-muted-foreground">₹{p.price.toLocaleString("en-IN")}</p>
                  </div>
                </button>
              ))}
            </div>
          )}
          <button onClick={handleSearch} className="w-full px-3 py-2 text-sm text-primary font-medium hover:bg-muted border-t border-border text-left">
            Search all results for "{q}"
          </button>
        </div>
      ) : null}
    </div>
  );
}

export default function Navbar() {
  const { user, logout, isAuthenticated, isAdmin } = useAuth();
  const [location, setLocation] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { data: cart } = useGetCart({ query: { enabled: isAuthenticated } });

  const cartCount = cart?.totalItems ?? 0;

  return (
    <nav className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-border shadow-xs" data-testid="navbar">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-4">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2 font-bold text-xl text-primary shrink-0" data-testid="logo-link">
            <Package className="w-6 h-6" />
            <span>ShopEase</span>
          </Link>

          {/* Search */}
          <SearchBar />

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-5 shrink-0">
            <Link href="/products" className={`text-sm font-medium transition-colors hover:text-primary ${location.startsWith("/products") && !location.includes("/products/") ? "text-primary" : "text-muted-foreground"}`} data-testid="nav-products">
              Products
            </Link>
            <Link href="/deals" className={`text-sm font-medium transition-colors hover:text-primary flex items-center gap-1 ${location === "/deals" ? "text-primary" : "text-muted-foreground"}`}>
              <Zap className="w-3.5 h-3.5" /> Deals
            </Link>
            {isAdmin && (
              <Link href="/admin" className={`text-sm font-medium transition-colors hover:text-primary ${location.startsWith("/admin") ? "text-primary" : "text-muted-foreground"}`} data-testid="nav-admin">
                Admin
              </Link>
            )}
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-1 shrink-0">
            {isAuthenticated && (
              <>
                <NotificationBell />
                <Button variant="ghost" size="icon" onClick={() => setLocation("/wishlist")} title="Wishlist" data-testid="btn-wishlist">
                  <Heart className="w-5 h-5" />
                </Button>
                <Button variant="ghost" size="icon" onClick={() => setLocation("/compare")} title="Compare" data-testid="btn-compare">
                  <GitCompare className="w-5 h-5" />
                </Button>
                <Button variant="ghost" size="icon" className="relative" onClick={() => setLocation("/cart")} data-testid="btn-cart">
                  <ShoppingCart className="w-5 h-5" />
                  {cartCount > 0 && (
                    <span className="absolute -top-1 -right-1 bg-primary text-primary-foreground text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold" data-testid="cart-badge">
                      {cartCount > 99 ? "99+" : cartCount}
                    </span>
                  )}
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" data-testid="btn-user-menu">
                      <User className="w-5 h-5" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-52">
                    <div className="px-3 py-2">
                      <p className="text-sm font-semibold" data-testid="text-username">{user?.name}</p>
                      <p className="text-xs text-muted-foreground">{user?.email}</p>
                    </div>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => setLocation("/profile")} data-testid="menu-profile">
                      <User className="w-4 h-4 mr-2" />
                      My Profile
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setLocation("/orders")} data-testid="menu-orders">
                      <Package className="w-4 h-4 mr-2" />
                      My Orders
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setLocation("/returns")} data-testid="menu-returns">
                      <RotateCcw className="w-4 h-4 mr-2" />
                      Returns
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => setLocation("/wishlist")} data-testid="menu-wishlist">
                      <Heart className="w-4 h-4 mr-2" />
                      Wishlist
                    </DropdownMenuItem>
                    {isAdmin && (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem onClick={() => setLocation("/admin")} data-testid="menu-admin">
                          <LayoutDashboard className="w-4 h-4 mr-2" />
                          Admin Dashboard
                        </DropdownMenuItem>
                      </>
                    )}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={logout} className="text-destructive" data-testid="btn-logout">
                      <LogOut className="w-4 h-4 mr-2" />
                      Logout
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </>
            )}

            {!isAuthenticated && (
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" onClick={() => setLocation("/login")} data-testid="btn-login">Login</Button>
                <Button size="sm" onClick={() => setLocation("/register")} data-testid="btn-register">Register</Button>
              </div>
            )}

            <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setMobileOpen(!mobileOpen)} data-testid="btn-mobile-menu">
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </Button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileOpen && (
          <div className="md:hidden py-4 border-t border-border space-y-1">
            <Link href="/products" className="block px-3 py-2 text-sm font-medium hover:text-primary" onClick={() => setMobileOpen(false)} data-testid="mobile-nav-products">Products</Link>
            <Link href="/deals" className="block px-3 py-2 text-sm font-medium hover:text-primary" onClick={() => setMobileOpen(false)}>Flash Deals</Link>
            {isAuthenticated && (
              <>
                <Link href="/orders" className="block px-3 py-2 text-sm font-medium hover:text-primary" onClick={() => setMobileOpen(false)}>My Orders</Link>
                <Link href="/wishlist" className="block px-3 py-2 text-sm font-medium hover:text-primary" onClick={() => setMobileOpen(false)}>Wishlist</Link>
                <Link href="/profile" className="block px-3 py-2 text-sm font-medium hover:text-primary" onClick={() => setMobileOpen(false)}>Profile</Link>
                <Link href="/returns" className="block px-3 py-2 text-sm font-medium hover:text-primary" onClick={() => setMobileOpen(false)}>Returns</Link>
              </>
            )}
            {isAdmin && (
              <Link href="/admin" className="block px-3 py-2 text-sm font-medium hover:text-primary" onClick={() => setMobileOpen(false)}>Admin Dashboard</Link>
            )}
          </div>
        )}
      </div>
    </nav>
  );
}
