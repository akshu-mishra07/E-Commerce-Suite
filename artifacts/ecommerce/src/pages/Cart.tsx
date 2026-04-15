import { Link, useLocation } from "wouter";
import {
  useGetCart,
  useUpdateCartItem,
  useRemoveCartItem,
  useClearCart,
  getGetCartQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ShoppingCart, Minus, Plus, Trash2, ArrowRight, Package } from "lucide-react";
import { toast } from "sonner";

export default function Cart() {
  const { isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const queryClient = useQueryClient();

  const { data: cart, isLoading } = useGetCart({ query: { enabled: isAuthenticated } });
  const updateItem = useUpdateCartItem();
  const removeItem = useRemoveCartItem();
  const clearCart = useClearCart();

  const invalidate = () => queryClient.invalidateQueries({ queryKey: getGetCartQueryKey() });

  if (!isAuthenticated) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <ShoppingCart className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
        <h2 className="text-2xl font-bold mb-2">Sign in to view your cart</h2>
        <p className="text-muted-foreground mb-6">Please log in to access your shopping cart</p>
        <Button onClick={() => setLocation("/login")} data-testid="btn-login-cart">Sign In</Button>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <Skeleton className="h-8 w-40 mb-8" />
        {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-xl mb-4" />)}
      </div>
    );
  }

  if (!cart || cart.items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <ShoppingCart className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
        <h2 className="text-2xl font-bold mb-2">Your cart is empty</h2>
        <p className="text-muted-foreground mb-6">Add some products to get started</p>
        <Button onClick={() => setLocation("/products")} data-testid="btn-browse-products">Browse Products</Button>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-3xl font-bold" data-testid="page-title-cart">Shopping Cart</h1>
        <Button
          variant="ghost"
          size="sm"
          className="text-destructive hover:text-destructive"
          onClick={() => clearCart.mutate(undefined, { onSuccess: () => { invalidate(); toast.success("Cart cleared"); } })}
          disabled={clearCart.isPending}
          data-testid="btn-clear-cart"
        >
          <Trash2 className="w-4 h-4 mr-1" />
          Clear All
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Cart Items */}
        <div className="lg:col-span-2 space-y-4">
          {cart.items.map((item) => (
            <div key={item.id} className="bg-card border border-card-border rounded-xl p-4 flex gap-4" data-testid={`cart-item-${item.id}`}>
              {item.productImage ? (
                <img src={item.productImage} alt={item.productName} className="w-20 h-20 object-cover rounded-lg shrink-0" />
              ) : (
                <div className="w-20 h-20 bg-muted rounded-lg shrink-0 flex items-center justify-center">
                  <Package className="w-8 h-8 text-muted-foreground" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <Link href={`/products/${item.productId}`} className="font-semibold text-sm hover:text-primary truncate block" data-testid={`text-cart-product-${item.id}`}>
                  {item.productName}
                </Link>
                <p className="text-sm text-muted-foreground mt-0.5">&#8377;{item.price.toLocaleString("en-IN")} each</p>
                <div className="flex items-center justify-between mt-3">
                  <div className="flex items-center border border-border rounded-lg">
                    <button
                      className="px-2 py-1 hover:bg-muted transition-colors rounded-l-lg"
                      onClick={() => updateItem.mutate(
                        { id: item.id, data: { quantity: item.quantity - 1 } },
                        { onSuccess: invalidate }
                      )}
                      disabled={updateItem.isPending}
                      data-testid={`btn-decrease-${item.id}`}
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="px-3 text-sm font-semibold" data-testid={`text-qty-${item.id}`}>{item.quantity}</span>
                    <button
                      className="px-2 py-1 hover:bg-muted transition-colors rounded-r-lg"
                      onClick={() => updateItem.mutate(
                        { id: item.id, data: { quantity: item.quantity + 1 } },
                        { onSuccess: invalidate }
                      )}
                      disabled={updateItem.isPending}
                      data-testid={`btn-increase-${item.id}`}
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-bold text-sm" data-testid={`text-subtotal-${item.id}`}>
                      &#8377;{item.subtotal.toLocaleString("en-IN")}
                    </span>
                    <button
                      className="text-muted-foreground hover:text-destructive transition-colors"
                      onClick={() => removeItem.mutate(
                        { id: item.id },
                        { onSuccess: () => { invalidate(); toast.success("Item removed"); } }
                      )}
                      disabled={removeItem.isPending}
                      data-testid={`btn-remove-${item.id}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Order Summary */}
        <div className="lg:col-span-1">
          <div className="bg-card border border-card-border rounded-xl p-6 sticky top-24">
            <h2 className="font-bold text-lg mb-4">Order Summary</h2>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Items ({cart.totalItems})</span>
                <span>&#8377;{cart.totalAmount.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Shipping</span>
                <span className="text-green-600">{cart.totalAmount >= 999 ? "Free" : "₹99"}</span>
              </div>
              <div className="border-t border-border pt-3 flex justify-between font-bold text-base">
                <span>Total</span>
                <span data-testid="text-cart-total">&#8377;{(cart.totalAmount + (cart.totalAmount < 999 ? 99 : 0)).toLocaleString("en-IN")}</span>
              </div>
            </div>
            <Button className="w-full mt-6" size="lg" onClick={() => setLocation("/checkout")} data-testid="btn-checkout">
              Proceed to Checkout
              <ArrowRight className="ml-2 w-4 h-4" />
            </Button>
            <Button variant="ghost" className="w-full mt-2" onClick={() => setLocation("/products")} data-testid="btn-continue-shopping">
              Continue Shopping
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
