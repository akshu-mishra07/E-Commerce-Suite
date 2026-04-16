import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useLocation, Link } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { RotateCcw, Plus, Package } from "lucide-react";
import { toast } from "sonner";
import { api, type ReturnRequest } from "@/lib/api";

const STATUS_COLORS: Record<string, string> = {
  requested: "bg-yellow-100 text-yellow-800",
  approved: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
  completed: "bg-blue-100 text-blue-800",
};

const REASONS = [
  "Damaged / Defective",
  "Wrong item received",
  "Not as described",
  "Changed my mind",
  "Item not delivered",
  "Other",
];

export default function Returns() {
  const { isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();
  const qc = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [orderId, setOrderId] = useState("");
  const [reason, setReason] = useState("");
  const [description, setDescription] = useState("");

  const { data: returns = [], isLoading } = useQuery<ReturnRequest[]>({
    queryKey: ["returns-my"],
    queryFn: () => api.get("/returns/my"),
    enabled: isAuthenticated,
  });

  const submitReturn = useMutation({
    mutationFn: () => api.post("/returns", { orderId: Number(orderId), reason, description }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["returns-my"] });
      toast.success("Return request submitted!");
      setShowForm(false); setOrderId(""); setReason(""); setDescription("");
    },
    onError: (e: any) => toast.error(e?.data?.error ?? "Failed to submit return"),
  });

  if (!isAuthenticated) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <RotateCcw className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
        <h2 className="text-2xl font-bold mb-2">Please sign in</h2>
        <Button onClick={() => setLocation("/login")}>Login</Button>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold flex items-center gap-2">
          <RotateCcw className="w-7 h-7" /> Returns & Refunds
        </h1>
        <Button onClick={() => setShowForm(!showForm)}>
          <Plus className="w-4 h-4 mr-2" />
          New Return Request
        </Button>
      </div>

      {showForm && (
        <div className="bg-card border border-border rounded-xl p-6 mb-6">
          <h2 className="font-semibold text-lg mb-4">Submit Return Request</h2>
          <div className="space-y-4">
            <div>
              <Label>Order ID *</Label>
              <Input value={orderId} onChange={e => setOrderId(e.target.value)} placeholder="Enter your order number" className="mt-1" />
              <p className="text-xs text-muted-foreground mt-1">
                Find your order ID in <Link href="/orders" className="text-primary hover:underline">My Orders</Link>
              </p>
            </div>
            <div>
              <Label>Reason for Return *</Label>
              <div className="mt-1 flex flex-wrap gap-2">
                {REASONS.map(r => (
                  <button key={r} onClick={() => setReason(r)}
                    className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${reason === r ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary"}`}>
                    {r}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <Label>Description</Label>
              <Textarea value={description} onChange={e => setDescription(e.target.value)} placeholder="Describe the issue in detail..." rows={3} className="mt-1" />
            </div>
            <div className="flex gap-2">
              <Button onClick={() => submitReturn.mutate()} disabled={!orderId || !reason || submitReturn.isPending}>
                {submitReturn.isPending ? "Submitting..." : "Submit Request"}
              </Button>
              <Button variant="ghost" onClick={() => setShowForm(false)}>Cancel</Button>
            </div>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
        </div>
      ) : returns.length === 0 ? (
        <div className="text-center py-16">
          <Package className="w-14 h-14 mx-auto text-muted-foreground mb-3" />
          <h2 className="text-lg font-semibold mb-1">No return requests yet</h2>
          <p className="text-muted-foreground text-sm">If you need to return an item, click "New Return Request" above.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {returns.map(r => (
            <div key={r.id} className="bg-card border border-border rounded-xl p-5">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <p className="font-semibold">Return #{r.id}</p>
                  <Link href={`/orders/${r.orderId}`} className="text-sm text-primary hover:underline">
                    Order #{r.orderId}
                  </Link>
                </div>
                <span className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize ${STATUS_COLORS[r.status] ?? "bg-muted text-muted-foreground"}`}>
                  {r.status}
                </span>
              </div>
              <p className="text-sm font-medium">{r.reason}</p>
              {r.description && <p className="text-sm text-muted-foreground mt-1">{r.description}</p>}
              {r.adminNote && (
                <div className="mt-2 bg-muted/50 rounded-lg px-3 py-2">
                  <p className="text-xs font-semibold text-muted-foreground mb-0.5">Admin Note:</p>
                  <p className="text-sm">{r.adminNote}</p>
                </div>
              )}
              <p className="text-xs text-muted-foreground mt-3">Submitted {new Date(r.createdAt).toLocaleDateString("en-IN")}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
