import { useParams, useLocation } from "wouter";
import { useGetOrder, getGetOrderQueryKey } from "@workspace/api-client-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Package, ArrowLeft, CheckCircle2, Clock, Truck, X, MapPin, CalendarDays, Navigation,
} from "lucide-react";

interface TrackingEvent {
  timestamp: string;
  status: string;
  location: string;
  description: string;
}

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
  processing: "bg-purple-100 text-purple-800 border-purple-200",
  shipped: "bg-indigo-100 text-indigo-800 border-indigo-200",
  delivered: "bg-green-100 text-green-800 border-green-200",
  cancelled: "bg-red-100 text-red-800 border-red-200",
};

const PROGRESS_STEPS = ["pending", "confirmed", "processing", "shipped", "delivered"];

function TrackingTimeline({ events }: { events: TrackingEvent[] }) {
  if (events.length === 0) return null;

  return (
    <div className="bg-card border border-card-border rounded-xl overflow-hidden mb-6">
      <div className="px-5 py-4 border-b border-border">
        <h2 className="font-bold flex items-center gap-2">
          <Truck className="w-4 h-4 text-indigo-600" />
          Tracking Updates
        </h2>
      </div>
      <div className="px-5 py-4">
        <ol className="relative border-l-2 border-indigo-200 ml-3 space-y-0">
          {[...events].reverse().map((evt, idx) => (
            <li key={idx} className="mb-5 ml-5 last:mb-0">
              <span className={`absolute -left-2.5 flex h-5 w-5 items-center justify-center rounded-full ring-4 ring-white ${idx === 0 ? "bg-indigo-600" : "bg-indigo-200"}`}>
                <Truck className={`w-2.5 h-2.5 ${idx === 0 ? "text-white" : "text-indigo-600"}`} />
              </span>
              <div className={`rounded-lg p-3 ${idx === 0 ? "bg-indigo-50 border border-indigo-100" : "bg-muted/30"}`}>
                <p className={`text-sm font-bold ${idx === 0 ? "text-indigo-700" : "text-foreground"}`}>{evt.status}</p>
                <p className="text-sm mt-0.5 text-muted-foreground">{evt.description}</p>
                {evt.location && (
                  <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> {evt.location}
                  </p>
                )}
                <p className="text-xs text-muted-foreground mt-1">
                  {new Date(evt.timestamp).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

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
  const trackingNumber: string | null = (order as any).trackingNumber ?? null;
  const trackingCarrier: string | null = (order as any).trackingCarrier ?? null;
  const estimatedDelivery: string | null = (order as any).estimatedDelivery ?? null;
  const trackingEvents: TrackingEvent[] = (order as any).trackingEvents ?? [];

  const currentStepIndex = PROGRESS_STEPS.indexOf(order.status);
  const isCancelled = order.status === "cancelled";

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

      {/* Progress Bar */}
      {!isCancelled && (
        <div className="bg-card border border-card-border rounded-xl p-5 mb-6">
          <div className="flex items-center justify-between relative">
            {/* Progress line */}
            <div className="absolute left-0 right-0 h-0.5 bg-border top-5 mx-8 z-0" />
            <div
              className="absolute left-0 h-0.5 bg-primary top-5 z-0 transition-all duration-500"
              style={{ width: `${currentStepIndex >= 0 ? (currentStepIndex / (PROGRESS_STEPS.length - 1)) * 100 : 0}%`, marginLeft: "2rem", marginRight: "2rem", maxWidth: "calc(100% - 4rem)" }}
            />
            {PROGRESS_STEPS.map((step, idx) => {
              const done = currentStepIndex >= idx;
              const current = currentStepIndex === idx;
              return (
                <div key={step} className="flex flex-col items-center z-10 gap-1.5">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center border-2 transition-colors ${done ? "bg-primary border-primary text-white" : "bg-card border-border text-muted-foreground"} ${current ? "ring-4 ring-primary/20" : ""}`}>
                    {done ? <CheckCircle2 className="w-5 h-5" /> : <span className="text-xs font-bold">{idx + 1}</span>}
                  </div>
                  <span className={`text-xs font-medium capitalize hidden sm:block ${done ? "text-primary" : "text-muted-foreground"}`}>{step}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tracking Number Banner */}
      {trackingNumber && (
        <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-4 mb-6" data-testid="tracking-banner">
          <div className="flex items-start gap-3">
            <Navigation className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="font-semibold text-indigo-800">Your order is being tracked</p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1">
                <p className="text-sm text-indigo-700">
                  Tracking #: <span className="font-mono font-bold">{trackingNumber}</span>
                </p>
                {trackingCarrier && (
                  <p className="text-sm text-indigo-600">via <span className="font-medium">{trackingCarrier}</span></p>
                )}
                {estimatedDelivery && (
                  <p className="text-sm text-indigo-600 flex items-center gap-1">
                    <CalendarDays className="w-3.5 h-3.5" />
                    Est. delivery: <span className="font-medium">{new Date(estimatedDelivery).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</span>
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Status Banner */}
      {(order.status === "confirmed" || order.status === "delivered") && !trackingNumber && (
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

      {/* Tracking Timeline */}
      <TrackingTimeline events={trackingEvents} />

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
              <p className="text-xs text-muted-foreground">Qty: {item.quantity} × ₹{Number(item.price).toLocaleString("en-IN")}</p>
            </div>
            <p className="font-bold text-sm shrink-0" data-testid={`text-order-item-total-${item.id}`}>
              ₹{item.subtotal.toLocaleString("en-IN")}
            </p>
          </div>
        ))}
        <div className="px-5 py-4 bg-muted/30 flex flex-col gap-1 text-sm">
          {(order.discount ?? 0) > 0 && (
            <>
              <div className="flex justify-between text-muted-foreground">
                <span>Subtotal</span>
                <span>₹{(order.totalAmount + Number(order.discount ?? 0)).toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between text-green-600">
                <span>Discount {order.couponCode ? `(${order.couponCode})` : ""}</span>
                <span>-₹{Number(order.discount ?? 0).toLocaleString("en-IN")}</span>
              </div>
            </>
          )}
          <div className="flex justify-between font-bold text-base">
            <span>Total</span>
            <span data-testid="text-order-total">₹{order.totalAmount.toLocaleString("en-IN")}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
