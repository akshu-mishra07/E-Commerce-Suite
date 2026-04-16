import { useState } from "react";
import { useLocation } from "wouter";
import {
  useGetDashboardSummary,
  useGetRecentOrders,
  useGetTopProducts,
  useGetSalesByCategory,
} from "@workspace/api-client-react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  BarChart,
  Bar,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  CartesianGrid,
} from "recharts";
import { DollarSign, ShoppingBag, Package, Users, Clock, CheckCircle2, TrendingUp, Award } from "lucide-react";
import { api } from "@/lib/api";

const COLORS = ["#2563eb", "#7c3aed", "#22c55e", "#f59e0b", "#ef4444", "#06b6d4"];

const statusColor: Record<string, string> = {
  pending: "text-yellow-600 bg-yellow-50",
  confirmed: "text-blue-600 bg-blue-50",
  shipped: "text-indigo-600 bg-indigo-50",
  delivered: "text-green-600 bg-green-50",
  cancelled: "text-red-600 bg-red-50",
};

interface TimeSeriesPoint {
  date: string;
  revenue: number;
  orders: number;
  label: string;
}

export default function AdminDashboard() {
  const [, setLocation] = useLocation();
  const [tsDays, setTsDays] = useState(30);
  const { data: summary, isLoading: loadingSummary } = useGetDashboardSummary();
  const { data: recentOrders, isLoading: loadingOrders } = useGetRecentOrders();
  const { data: topProducts } = useGetTopProducts();
  const { data: salesByCategory } = useGetSalesByCategory();
  const { data: timeSeries = [] } = useQuery<TimeSeriesPoint[]>({
    queryKey: ["revenue-timeseries", tsDays],
    queryFn: () => api.get(`/dashboard/revenue-timeseries?days=${tsDays}`),
  });

  const stats = summary ? [
    { label: "Total Revenue", value: `₹${summary.totalRevenue.toLocaleString("en-IN")}`, icon: DollarSign, color: "text-primary bg-primary/10" },
    { label: "Total Orders", value: summary.totalOrders.toLocaleString(), icon: ShoppingBag, color: "text-accent bg-accent/10" },
    { label: "Total Products", value: summary.totalProducts.toLocaleString(), icon: Package, color: "text-green-600 bg-green-100" },
    { label: "Total Users", value: summary.totalUsers.toLocaleString(), icon: Users, color: "text-amber-600 bg-amber-100" },
    { label: "Pending Orders", value: summary.pendingOrders.toLocaleString(), icon: Clock, color: "text-yellow-600 bg-yellow-100" },
    { label: "Completed Orders", value: summary.completedOrders.toLocaleString(), icon: CheckCircle2, color: "text-green-600 bg-green-100" },
    { label: "Revenue This Month", value: `₹${summary.revenueThisMonth.toLocaleString("en-IN")}`, icon: TrendingUp, color: "text-primary bg-primary/10" },
    { label: "Orders This Month", value: summary.ordersThisMonth.toLocaleString(), icon: Award, color: "text-accent bg-accent/10" },
  ] : [];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold" data-testid="page-title-admin">Admin Dashboard</h1>
        <p className="text-muted-foreground text-sm mt-1">Overview of your store performance</p>
      </div>

      {/* Stats Grid */}
      {loadingSummary ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl" />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map(({ label, value, icon: Icon, color }) => (
            <Card key={label} className="shadow-xs">
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs text-muted-foreground font-medium uppercase tracking-wide">{label}</p>
                    <p className="text-2xl font-bold mt-1" data-testid={`stat-${label.toLowerCase().replace(/\s+/g, "-")}`}>{value}</p>
                  </div>
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${color}`}>
                    <Icon className="w-5 h-5" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Revenue Time-Series Chart */}
      <Card className="shadow-xs">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-base">Revenue Over Time</CardTitle>
          <div className="flex gap-1.5">
            {[7, 14, 30, 90].map(d => (
              <button
                key={d}
                onClick={() => setTsDays(d)}
                className={`text-xs px-2.5 py-1 rounded-lg font-medium transition-colors ${tsDays === d ? "bg-primary text-white" : "bg-muted hover:bg-muted/80"}`}
              >
                {d}d
              </button>
            ))}
          </div>
        </CardHeader>
        <CardContent>
          {timeSeries.length > 0 ? (
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={timeSeries} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#2563eb" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#2563eb" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="label" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} interval={Math.ceil(timeSeries.length / 8)} />
                <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={(v: number) => v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`} />
                <Tooltip
                  formatter={(v: number) => [`₹${v.toLocaleString("en-IN")}`, "Revenue"]}
                  labelFormatter={(l: string) => l}
                  contentStyle={{ borderRadius: "8px", border: "1px solid #e2e8f0", fontSize: 12 }}
                />
                <Area type="monotone" dataKey="revenue" stroke="#2563eb" strokeWidth={2} fill="url(#revenueGrad)" dot={false} activeDot={{ r: 4 }} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[240px] flex items-center justify-center text-muted-foreground text-sm">No revenue data for this period</div>
          )}
        </CardContent>
      </Card>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Products */}
        <Card className="shadow-xs">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Top Selling Products</CardTitle>
          </CardHeader>
          <CardContent>
            {topProducts && topProducts.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={topProducts.slice(0, 6)} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} tickFormatter={(v: string) => v.length > 12 ? v.slice(0, 12) + "…" : v} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(v: number) => [v, "Units Sold"]} />
                  <Bar dataKey="totalSold" fill="#2563eb" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[220px] flex items-center justify-center text-muted-foreground text-sm">No sales data yet</div>
            )}
          </CardContent>
        </Card>

        {/* Sales by Category */}
        <Card className="shadow-xs">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Sales by Category</CardTitle>
          </CardHeader>
          <CardContent>
            {salesByCategory && salesByCategory.length > 0 ? (
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={salesByCategory} cx="50%" cy="50%" innerRadius={50} outerRadius={80} dataKey="totalSales" nameKey="categoryName">
                    {salesByCategory.map((_, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v: number) => [`₹${v.toLocaleString("en-IN")}`, "Revenue"]} />
                  <Legend iconSize={10} iconType="circle" formatter={(value: string) => value.length > 12 ? value.slice(0, 12) + "…" : value} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-[220px] flex items-center justify-center text-muted-foreground text-sm">No category data yet</div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Orders */}
      <Card className="shadow-xs">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-base">Recent Orders</CardTitle>
          <button className="text-xs text-primary hover:underline" onClick={() => setLocation("/admin/orders")} data-testid="btn-view-all-orders">
            View All
          </button>
        </CardHeader>
        <CardContent>
          {loadingOrders ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 rounded-lg" />)}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left text-xs font-semibold text-muted-foreground py-2 pr-4">Order</th>
                    <th className="text-left text-xs font-semibold text-muted-foreground py-2 pr-4">Customer</th>
                    <th className="text-left text-xs font-semibold text-muted-foreground py-2 pr-4">Amount</th>
                    <th className="text-left text-xs font-semibold text-muted-foreground py-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentOrders?.slice(0, 8).map((order) => (
                    <tr key={order.id} className="border-b border-border/50 hover:bg-muted/30 transition-colors cursor-pointer" onClick={() => setLocation(`/orders/${order.id}`)} data-testid={`admin-order-row-${order.id}`}>
                      <td className="py-3 pr-4 font-medium">#{order.id}</td>
                      <td className="py-3 pr-4 text-muted-foreground">{order.userName || "Guest"}</td>
                      <td className="py-3 pr-4 font-semibold">₹{order.totalAmount.toLocaleString("en-IN")}</td>
                      <td className="py-3">
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${statusColor[order.status] ?? "text-gray-600 bg-gray-50"}`}>
                          {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {(!recentOrders || recentOrders.length === 0) && (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-muted-foreground">No orders yet</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
