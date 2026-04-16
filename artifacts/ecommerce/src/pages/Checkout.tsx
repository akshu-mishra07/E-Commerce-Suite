import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useLocation } from "wouter";
import {
  useGetCart,
  useCreateOrder,
  useCreatePaymentOrder,
  useVerifyPayment,
  getGetCartQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Package, Tag, X } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";

const schema = z.object({
  name: z.string().min(2, "Name is required"),
  address: z.string().min(10, "Full address is required"),
  city: z.string().min(2, "City is required"),
  state: z.string().min(2, "State is required"),
  pincode: z.string().length(6, "Pincode must be 6 digits"),
  phone: z.string().length(10, "Phone must be 10 digits"),
  paymentMethod: z.enum(["razorpay", "cod"]),
});

type FormValues = z.infer<typeof schema>;

declare global {
  interface Window {
    Razorpay: new (options: Record<string, unknown>) => { open: () => void };
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) { resolve(true); return; }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function Checkout() {
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; discount: number; description: string } | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);

  const { data: cart, isLoading } = useGetCart();
  const createOrder = useCreateOrder();
  const createPaymentOrder = useCreatePaymentOrder();
  const verifyPayment = useVerifyPayment();

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { name: "", address: "", city: "", state: "", pincode: "", phone: "", paymentMethod: "razorpay" },
  });

  const applyCoupon = async () => {
    if (!couponCode.trim()) return;
    setCouponLoading(true);
    try {
      const subtotal = cart?.totalAmount ?? 0;
      const result = await api.post<{ valid: boolean; coupon: { code: string; description: string }; discount: number }>("/coupons/validate", {
        code: couponCode.toUpperCase(),
        amount: subtotal,
      });
      setAppliedCoupon({ code: result.coupon.code, discount: result.discount, description: result.coupon.description });
      toast.success(`Coupon applied! You save ₹${result.discount.toLocaleString("en-IN")}`);
    } catch (e: any) {
      toast.error(e?.data?.error ?? "Invalid coupon");
    } finally {
      setCouponLoading(false);
    }
  };

  const removeCoupon = () => { setAppliedCoupon(null); setCouponCode(""); };

  const onSubmit = async (data: FormValues) => {
    if (!cart || cart.items.length === 0) { toast.error("Your cart is empty"); return; }

    const shippingAddress = `${data.name}, ${data.address}, ${data.city}, ${data.state} - ${data.pincode}, Phone: ${data.phone}`;

    createOrder.mutate(
      { data: { shippingAddress, paymentMethod: data.paymentMethod, couponCode: appliedCoupon?.code } },
      {
        onSuccess: async (order) => {
          if (data.paymentMethod === "cod") {
            queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() });
            toast.success("Order placed! We'll confirm soon.");
            setLocation(`/orders/${order.id}`);
            return;
          }

          createPaymentOrder.mutate(
            { data: { orderId: order.id, amount: order.totalAmount } },
            {
              onSuccess: async (paymentData) => {
                if (paymentData.keyId === "demo_key") {
                  verifyPayment.mutate(
                    { data: { razorpayOrderId: paymentData.razorpayOrderId, razorpayPaymentId: `pay_demo_${Date.now()}`, razorpaySignature: "demo_signature", orderId: order.id } },
                    {
                      onSuccess: () => {
                        queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() });
                        toast.success("Payment successful! Order confirmed.");
                        setLocation(`/orders/${order.id}`);
                      },
                    }
                  );
                  return;
                }

                const loaded = await loadRazorpayScript();
                if (!loaded) { toast.error("Failed to load payment gateway"); return; }

                const razorpayInstance = new window.Razorpay({
                  key: paymentData.keyId, amount: paymentData.amount, currency: paymentData.currency,
                  name: "ShopEase", description: `Order #${order.id}`, order_id: paymentData.razorpayOrderId,
                  handler: (response: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => {
                    verifyPayment.mutate(
                      { data: { razorpayOrderId: response.razorpay_order_id, razorpayPaymentId: response.razorpay_payment_id, razorpaySignature: response.razorpay_signature, orderId: order.id } },
                      {
                        onSuccess: () => { queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() }); toast.success("Payment verified! Order confirmed."); setLocation(`/orders/${order.id}`); },
                        onError: () => toast.error("Payment verification failed"),
                      }
                    );
                  },
                  prefill: { name: data.name, contact: data.phone },
                  theme: { color: "#2563eb" },
                });
                razorpayInstance.open();
              },
              onError: () => toast.error("Failed to create payment order"),
            }
          );
        },
        onError: (err) => {
          const msg = (err as { data?: { error?: string } }).data?.error ?? "Failed to create order";
          toast.error(msg);
        },
      }
    );
  };

  if (isLoading) return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <Skeleton className="h-8 w-48 mb-8" />
      <Skeleton className="h-96 rounded-xl" />
    </div>
  );

  if (!cart || cart.items.length === 0) return (
    <div className="max-w-2xl mx-auto px-4 py-20 text-center">
      <Package className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
      <h2 className="text-2xl font-bold mb-2">Your cart is empty</h2>
      <Button onClick={() => setLocation("/products")} data-testid="btn-browse">Browse Products</Button>
    </div>
  );

  const subtotal = cart.totalAmount;
  const shipping = subtotal >= 999 ? 0 : 99;
  const discount = appliedCoupon?.discount ?? 0;
  const total = Math.max(0, subtotal + shipping - discount);
  const isPending = createOrder.isPending || createPaymentOrder.isPending || verifyPayment.isPending;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold mb-8" data-testid="page-title-checkout">Checkout</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              <div className="bg-card border border-card-border rounded-xl p-6">
                <h2 className="font-bold text-lg mb-4">Shipping Information</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <FormField control={form.control} name="name" render={({ field }) => (
                    <FormItem className="sm:col-span-2">
                      <FormLabel>Full Name</FormLabel>
                      <FormControl><Input placeholder="John Doe" {...field} data-testid="input-name" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="phone" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Phone Number</FormLabel>
                      <FormControl><Input placeholder="9876543210" {...field} data-testid="input-phone" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="pincode" render={({ field }) => (
                    <FormItem>
                      <FormLabel>PIN Code</FormLabel>
                      <FormControl><Input placeholder="400001" {...field} data-testid="input-pincode" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="address" render={({ field }) => (
                    <FormItem className="sm:col-span-2">
                      <FormLabel>Address</FormLabel>
                      <FormControl><Textarea placeholder="House/Flat No., Street, Area" {...field} data-testid="input-address" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="city" render={({ field }) => (
                    <FormItem>
                      <FormLabel>City</FormLabel>
                      <FormControl><Input placeholder="Mumbai" {...field} data-testid="input-city" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                  <FormField control={form.control} name="state" render={({ field }) => (
                    <FormItem>
                      <FormLabel>State</FormLabel>
                      <FormControl><Input placeholder="Maharashtra" {...field} data-testid="input-state" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </div>
              </div>

              <div className="bg-card border border-card-border rounded-xl p-6">
                <h2 className="font-bold text-lg mb-4">Payment Method</h2>
                <FormField control={form.control} name="paymentMethod" render={({ field }) => (
                  <FormItem>
                    <FormControl>
                      <RadioGroup value={field.value} onValueChange={field.onChange} className="space-y-3" data-testid="radio-payment-method">
                        <div className={`flex items-center gap-3 border rounded-xl p-4 cursor-pointer transition-colors ${field.value === "razorpay" ? "border-primary bg-primary/5" : "border-border hover:border-muted-foreground"}`}>
                          <RadioGroupItem value="razorpay" id="razorpay" data-testid="radio-razorpay" />
                          <Label htmlFor="razorpay" className="cursor-pointer flex-1">
                            <span className="font-semibold">Razorpay</span>
                            <span className="text-xs text-muted-foreground ml-2">(UPI, Cards, Netbanking, Wallets)</span>
                          </Label>
                          <span className="text-xs bg-primary/10 text-primary px-2 py-0.5 rounded font-medium">Secure</span>
                        </div>
                        <div className={`flex items-center gap-3 border rounded-xl p-4 cursor-pointer transition-colors ${field.value === "cod" ? "border-primary bg-primary/5" : "border-border hover:border-muted-foreground"}`}>
                          <RadioGroupItem value="cod" id="cod" data-testid="radio-cod" />
                          <Label htmlFor="cod" className="cursor-pointer flex-1">
                            <span className="font-semibold">Cash on Delivery</span>
                            <span className="text-xs text-muted-foreground ml-2">(Pay when delivered)</span>
                          </Label>
                        </div>
                      </RadioGroup>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
              </div>

              <Button type="submit" size="lg" className="w-full" disabled={isPending} data-testid="button-place-order">
                {isPending ? "Processing..." : form.watch("paymentMethod") === "cod" ? "Place Order (COD)" : "Pay with Razorpay"}
              </Button>
            </form>
          </Form>
        </div>

        <div>
          <div className="bg-card border border-card-border rounded-xl p-6 sticky top-24 space-y-4">
            <h2 className="font-bold text-lg">Order Summary</h2>
            <div className="space-y-3">
              {cart.items.map((item) => (
                <div key={item.id} className="flex justify-between text-sm" data-testid={`summary-item-${item.id}`}>
                  <span className="text-muted-foreground truncate flex-1">{item.productName} x{item.quantity}</span>
                  <span className="font-medium ml-2">&#8377;{item.subtotal.toLocaleString("en-IN")}</span>
                </div>
              ))}
            </div>

            <div className="border-t border-border pt-3 space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Subtotal</span>
                <span>&#8377;{subtotal.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Shipping</span>
                <span className={shipping === 0 ? "text-green-600" : ""}>{shipping === 0 ? "Free" : `₹${shipping}`}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-green-600">
                  <span className="flex items-center gap-1"><Tag className="w-3.5 h-3.5" />{appliedCoupon?.code}</span>
                  <span>-₹{discount.toLocaleString("en-IN")}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-base pt-2 border-t border-border">
                <span>Total</span>
                <span data-testid="text-checkout-total">&#8377;{total.toLocaleString("en-IN")}</span>
              </div>
            </div>

            {/* Coupon */}
            <div className="border-t border-border pt-4">
              <p className="text-sm font-medium mb-2">Coupon Code</p>
              {appliedCoupon ? (
                <div className="flex items-center justify-between bg-green-50 border border-green-200 rounded-lg px-3 py-2">
                  <div>
                    <p className="text-sm font-semibold text-green-700">{appliedCoupon.code}</p>
                    <p className="text-xs text-green-600">-₹{appliedCoupon.discount.toLocaleString("en-IN")}</p>
                  </div>
                  <button onClick={removeCoupon} className="text-muted-foreground hover:text-destructive">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Input
                    placeholder="Enter coupon"
                    value={couponCode}
                    onChange={e => setCouponCode(e.target.value.toUpperCase())}
                    onKeyDown={e => e.key === "Enter" && applyCoupon()}
                    className="text-sm"
                    data-testid="input-coupon"
                  />
                  <Button variant="outline" size="sm" onClick={applyCoupon} disabled={couponLoading || !couponCode.trim()} data-testid="btn-apply-coupon">
                    {couponLoading ? "..." : "Apply"}
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
