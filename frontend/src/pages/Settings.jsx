// Account settings: change password, change user ID.
import { useState } from "react";
import { useAuth } from "../store/auth";
import { api, formatApiError } from "../api";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { toast } from "sonner";

export default function Settings() {
  const { user, logout, refresh } = useAuth();
  const [pwForm, setPwForm] = useState({ current_password: "", new_password: "" });
  const [uidForm, setUidForm] = useState({ current_password: "", new_userId: user?.userId || "" });
  const [loading, setLoading] = useState(false);

  const changePassword = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post("/auth/change-password", pwForm);
      toast.success("Password changed. You'll be logged out of other devices.");
      setPwForm({ current_password: "", new_password: "" });
    } catch (e) {
      toast.error(formatApiError(e));
    } finally { setLoading(false); }
  };

  const changeUserId = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post("/auth/change-userid", uidForm);
      toast.success("User ID updated");
      setUidForm({ current_password: "", new_userId: "" });
      refresh();
    } catch (e) {
      toast.error(formatApiError(e));
    } finally { setLoading(false); }
  };

  return (
    <div className="space-y-8 max-w-3xl" data-testid="settings-page">
      <div>
        <h1 className="text-4xl font-display font-bold">Account</h1>
        <p className="text-muted-foreground mt-1">Manage your credentials.</p>
      </div>

      <Card>
        <CardHeader><CardTitle>Profile</CardTitle></CardHeader>
        <CardContent className="grid md:grid-cols-2 gap-4 text-sm">
          <div><div className="text-muted-foreground text-xs uppercase">Name</div><div>{user?.name}</div></div>
          <div><div className="text-muted-foreground text-xs uppercase">Email</div><div>{user?.email}</div></div>
          <div><div className="text-muted-foreground text-xs uppercase">User ID</div><div className="num">{user?.userId}</div></div>
          <div><div className="text-muted-foreground text-xs uppercase">Role</div><div className="capitalize">{user?.role}</div></div>
          <div><div className="text-muted-foreground text-xs uppercase">Department</div><div>{user?.department}</div></div>
          {user?.rollNumber && <div><div className="text-muted-foreground text-xs uppercase">Roll No.</div><div className="num">{user.rollNumber}</div></div>}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Change password</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={changePassword} className="grid md:grid-cols-2 gap-4">
            <div>
              <Label>Current password</Label>
              <Input type="password" value={pwForm.current_password}
                onChange={(e) => setPwForm({ ...pwForm, current_password: e.target.value })}
                required data-testid="settings-curpw" />
            </div>
            <div>
              <Label>New password</Label>
              <Input type="password" value={pwForm.new_password}
                onChange={(e) => setPwForm({ ...pwForm, new_password: e.target.value })}
                minLength={6} required data-testid="settings-newpw" />
            </div>
            <div className="md:col-span-2">
              <Button type="submit" disabled={loading} data-testid="settings-changepw-btn">
                {loading ? "Saving…" : "Update password"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Change user ID</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={changeUserId} className="grid md:grid-cols-2 gap-4">
            <div>
              <Label>Current password</Label>
              <Input type="password" value={uidForm.current_password}
                onChange={(e) => setUidForm({ ...uidForm, current_password: e.target.value })}
                required data-testid="settings-uid-curpw" />
            </div>
            <div>
              <Label>New User ID</Label>
              <Input value={uidForm.new_userId}
                onChange={(e) => setUidForm({ ...uidForm, new_userId: e.target.value })}
                required data-testid="settings-newuid" />
            </div>
            <div className="md:col-span-2">
              <Button type="submit" disabled={loading} data-testid="settings-changeuid-btn">
                {loading ? "Saving…" : "Update user ID"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <div>
        <Button variant="outline" onClick={logout} data-testid="settings-logout-btn">Sign out</Button>
      </div>
    </div>
  );
}
