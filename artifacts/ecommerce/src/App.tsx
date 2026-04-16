import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import Navbar from "@/components/Navbar";
import AdminLayout from "@/pages/admin/AdminLayout";

import Home from "@/pages/Home";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import Products from "@/pages/Products";
import ProductDetail from "@/pages/ProductDetail";
import Cart from "@/pages/Cart";
import Checkout from "@/pages/Checkout";
import Orders from "@/pages/Orders";
import OrderDetail from "@/pages/OrderDetail";
import Wishlist from "@/pages/Wishlist";
import Compare from "@/pages/Compare";
import Deals from "@/pages/Deals";
import Profile from "@/pages/Profile";
import Returns from "@/pages/Returns";

import AdminDashboard from "@/pages/admin/Dashboard";
import AdminProducts from "@/pages/admin/AdminProducts";
import AdminOrders from "@/pages/admin/AdminOrders";
import AdminUsers from "@/pages/admin/AdminUsers";
import AdminCategories from "@/pages/admin/AdminCategories";
import AdminCoupons from "@/pages/admin/AdminCoupons";
import AdminReturns from "@/pages/admin/AdminReturns";
import AdminOrderDetail from "@/pages/admin/AdminOrderDetail";
import AdminReviews from "@/pages/admin/AdminReviews";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 30,
      retry: 1,
    },
  },
});

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/login" component={Login} />
      <Route path="/register" component={Register} />
      <Route path="/products" component={Products} />
      <Route path="/products/:id" component={ProductDetail} />
      <Route path="/cart" component={Cart} />
      <Route path="/deals" component={Deals} />
      <Route path="/compare" component={Compare} />
      <Route path="/checkout">
        <ProtectedRoute><Checkout /></ProtectedRoute>
      </Route>
      <Route path="/orders">
        <ProtectedRoute><Orders /></ProtectedRoute>
      </Route>
      <Route path="/orders/:id">
        <ProtectedRoute><OrderDetail /></ProtectedRoute>
      </Route>
      <Route path="/wishlist">
        <ProtectedRoute><Wishlist /></ProtectedRoute>
      </Route>
      <Route path="/profile">
        <ProtectedRoute><Profile /></ProtectedRoute>
      </Route>
      <Route path="/returns">
        <ProtectedRoute><Returns /></ProtectedRoute>
      </Route>

      {/* Admin Routes */}
      <Route path="/admin">
        <ProtectedRoute adminOnly>
          <AdminLayout><AdminDashboard /></AdminLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/admin/products">
        <ProtectedRoute adminOnly>
          <AdminLayout><AdminProducts /></AdminLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/admin/orders/:id">
        <ProtectedRoute adminOnly>
          <AdminLayout><AdminOrderDetail /></AdminLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/admin/orders">
        <ProtectedRoute adminOnly>
          <AdminLayout><AdminOrders /></AdminLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/admin/users">
        <ProtectedRoute adminOnly>
          <AdminLayout><AdminUsers /></AdminLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/admin/categories">
        <ProtectedRoute adminOnly>
          <AdminLayout><AdminCategories /></AdminLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/admin/coupons">
        <ProtectedRoute adminOnly>
          <AdminLayout><AdminCoupons /></AdminLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/admin/returns">
        <ProtectedRoute adminOnly>
          <AdminLayout><AdminReturns /></AdminLayout>
        </ProtectedRoute>
      </Route>
      <Route path="/admin/reviews">
        <ProtectedRoute adminOnly>
          <AdminLayout><AdminReviews /></AdminLayout>
        </ProtectedRoute>
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function AppContent() {
  return (
    <>
      <Navbar />
      <Router />
    </>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <AppContent />
          </WouterRouter>
          <Toaster position="top-right" richColors />
        </TooltipProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export default App;
