import { useListUsers, getListUsersQueryKey } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Users } from "lucide-react";

export default function AdminUsers() {
  const params = { page: 1, limit: 50 };
  const { data, isLoading } = useListUsers(params, { query: { queryKey: getListUsersQueryKey(params) } });

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold" data-testid="page-title-admin-users">Users</h1>
        <p className="text-muted-foreground text-sm">{data?.total ?? 0} registered users</p>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-14 rounded-xl" />)}
        </div>
      ) : (
        <div className="bg-card border border-card-border rounded-xl overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="text-left text-xs font-semibold text-muted-foreground py-3 px-4">User</th>
                <th className="text-left text-xs font-semibold text-muted-foreground py-3 px-4 hidden sm:table-cell">Email</th>
                <th className="text-left text-xs font-semibold text-muted-foreground py-3 px-4">Role</th>
                <th className="text-left text-xs font-semibold text-muted-foreground py-3 px-4 hidden md:table-cell">Joined</th>
              </tr>
            </thead>
            <tbody>
              {data?.users.map((user) => (
                <tr key={user.id} className="border-b border-border/50" data-testid={`admin-user-row-${user.id}`}>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                        <Users className="w-4 h-4 text-primary" />
                      </div>
                      <span className="font-medium">{user.name}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4 text-muted-foreground hidden sm:table-cell">{user.email}</td>
                  <td className="py-3 px-4">
                    <Badge variant={user.role === "admin" ? "default" : "secondary"} className="text-xs capitalize" data-testid={`badge-user-role-${user.id}`}>
                      {user.role}
                    </Badge>
                  </td>
                  <td className="py-3 px-4 text-muted-foreground hidden md:table-cell">
                    {new Date(user.createdAt).toLocaleDateString("en-IN")}
                  </td>
                </tr>
              ))}
              {data?.users.length === 0 && (
                <tr><td colSpan={4} className="py-10 text-center text-muted-foreground">No users found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
