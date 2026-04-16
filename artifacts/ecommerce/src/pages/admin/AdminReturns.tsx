import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { RotateCcw, Check, X } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Link } from "wouter";

interface AdminReturn {
  id: number;
  orderId: number;
  userId: number;
  userName: string;
  reason: string;
  description: string;
  status: string;
  adminNote: string | null;
  orderAmount: number;
  createdAt: string;
  updatedAt: string;
}

const STATUS_COLORS: Record<string, string> = {
  requested: "bg-yellow-100 text-yellow-800",
  approved: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
  completed: "bg-blue-100 text-blue-800",
};

export default function AdminReturns() {
  const qc = useQueryClient();
  const [selected, setSelected] = useState<AdminReturn | null>(null);
  const [adminNote, setAdminNote] = useState("");

  const { data: returns = [], isLoading } = useQuery<AdminReturn[]>({
    queryKey: ["admin-returns"],
    queryFn: () => api.get("/returns"),
  });

  const updateReturn = useMutation({
    mutationFn: ({ id, status, adminNote }: { id: number; status: string; adminNote?: string }) =>
      api.patch(`/returns/${id}`, { status, adminNote }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-returns"] });
      toast.success("Return status updated");
      setSelected(null);
      setAdminNote("");
    },
    onError: (e: any) => toast.error(e?.data?.error ?? "Failed to update return"),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Returns Management</h1>
        <p className="text-muted-foreground text-sm">Review and process return/refund requests</p>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}
        </div>
      ) : returns.length === 0 ? (
        <div className="text-center py-16 border rounded-xl">
          <RotateCcw className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
          <p className="font-semibold">No return requests</p>
          <p className="text-sm text-muted-foreground">Return requests from customers will appear here.</p>
        </div>
      ) : (
        <div className="bg-card border border-border rounded-xl overflow-hidden">
          <table className="w-full">
            <thead className="bg-muted/50">
              <tr>
                <th className="text-left px-4 py-3 text-sm font-semibold">Return #</th>
                <th className="text-left px-4 py-3 text-sm font-semibold">Customer</th>
                <th className="text-left px-4 py-3 text-sm font-semibold">Order</th>
                <th className="text-left px-4 py-3 text-sm font-semibold">Reason</th>
                <th className="text-left px-4 py-3 text-sm font-semibold">Status</th>
                <th className="text-left px-4 py-3 text-sm font-semibold">Date</th>
                <th className="text-right px-4 py-3 text-sm font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {returns.map(r => (
                <tr key={r.id} className="hover:bg-muted/30">
                  <td className="px-4 py-3 font-mono text-sm font-bold">#{r.id}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-sm">{r.userName}</p>
                  </td>
                  <td className="px-4 py-3">
                    <Link href={`/orders/${r.orderId}`} className="text-primary hover:underline text-sm">
                      #{r.orderId}
                    </Link>
                    <p className="text-xs text-muted-foreground">₹{r.orderAmount.toLocaleString("en-IN")}</p>
                  </td>
                  <td className="px-4 py-3 text-sm max-w-xs truncate">{r.reason}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize ${STATUS_COLORS[r.status] ?? "bg-muted text-muted-foreground"}`}>
                      {r.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-muted-foreground">{new Date(r.createdAt).toLocaleDateString("en-IN")}</td>
                  <td className="px-4 py-3 text-right">
                    {r.status === "requested" && (
                      <div className="flex justify-end gap-1">
                        <Button size="sm" variant="outline" className="text-green-700 border-green-200 hover:bg-green-50"
                          onClick={() => { setSelected(r); setAdminNote(""); }}>
                          <Check className="w-3.5 h-3.5 mr-1" />Review
                        </Button>
                      </div>
                    )}
                    {r.status !== "requested" && (
                      <Button size="sm" variant="ghost" onClick={() => { setSelected(r); setAdminNote(r.adminNote ?? ""); }}>
                        View
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialog open={!!selected} onOpenChange={v => { if (!v) setSelected(null); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Return #{selected?.id}</DialogTitle>
          </DialogHeader>
          {selected && (
            <div className="space-y-4 mt-2">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Customer</p>
                <p className="font-semibold">{selected.userName}</p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Reason</p>
                <p>{selected.reason}</p>
                {selected.description && <p className="text-sm text-muted-foreground mt-1">{selected.description}</p>}
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Admin Note</p>
                <Textarea value={adminNote} onChange={e => setAdminNote(e.target.value)} placeholder="Optional note for the customer..." rows={3} />
              </div>
              {selected.status === "requested" && (
                <div className="flex gap-2">
                  <Button className="flex-1 bg-green-600 hover:bg-green-700"
                    onClick={() => updateReturn.mutate({ id: selected.id, status: "approved", adminNote })}
                    disabled={updateReturn.isPending}>
                    <Check className="w-4 h-4 mr-2" />Approve
                  </Button>
                  <Button variant="destructive" className="flex-1"
                    onClick={() => updateReturn.mutate({ id: selected.id, status: "rejected", adminNote })}
                    disabled={updateReturn.isPending}>
                    <X className="w-4 h-4 mr-2" />Reject
                  </Button>
                </div>
              )}
              {selected.status === "approved" && (
                <Button className="w-full" onClick={() => updateReturn.mutate({ id: selected.id, status: "completed", adminNote })} disabled={updateReturn.isPending}>
                  Mark as Completed
                </Button>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
