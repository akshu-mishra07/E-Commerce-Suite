import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import {
  ArrowLeft, Package, Truck, MapPin, User, CreditCard, Tag,
  Plus, Clock, CheckCircle2, X, AlertCircle, Navigation, CalendarDays,
} from "lucide-react";
import { api } from "@/lib/api";
import { useGetOrder, useUpdateOrderStatus, getGetOrderQueryKey } from "@workspace/api-client-react";

interface TrackingEvent {
  timestamp: string;
  status: string;
  location: string;
  description: string;
}

const statusColor: Record<string, string> = {
  pending: "bg-yellow-100 text-yellow-800 border-yellow-200",
  confirmed: "bg-blue-100 text-blue-800 border-blue-200",
  processing: "bg-purple-100 text-purple-800 border-purple-200",
  shipped: "bg-indigo-100 text-indigo-800 border-indigo-200",
  delivered: "bg-green-100 text-green-800 border-green-200",
  cancelled: "bg-red-100 text-red-800 border-red-200",
};

const eventStatusOptions = [
  "Order Placed", "Order Confirmed", "Processing", "Dispatched",
  "In Transit", "Out for Delivery", "Delivery Attempted", "Delivered",
  "Exception", "Returned",
];

const CARRIERS = ["BlueDart", "Delhivery", "FedEx", "DTDC", "India Post", "Ekart", "Shadowfax", "Xpressbees", "Other"];
const orderStatuses = ["pending", "confirmed", "processing", "shipped", "delivered", "cancelled"];

