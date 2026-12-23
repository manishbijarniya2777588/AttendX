// Student: apply medical leave + view past requests.
import { useEffect, useState } from "react";
import { api, formatApiError } from "../../api";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Textarea } from "../../components/ui/textarea";
import { Badge } from "../../components/ui/badge";
import { toast } from "sonner";
import { AlertTriangle, Upload, Calendar } from "lucide-react";

export default function StudentMedical() {
  const [form, setForm] = useState({ from_date: "", to_date: "", reason: "" });
  const [file, setFile] = useState(null);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(false);

  const load = async () => {
    try { const { data } = await api.get("/medical"); setRequests(data); } catch {}
  };

  useEffect(() => { load(); }, []);

  const onFile = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) { toast.error("File must be <5MB"); return; }
    setFile(f);
  };

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      let base64 = null;
      if (file) {
        base64 = await new Promise((res, rej) => {
          const reader = new FileReader();
          reader.onload = () => res(reader.result);
          reader.onerror = rej;
          reader.readAsDataURL(file);
        });
      }
      await api.post("/medical/apply", { ...form, certificate_base64: base64 });
      toast.success("Application submitted for review");
      setForm({ from_date: "", to_date: "", reason: "" });
      setFile(null);
      load();
    } catch (e) { toast.error(formatApiError(e)); }
    finally { setLoading(false); }
  };

  return (
    <div className="space-y-8" data-testid="student-medical-page">
      <div>
        <h1 className="text-4xl font-display font-bold">Medical leave</h1>
        <p className="text-muted-foreground mt-1">Apply for leave and upload a supporting certificate.</p>
      </div>

      <Card>
        <CardHeader><CardTitle>New application</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={submit} className="grid md:grid-cols-2 gap-4">
            <div>
              <Label>From</Label>
              <Input type="date" value={form.from_date} onChange={(e) => setForm({ ...form, from_date: e.target.value })} required data-testid="medical-from" />
            </div>
            <div>
              <Label>To</Label>
              <Input type="date" value={form.to_date} onChange={(e) => setForm({ ...form, to_date: e.target.value })} required data-testid="medical-to" />
            </div>
            <div className="md:col-span-2">
              <Label>Reason</Label>
              <Textarea rows={3} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} required data-testid="medical-reason" />
            </div>
            <div className="md:col-span-2">
              <Label>Certificate (PDF / image, optional)</Label>
              <label className="flex items-center gap-3 p-4 border-2 border-dashed border-border rounded-lg cursor-pointer hover:bg-secondary/60 transition-colors">
                <Upload className="w-4 h-4" />
                <span className="text-sm text-muted-foreground">{file ? file.name : "Click to upload"}</span>
                <input type="file" accept=".pdf,image/*" onChange={onFile} className="hidden" data-testid="medical-file" />
              </label>
            </div>
            <div className="md:col-span-2">
              <Button type="submit" disabled={loading} data-testid="medical-submit">
                {loading ? "Submitting…" : "Submit application"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>My applications</CardTitle></CardHeader>
        <CardContent>
          {requests.length === 0 ? (
            <div className="text-muted-foreground text-sm py-6 text-center">No applications yet.</div>
          ) : (
            <div className="space-y-3">
              {requests.map((r) => (
                <div key={r.id} className="p-4 rounded-lg border border-border" data-testid={`medical-row-${r.id}`}>
                  <div className="flex justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm">
                      <Calendar className="w-4 h-4 text-accent" />
                      <span className="num">{r.from_date} → {r.to_date}</span>
                      <span className="text-muted-foreground">({r.days} days)</span>
                    </div>
                    <Badge variant={
                      r.status === "approved" ? "default" :
                      r.status === "rejected" ? "destructive" : "secondary"
                    }>{r.status}</Badge>
                  </div>
                  <div className="text-sm mt-2">{r.reason}</div>
                  {r.warning && (
                    <div className="mt-2 flex items-center gap-2 text-xs text-accent">
                      <AlertTriangle className="w-3 h-3" /> {r.warning}
                    </div>
                  )}
                  {r.note && <div className="text-xs text-muted-foreground mt-2">Reviewer note: {r.note}</div>}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
