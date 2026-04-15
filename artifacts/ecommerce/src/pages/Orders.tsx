import { Link } from "wouter";
import { useListOrders, getListOrdersQueryKey } from "@workspace/api-client-react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Package, ArrowRight } from "lucide-react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";

const statusColor: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800",
  confirmed: "bg-blue-100 text-blue-800",
  processing: "bg-blue-100 text-blue-800",
  shipped: "bg-indigo-100 text-indigo-800",
  delivered: "bg-green-100 text-green-800",
  cancelled: "bg-red-100 text-red-800",
};

export default function Orders() {
  const [, setLocation] = useLocation();
  const params = { page: 1, limit: 20 };
  const { data, isLoading } = useListOrders(params, { query: { queryKey: getListOrdersQueryKey(params) } });

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <Skeleton className="h-8 w-40 mb-8" />
        {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-xl mb-4" />)}
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold mb-8" data-testid="page-title-orders">My Orders</h1>

      {!data || data.orders.length === 0 ? (
        <div className="text-center py-20">
          <Package className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
          <h3 className="text-xl font-semibold mb-2">No orders yet</h3>
          <p className="text-muted-foreground mb-6">Start shopping to see your orders here</p>
          <Button onClick={() => setLocation("/products")} data-testid="btn-shop-now">Shop Now</Button>
        </div>
      ) : (
        <div className="space-y-4">
          {data.orders.map((order) => (
            <Link key={order.id} href={`/orders/${order.id}`} data-testid={`card-order-${order.id}`}>
              <div className="bg-card border border-card-border rounded-xl p-5 hover:shadow-md transition-all duration-200 hover:border-primary/30 cursor-pointer">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="font-bold text-sm" data-testid={`text-order-id-${order.id}`}>Order #{order.id}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {new Date(order.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1.5">
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${statusColor[order.status] ?? "bg-gray-100 text-gray-800"}`} data-testid={`badge-order-status-${order.id}`}>
                      {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                    </span>
                    <span className="font-bold" data-testid={`text-order-amount-${order.id}`}>&#8377;{order.totalAmount.toLocaleString("en-IN")}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <p className="text-xs text-muted-foreground">
                    {order.items.length} item{order.items.length !== 1 ? "s" : ""} • {order.paymentMethod === "cod" ? "Cash on Delivery" : "Razorpay"}
                    {order.paymentStatus === "paid" && " • Paid"}
                  </p>
                  <ArrowRight className="w-4 h-4 text-muted-foreground" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