export default function AdminOrderDetail() {
  const { id } = useParams<{ id: string }>();
  const orderId = Number(id);
  const [, setLocation] = useLocation();
  const qc = useQueryClient();

  const [trackingNumber, setTrackingNumber] = useState("");
  const [trackingCarrier, setTrackingCarrier] = useState("");
  const [estimatedDelivery, setEstimatedDelivery] = useState("");
  const [eventStatus, setEventStatus] = useState("In Transit");
  const [eventLocation, setEventLocation] = useState("");
  const [eventDescription, setEventDescription] = useState("");
  const [activeTab, setActiveTab] = useState<"details" | "tracking">("details");

  const { data: order, isLoading } = useGetOrder(orderId, {
    query: { enabled: !!orderId, queryKey: getGetOrderQueryKey(orderId) },
  });

  const updateStatus = useUpdateOrderStatus();

  const updateTracking = useMutation({
    mutationFn: (payload: Record<string, any>) => api.patch(`/orders/${orderId}/tracking`, payload),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: getGetOrderQueryKey(orderId) });
      toast.success("Tracking updated");
      setEventDescription("");
      setEventLocation("");
    },
    onError: (e: any) => toast.error(e?.data?.error ?? "Failed to update tracking"),
  });

  const handleSaveTracking = () => {
    if (!trackingNumber && !trackingCarrier && !estimatedDelivery) {
      toast.error("Enter at least one tracking field");
      return;
    }
    updateTracking.mutate({ trackingNumber: trackingNumber || undefined, trackingCarrier: trackingCarrier || undefined, estimatedDelivery: estimatedDelivery || undefined });
  };

  const handleAddEvent = () => {
    if (!eventDescription) { toast.error("Event description is required"); return; }
    updateTracking.mutate({ eventStatus, eventLocation, eventDescription });
  };

  const handleStatusChange = (newStatus: string) => {
    updateStatus.mutate({ id: orderId, data: { status: newStatus } }, {
      onSuccess: () => { qc.invalidateQueries({ queryKey: getGetOrderQueryKey(orderId) }); toast.success("Status updated"); },
      onError: () => toast.error("Failed to update status"),
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Skeleton className="h-64 col-span-2 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
        </div>
      </div>
    );
  }

  if (!order) {
    return (
      <div className="text-center py-16">
        <Package className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
        <h2 className="text-xl font-bold">Order not found</h2>
        <Button className="mt-4" onClick={() => setLocation("/admin/orders")}>Back to Orders</Button>
      </div>
    );
  }

  const trackingEvents: TrackingEvent[] = (order as any).trackingEvents ?? [];
  const trackingNum = (order as any).trackingNumber ?? "";
  const trackingCar = (order as any).trackingCarrier ?? "";
  const estDelivery = (order as any).estimatedDelivery ?? null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => setLocation("/admin/orders")}>
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold">Order #{order.id}</h1>
            <p className="text-sm text-muted-foreground">
              {new Date(order.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" })}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Select value={order.status} onValueChange={handleStatusChange}>
            <SelectTrigger className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {orderStatuses.map(s => <SelectItem key={s} value={s} className="capitalize">{s.charAt(0).toUpperCase() + s.slice(1)}</SelectItem>)}
            </SelectContent>
          </Select>
          <span className={`text-xs font-semibold px-3 py-1.5 rounded-full border ${statusColor[order.status] ?? "bg-gray-100 text-gray-800"}`}>
            {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-border">
        {(["details", "tracking"] as const).map(tab => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-sm font-medium capitalize transition-colors border-b-2 -mb-px ${activeTab === tab ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"}`}
          >
            {tab === "tracking" ? "Tracking & Shipping" : "Order Details"}
          </button>
        ))}
      </div>

      {activeTab === "details" && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Order Items */}
          <div className="lg:col-span-2 space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Package className="w-4 h-4" /> Items Ordered
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                {order.items.map(item => (
                  <div key={item.id} className="flex items-center gap-4 px-5 py-3 border-b border-border last:border-0">
                    {item.productImage ? (
                      <img src={item.productImage} alt={item.productName} className="w-12 h-12 rounded-lg object-cover shrink-0" />
                    ) : (
                      <div className="w-12 h-12 bg-muted rounded-lg shrink-0 flex items-center justify-center">
                        <Package className="w-5 h-5 text-muted-foreground" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{item.productName}</p>
                      <p className="text-xs text-muted-foreground">Qty: {item.quantity} × ₹{Number(item.price).toLocaleString("en-IN")}</p>
                    </div>
                    <p className="font-bold text-sm">₹{item.subtotal.toLocaleString("en-IN")}</p>
                  </div>
                ))}
                <div className="px-5 py-3 bg-muted/30 flex flex-col gap-1 text-sm">
                  <div className="flex justify-between text-muted-foreground">
                    <span>Subtotal</span>
                    <span>₹{(order.totalAmount + (order.discount ?? 0)).toLocaleString("en-IN")}</span>
                  </div>
                  {(order.discount ?? 0) > 0 && (
                    <div className="flex justify-between text-green-600">
                      <span>Discount {order.couponCode ? `(${order.couponCode})` : ""}</span>
                      <span>-₹{Number(order.discount ?? 0).toLocaleString("en-IN")}</span>
                    </div>
                  )}
                  <div className="flex justify-between font-bold text-base border-t border-border pt-2 mt-1">
                    <span>Total</span>
                    <span>₹{order.totalAmount.toLocaleString("en-IN")}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Customer & Payment Info */}
          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <User className="w-4 h-4" /> Customer
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <p className="font-semibold">{order.userName || "Guest"}</p>
                <p className="text-muted-foreground">{(order as any).userEmail || "—"}</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <CreditCard className="w-4 h-4" /> Payment
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Method</span>
                  <span className="font-medium">{order.paymentMethod === "cod" ? "Cash on Delivery" : "Razorpay"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Status</span>
                  <Badge variant={order.paymentStatus === "paid" ? "secondary" : "outline"} className="text-xs capitalize">{order.paymentStatus}</Badge>
                </div>
                {order.razorpayOrderId && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Razorpay ID</span>
                    <span className="font-mono text-xs truncate max-w-28">{order.razorpayOrderId}</span>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <MapPin className="w-4 h-4" /> Shipping Address
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm">{order.shippingAddress}</p>
              </CardContent>
            </Card>

            {(trackingNum || trackingCar) && (
              <Card className="border-indigo-200 bg-indigo-50/50">
                <CardHeader className="pb-3">
                  <CardTitle className="text-base flex items-center gap-2 text-indigo-700">
                    <Truck className="w-4 h-4" /> Tracking Info
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-1 text-sm">
                  {trackingNum && <p><span className="text-muted-foreground">Tracking #:</span> <span className="font-mono font-semibold">{trackingNum}</span></p>}
                  {trackingCar && <p><span className="text-muted-foreground">Carrier:</span> <span className="font-medium">{trackingCar}</span></p>}
                  {estDelivery && <p><span className="text-muted-foreground">Est. Delivery:</span> <span className="font-medium">{new Date(estDelivery).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}</span></p>}
                  <Button size="sm" variant="outline" className="mt-2 w-full text-indigo-700 border-indigo-300" onClick={() => setActiveTab("tracking")}>
                    Manage Tracking
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      )}

      {activeTab === "tracking" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Tracking Setup */}
          <div className="space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Navigation className="w-4 h-4" /> Tracking Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label>Tracking Number</Label>
                  <Input
                    placeholder="e.g. BD1234567890"
                    defaultValue={trackingNum}
                    onChange={e => setTrackingNumber(e.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Carrier</Label>
                  <Select defaultValue={trackingCar || ""} onValueChange={setTrackingCarrier}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select carrier" />
                    </SelectTrigger>
                    <SelectContent>
                      {CARRIERS.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Estimated Delivery Date</Label>
                  <Input
                    type="date"
                    defaultValue={estDelivery ? new Date(estDelivery).toISOString().slice(0, 10) : ""}
                    onChange={e => setEstimatedDelivery(e.target.value)}
                  />
                </div>
                <Button className="w-full" onClick={handleSaveTracking} disabled={updateTracking.isPending}>
                  <Truck className="w-4 h-4 mr-2" />
                  {updateTracking.isPending ? "Saving..." : "Save Tracking Info"}
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Plus className="w-4 h-4" /> Add Tracking Event
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label>Event Status</Label>
                  <Select value={eventStatus} onValueChange={setEventStatus}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {eventStatusOptions.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Location <span className="text-muted-foreground text-xs">(optional)</span></Label>
                  <Input placeholder="e.g. Mumbai Sorting Center" value={eventLocation} onChange={e => setEventLocation(e.target.value)} />
                </div>
                <div className="space-y-1.5">
                  <Label>Description</Label>
                  <Textarea
                    placeholder="e.g. Package received at sorting facility"
                    value={eventDescription}
                    onChange={e => setEventDescription(e.target.value)}
                    rows={2}
                  />
                </div>
                <Button className="w-full" variant="outline" onClick={handleAddEvent} disabled={updateTracking.isPending}>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Event
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Tracking Timeline */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Truck className="w-4 h-4" /> Tracking Timeline
              </CardTitle>
            </CardHeader>
            <CardContent>
              {trackingNum && (
                <div className="mb-4 p-3 bg-indigo-50 rounded-lg border border-indigo-200">
                  <div className="flex items-center gap-2 text-sm">
                    <Truck className="w-4 h-4 text-indigo-600" />
                    <span className="font-mono font-bold text-indigo-700">{trackingNum}</span>
                    {trackingCar && <Badge variant="outline" className="text-xs ml-auto">{trackingCar}</Badge>}
                  </div>
                  {estDelivery && (
                    <p className="text-xs text-indigo-600 mt-1 flex items-center gap-1">
                      <CalendarDays className="w-3 h-3" />
                      Est. {new Date(estDelivery).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                    </p>
                  )}
                </div>
              )}
              {trackingEvents.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Truck className="w-10 h-10 mx-auto mb-3 opacity-30" />
                  <p className="text-sm">No tracking events yet</p>
                  <p className="text-xs mt-1">Add events using the form on the left</p>
                </div>
              ) : (
                <ol className="relative border-l-2 border-border ml-3 space-y-0">
                  {[...trackingEvents].reverse().map((evt, idx) => (
                    <li key={idx} className="mb-6 ml-5">
                      <span className="absolute -left-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-primary ring-4 ring-white">
                        <Truck className="w-2.5 h-2.5 text-white" />
                      </span>
                      <div className="bg-muted/40 rounded-lg p-3">
                        <p className="text-xs font-bold text-primary">{evt.status}</p>
                        <p className="text-sm mt-0.5">{evt.description}</p>
                        {evt.location && (
                          <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                            <MapPin className="w-3 h-3" /> {evt.location}
                          </p>
                        )}
                        <p className="text-xs text-muted-foreground mt-1">
                          {new Date(evt.timestamp).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
