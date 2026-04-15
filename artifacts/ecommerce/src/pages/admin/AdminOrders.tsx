import { useState } from "react";
import { useListOrders, useUpdateOrderStatus, getListOrdersQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { useLocation } from "wouter";

const statusColor: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  confirmed: "bg-blue-100 text-blue-800",
  processing: "bg-blue-100 text-blue-800",
  shipped: "bg-indigo-100 text-indigo-800",
  delivered: "bg-green-100 text-green-800",
  cancelled: "bg-red-100 text-red-800",
};

const orderStatuses = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"];

export default function AdminOrders() {
  const [, setLocation] = useLocation();
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const queryClient = useQueryClient();

  const params = { page: 1, limit: 50, status: statusFilter === "all" ? undefined : statusFilter };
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

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold" data-testid="page-title-admin-orders">Orders</h1>
          <p className="text-muted-foreground text-sm">{data?.total ?? 0} total orders</p>
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter} data-testid="select-order-status-filter">
          <SelectTrigger className="w-36">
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
                <th className="text-left text-xs font-semibold text-muted-foreground py-3 px-4 hidden md:table-cell">Payment</th>
                <th className="text-left text-xs font-semibold text-muted-foreground py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody>
              {data?.orders.map((order) => (
                <tr key={order.id} className="border-b border-border/50 hover:bg-muted/20 transition-colors" data-testid={`admin-order-row-${order.id}`}>
                  <td className="py-3 px-4">
                    <button className="font-medium text-primary hover:underline text-left" onClick={() => setLocation(`/orders/${order.id}`)} data-testid={`link-order-${order.id}`}>
                      #{order.id}
                    </button>
                    <p className="text-xs text-muted-foreground">{new Date(order.createdAt).toLocaleDateString("en-IN")}</p>
                  </td>
                  <td className="py-3 px-4 text-muted-foreground hidden sm:table-cell">{order.userName || "Guest"}</td>
                  <td className="py-3 px-4 font-semibold">₹{order.totalAmount.toLocaleString("en-IN")}</td>
                  <td className="py-3 px-4 hidden md:table-cell">
                    <Badge variant={order.paymentStatus === "paid" ? "secondary" : "outline"} className="text-xs capitalize">
                      {order.paymentStatus}
                    </Badge>
                  </td>
                  <td className="py-3 px-4">
                    <Select value={order.status} onValueChange={(v) => handleStatusChange(order.id, v)}>
                      <SelectTrigger className="h-7 text-xs w-32" data-testid={`select-order-status-${order.id}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {orderStatuses.map(s => (
                          <SelectItem key={s} value={s} className="text-xs">
                            {s.charAt(0).toUpperCase() + s.slice(1)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </td>
                </tr>
              ))}
              {data?.orders.length === 0 && (
                <tr><td colSpan={5} className="py-10 text-center text-muted-foreground">No orders found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
