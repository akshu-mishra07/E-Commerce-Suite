import { useState } from "react";
import { useListOrders, useUpdateOrderStatus, getListOrdersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useLocation } from "wouter";
import { Truck, Eye, Search } from "lucide-react";
import { Input } from "@/components/ui/input";

const statusColor: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  confirmed: "bg-blue-100 text-blue-800",
  processing: "bg-purple-100 text-purple-800",
  shipped: "bg-indigo-100 text-indigo-800",
  delivered: "bg-green-100 text-green-800",
  cancelled: "bg-red-100 text-red-800",
};

const orderStatuses = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"];

export default function AdminOrders() {
  const [, setLocation] = useLocation();
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const queryClient = useQueryClient();

  const params = { page: 1, limit: 100, status: statusFilter === "all" ? undefined : statusFilter };
  const { data, isLoading } = useListOrders(params, { query: { queryKey: getListOrdersQueryKey(params) } });
  const updateStatus = useUpdateOrderStatus();

  const handleStatusChange = (orderId: number, newStatus: string) => {
    updateStatus.mutate({ id: orderId, data: { status: newStatus } }, {
      onSuccess: () => {
        toast.success("Order status updated");
        queryClient.invalidateQueries({ queryKey: getListOrdersQueryKey(params) });
      },
      onError: () => toast.error("Failed to update status"),
    });
  };

  const orders = (data?.orders ?? []).filter(o => {
    if (!search) return true;
    const s = search.toLowerCase();
    return String(o.id).includes(s) || (o.userName ?? "").toLowerCase().includes(s);
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold" data-testid="page-title-admin-orders">Orders</h1>
          <p className="text-muted-foreground text-sm">{data?.total ?? 0} total orders</p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search by order # or customer" className="pl-9" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="All Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            {orderStatuses.map(s => <SelectItem key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)}
        </div>
      ) : (
        <div className="bg-card border border-card-border rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="text-left text-xs font-semibold text-muted-foreground py-3 px-4">Order</th>
                <th className="text-left text-xs font-semibold text-muted-foreground py-3 px-4 hidden sm:table-cell">Customer</th>
                <th className="text-left text-xs font-semibold text-muted-foreground py-3 px-4">Amount</th>
                <th className="text-left text-xs font-semibold text-muted-foreground py-3 px-4 hidden md:table-cell">Tracking</th>
                <th className="text-left text-xs font-semibold text-muted-foreground py-3 px-4">Status</th>
                <th className="text-left text-xs font-semibold text-muted-foreground py-3 px-4">Actions</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => {
                const trackingNumber = (order as any).trackingNumber;
                return (
                  <tr key={order.id} className="border-b border-border/50 hover:bg-muted/20 transition-colors" data-testid={`admin-order-row-${order.id}`}>
                    <td className="py-3 px-4">
                      <p className="font-medium">#{order.id}</p>
                      <p className="text-xs text-muted-foreground">{new Date(order.createdAt).toLocaleDateString("en-IN")}</p>
                    </td>
                    <td className="py-3 px-4 text-muted-foreground hidden sm:table-cell">{order.userName || "Guest"}</td>
                    <td className="py-3 px-4 font-semibold">₹{order.totalAmount.toLocaleString("en-IN")}</td>
                    <td className="py-3 px-4 hidden md:table-cell">
                      {trackingNumber ? (
                        <div className="flex items-center gap-1.5">
                          <Truck className="w-3.5 h-3.5 text-indigo-600" />
                          <span className="font-mono text-xs text-indigo-700 font-medium">{trackingNumber}</span>
                        </div>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <Select value={order.status} onValueChange={(v) => handleStatusChange(order.id, v)}>
                        <SelectTrigger className="h-7 text-xs w-32" data-testid={`select-order-status-${order.id}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {orderStatuses.map(s => (
                            <SelectItem key={s} value={s} className="text-xs capitalize">
                              {s.charAt(0).toUpperCase() + s.slice(1)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </td>
                    <td className="py-3 px-4">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs gap-1.5"
                        onClick={() => setLocation(`/admin/orders/${order.id}`)}
                        data-testid={`btn-manage-order-${order.id}`}
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Manage
                      </Button>
                    </td>
                  </tr>
                );
              })}
              {orders.length === 0 && (
                <tr><td colSpan={6} className="py-10 text-center text-muted-foreground">No orders found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
