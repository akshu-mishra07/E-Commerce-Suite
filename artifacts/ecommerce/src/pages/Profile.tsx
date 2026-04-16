import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { User, Lock, Save } from "lucide-react";
import { useLocation } from "wouter";

export default function Profile() {
  const { user, login, token, isAuthenticated } = useAuth();
  const [, setLocation] = useLocation();

  const [name, setName] = useState(user?.name ?? "");
  const [phone, setPhone] = useState((user as any)?.phone ?? "");
  const [bio, setBio] = useState((user as any)?.bio ?? "");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const updateProfile = useMutation({
    mutationFn: () => api.patch<typeof user>("/auth/profile", { name, phone: phone || undefined, bio: bio || undefined }),
    onSuccess: (updated) => {
      if (token && updated) login(token, updated as any);
      toast.success("Profile updated!");
    },
    onError: (e: any) => toast.error(e?.data?.error ?? "Failed to update profile"),
  });

  const changePassword = useMutation({
    mutationFn: () => api.patch("/auth/password", { currentPassword, newPassword }),
    onSuccess: () => {
      toast.success("Password changed successfully!");
      setCurrentPassword(""); setNewPassword(""); setConfirmPassword("");
    },
    onError: (e: any) => toast.error(e?.data?.error ?? "Failed to change password"),
  });

  const handlePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) { toast.error("New passwords don't match"); return; }
    if (newPassword.length < 6) { toast.error("Password must be at least 6 characters"); return; }
    changePassword.mutate();
  };

  if (!isAuthenticated) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center">
        <User className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
        <h2 className="text-2xl font-bold mb-2">Please sign in</h2>
        <Button onClick={() => setLocation("/login")}>Login</Button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-8">
      <h1 className="text-3xl font-bold mb-8 flex items-center gap-2">
        <User className="w-7 h-7" /> My Profile
      </h1>

      {/* Profile Info */}
      <div className="bg-card border border-border rounded-xl p-6 mb-6">
        <h2 className="text-lg font-semibold mb-4">Personal Information</h2>
        <div className="space-y-4">
          <div>
            <Label htmlFor="name">Full Name</Label>
            <Input id="name" value={name} onChange={e => setName(e.target.value)} placeholder="Your full name" className="mt-1" />
          </div>
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" value={user?.email ?? ""} disabled className="mt-1 bg-muted" />
            <p className="text-xs text-muted-foreground mt-1">Email cannot be changed</p>
          </div>
          <div>
            <Label htmlFor="phone">Phone Number</Label>
            <Input id="phone" value={phone} onChange={e => setPhone(e.target.value)} placeholder="10-digit mobile number" className="mt-1" />
          </div>
          <div>
            <Label htmlFor="bio">Bio</Label>
            <Textarea id="bio" value={bio} onChange={e => setBio(e.target.value)} placeholder="Tell us about yourself" rows={3} className="mt-1" />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Account type:</span>
            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${user?.role === "admin" ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>
              {user?.role === "admin" ? "Admin" : "Customer"}
            </span>
          </div>
        </div>
        <Button className="mt-6" onClick={() => updateProfile.mutate()} disabled={updateProfile.isPending}>
          <Save className="w-4 h-4 mr-2" />
          {updateProfile.isPending ? "Saving..." : "Save Changes"}
        </Button>
      </div>

      {/* Change Password */}
      <div className="bg-card border border-border rounded-xl p-6">
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Lock className="w-5 h-5" /> Change Password
        </h2>
        <form onSubmit={handlePasswordSubmit} className="space-y-4">
          <div>
            <Label htmlFor="current-password">Current Password</Label>
            <Input id="current-password" type="password" value={currentPassword} onChange={e => setCurrentPassword(e.target.value)} placeholder="Enter current password" className="mt-1" />
          </div>
          <div>
            <Label htmlFor="new-password">New Password</Label>
            <Input id="new-password" type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="At least 6 characters" className="mt-1" />
          </div>
          <div>
            <Label htmlFor="confirm-password">Confirm New Password</Label>
            <Input id="confirm-password" type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} placeholder="Repeat new password" className="mt-1" />
          </div>
          <Button type="submit" variant="outline" disabled={changePassword.isPending || !currentPassword || !newPassword || !confirmPassword}>
            <Lock className="w-4 h-4 mr-2" />
            {changePassword.isPending ? "Changing..." : "Change Password"}
          </Button>
        </form>
      </div>
    </div>
  );
}
