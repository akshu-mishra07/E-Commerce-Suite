import { useParams, useLocation } from "wouter";
import { useGetOrder, getGetOrderQueryKey } from "@workspace/api-client-react";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Package, ArrowLeft, CheckCircle2, Clock, Truck, X } from "lucide-react";

const statusIcon: Record<string, React.ElementType> = {
  pending: Clock,
  confirmed: CheckCircle2,
  processing: Clock,
  shipped: Truck,
  delivered: CheckCircle2,
  cancelled: X,
};

const statusColor: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800 border-yellow-200",
  confirmed: "bg-blue-100 text-blue-800 border-blue-200",
  processing: "bg-blue-100 text-blue-800 border-blue-200",
  shipped: "bg-indigo-100 text-indigo-800 border-indigo-200",
  delivered: "bg-green-100 text-green-800 border-green-200",
  cancelled: "bg-red-100 text-red-800 border-red-200",
};

export default function OrderDetail() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const [, setLocation] = useLocation();

  const { data: order, isLoading } = useGetOrder(id, {
    query: { enabled: !!id, queryKey: getGetOrderQueryKey(id) },
  });

  if (isLoading) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-8 space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <Package className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
        <h2 className="text-2xl font-bold mb-4">Order not found</h2>
        <Button onClick={() => setLocation("/orders")} data-testid="btn-back-orders">My Orders</Button>
      </div>
    );
  }

  const StatusIcon = statusIcon[order.status] ?? Package;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Button variant="ghost" size="sm" onClick={() => setLocation("/orders")} className="mb-6" data-testid="btn-back-orders">
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Orders
      </Button>

      <div className="flex items-start justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-order-number">Order #{order.id}</h1>
          <p className="text-muted-foreground text-sm mt-1">
            Placed on {new Date(order.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}
          </p>
        </div>
        <span className={`flex items-center gap-1.5 text-sm font-semibold px-3 py-1.5 rounded-full border ${statusColor[order.status] ?? "bg-gray-100 text-gray-800"}`} data-testid="badge-order-status">
          <StatusIcon className="w-4 h-4" />
          {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
        </span>
      </div>

      {/* Status message for success */}
      {(order.status === "confirmed" || order.status === "delivered") && (
        <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-6 flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-green-600 shrink-0" />
          <div>
            <p className="font-semibold text-green-800">
              {order.status === "delivered" ? "Order Delivered!" : "Order Confirmed!"}
            </p>
            <p className="text-sm text-green-700 mt-0.5">
              {order.paymentStatus === "paid" ? "Payment successful." : "Awaiting payment."}
            </p>
          </div>
        </div>
      )}

      {/* Order Info */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
        <div className="bg-card border border-card-border rounded-xl p-4">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Payment</p>
          <p className="font-semibold">{order.paymentMethod === "cod" ? "Cash on Delivery" : "Razorpay"}</p>
          <p className="text-sm text-muted-foreground capitalize">{order.paymentStatus}</p>
        </div>
        <div className="bg-card border border-card-border rounded-xl p-4">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">Shipping Address</p>
          <p className="text-sm" data-testid="text-shipping-address">{order.shippingAddress}</p>
        </div>
      </div>

      {/* Items */}
      <div className="bg-card border border-card-border rounded-xl overflow-hidden mb-6">
        <div className="px-5 py-4 border-b border-border">
          <h2 className="font-bold">Items Ordered</h2>
        </div>
        {order.items.map((item) => (
          <div key={item.id} className="flex items-center gap-4 px-5 py-4 border-b border-border last:border-0" data-testid={`order-item-${item.id}`}>
            {item.productImage ? (
              <img src={item.productImage} alt={item.productName} className="w-14 h-14 rounded-lg object-cover shrink-0" />
            ) : (
              <div className="w-14 h-14 bg-muted rounded-lg shrink-0 flex items-center justify-center">
                <Package className="w-6 h-6 text-muted-foreground" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm" data-testid={`text-order-item-name-${item.id}`}>{item.productName}</p>
              <p className="text-xs text-muted-foreground">Qty: {item.quantity} × ₹{item.price.toLocaleString("en-IN")}</p>
            </div>
            <p className="font-bold text-sm shrink-0" data-testid={`text-order-item-total-${item.id}`}>
              ₹{item.subtotal.toLocaleString("en-IN")}
            </p>
          </div>
        ))}
        <div className="px-5 py-4 bg-muted/30 flex justify-between font-bold">
          <span>Total</span>
          <span data-testid="text-order-total">₹{order.totalAmount.toLocaleString("en-IN")}</span>
        </div>
      </div>
    </div>
  );
}
