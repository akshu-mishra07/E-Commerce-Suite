import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Plus, Trash2, Power, Tag } from "lucide-react";
import { toast } from "sonner";
import { api, type Coupon } from "@/lib/api";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export default function AdminCoupons() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [type, setType] = useState<"percent" | "fixed">("percent");
  const [value, setValue] = useState("");
  const [minAmount, setMinAmount] = useState("");
  const [maxUses, setMaxUses] = useState("");
  const [description, setDescription] = useState("");
  const [expiresAt, setExpiresAt] = useState("");

  const { data: coupons = [], isLoading } = useQuery<Coupon[]>({
    queryKey: ["admin-coupons"],
    queryFn: () => api.get("/admin/coupons"),
  });

  const createCoupon = useMutation({
    mutationFn: () => api.post("/coupons", {
      code: code.toUpperCase(), type, value: Number(value),
      minAmount: Number(minAmount) || 0, maxUses: maxUses ? Number(maxUses) : null,
      description, expiresAt: expiresAt || null,
    }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-coupons"] });
      qc.invalidateQueries({ queryKey: ["coupons"] });
      toast.success("Coupon created!");
      setOpen(false);
      setCode(""); setValue(""); setMinAmount(""); setMaxUses(""); setDescription(""); setExpiresAt("");
    },
    onError: (e: any) => toast.error(e?.data?.error ?? "Failed to create coupon"),
  });

  const toggleCoupon = useMutation({
    mutationFn: ({ id, isActive }: { id: number; isActive: boolean }) => api.patch(`/coupons/${id}`, { isActive }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-coupons"] }); qc.invalidateQueries({ queryKey: ["coupons"] }); },
    onError: (e: any) => toast.error(e?.data?.error ?? "Failed to update coupon"),
  });

  const deleteCoupon = useMutation({
    mutationFn: (id: number) => api.delete(`/coupons/${id}`),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin-coupons"] }); qc.invalidateQueries({ queryKey: ["coupons"] }); toast.success("Coupon deleted"); },
    onError: (e: any) => toast.error(e?.data?.error ?? "Failed to delete coupon"),
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Coupon Management</h1>
          <p className="text-muted-foreground text-sm">Create and manage discount coupons</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="w-4 h-4 mr-2" />New Coupon</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Coupon</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-2">
              <div>
                <Label>Coupon Code *</Label>
                <Input value={code} onChange={e => setCode(e.target.value.toUpperCase())} placeholder="e.g. SAVE20" className="mt-1 font-mono" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Discount Type *</Label>
                  <div className="flex gap-2 mt-1">
                    <button onClick={() => setType("percent")} className={`flex-1 py-2 text-sm border rounded-lg font-medium transition-colors ${type === "percent" ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary"}`}>% Off</button>
                    <button onClick={() => setType("fixed")} className={`flex-1 py-2 text-sm border rounded-lg font-medium transition-colors ${type === "fixed" ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary"}`}>₹ Off</button>
                  </div>
                </div>
                <div>
                  <Label>Value *</Label>
                  <Input type="number" value={value} onChange={e => setValue(e.target.value)} placeholder={type === "percent" ? "20" : "500"} className="mt-1" />
                </div>
              </div>
              <div>
                <Label>Min. Order Amount</Label>
                <Input type="number" value={minAmount} onChange={e => setMinAmount(e.target.value)} placeholder="0" className="mt-1" />
              </div>
              <div>
                <Label>Max Uses (optional)</Label>
                <Input type="number" value={maxUses} onChange={e => setMaxUses(e.target.value)} placeholder="Unlimited" className="mt-1" />
              </div>
              <div>
                <Label>Expires At (optional)</Label>
                <Input type="date" value={expiresAt} onChange={e => setExpiresAt(e.target.value)} className="mt-1" />
              </div>
              <div>
                <Label>Description</Label>
                <Input value={description} onChange={e => setDescription(e.target.value)} placeholder="Brief description for users" className="mt-1" />
              </div>
              <Button className="w-full" onClick={() => createCoupon.mutate()} disabled={!code || !value || createCoupon.isPending}>
                {createCoupon.isPending ? "Creating..." : "Create Coupon"}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)}
        </div>
      ) : coupons.length === 0 ? (
        <div className="text-center py-16 border rounded-xl">
          <Tag className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
          <p className="font-semibold">No coupons yet</p>
          <p className="text-sm text-muted-foreground">Create your first coupon to offer discounts.</p>
        </div>
      ) : (
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <table className="w-full">
            <thead className="bg-muted/50">
              <tr>
                <th className="text-left px-4 py-3 text-sm font-semibold">Code</th>
                <th className="text-left px-4 py-3 text-sm font-semibold">Discount</th>
                <th className="text-left px-4 py-3 text-sm font-semibold">Min. Order</th>
                <th className="text-left px-4 py-3 text-sm font-semibold">Usage</th>
                <th className="text-left px-4 py-3 text-sm font-semibold">Expires</th>
                <th className="text-left px-4 py-3 text-sm font-semibold">Status</th>
                <th className="text-right px-4 py-3 text-sm font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {coupons.map(c => (
                <tr key={c.id} className="hover:bg-muted/30">
                  <td className="px-4 py-3">
                    <span className="font-mono font-bold text-primary">{c.code}</span>
                    {c.description && <p className="text-xs text-muted-foreground">{c.description}</p>}
                  </td>
                  <td className="px-4 py-3 font-semibold">
                    {c.type === "percent" ? `${c.value}%` : `₹${c.value}`}
                  </td>
                  <td className="px-4 py-3 text-sm text-muted-foreground">₹{c.minAmount.toLocaleString("en-IN")}</td>
                  <td className="px-4 py-3 text-sm">{c.usedCount}{c.maxUses ? ` / ${c.maxUses}` : ""}</td>
                  <td className="px-4 py-3 text-sm text-muted-foreground">{c.expiresAt ? new Date(c.expiresAt).toLocaleDateString("en-IN") : "Never"}</td>
                  <td className="px-4 py-3">
                    <Badge variant={(c as any).isActive !== false ? "secondary" : "outline"}>
                      {(c as any).isActive !== false ? "Active" : "Inactive"}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="flex justify-end gap-1">
                      <Button size="sm" variant="ghost" onClick={() => toggleCoupon.mutate({ id: c.id, isActive: !(c as any).isActive })}>
                        <Power className="w-3.5 h-3.5" />
                      </Button>
                      <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => { if (confirm("Delete this coupon?")) deleteCoupon.mutate(c.id); }}>
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
