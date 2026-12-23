// Teacher: mark attendance for a subject on a given date.
import { useEffect, useState } from "react";
import { api, formatApiError } from "../../api";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../../components/ui/select";
import { Badge } from "../../components/ui/badge";
import { toast } from "sonner";
import { Check, X, Stethoscope, Save } from "lucide-react";

const STATUS_BTN = [
  { key: "present", label: "P", icon: Check, className: "bg-teal-500/20 text-teal-600 dark:text-teal-400 border-teal-500/40 hover:bg-teal-500/30" },
  { key: "absent", label: "A", icon: X, className: "bg-red-500/20 text-red-500 border-red-500/40 hover:bg-red-500/30" },
  { key: "medical", label: "M", icon: Stethoscope, className: "bg-accent/20 text-accent border-accent/40 hover:bg-accent/30" },
];

export default function MarkAttendance() {
  const [subjects, setSubjects] = useState([]);
  const [subjectId, setSubjectId] = useState("");
  const [date, setDate] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  });
  const [roster, setRoster] = useState([]);
  const [marks, setMarks] = useState({}); // student_id -> status
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    (async () => { try { const { data } = await api.get("/subjects"); setSubjects(data); if (data[0]) setSubjectId(data[0].id); } catch {} })();
  }, []);

  useEffect(() => {
    if (!subjectId) return;
    (async () => {
      try {
        const r1 = await api.get(`/subjects/${subjectId}/students`);
        setRoster(r1.data);
        // Preload existing marks for the date
        const r2 = await api.get(`/attendance/subject/${subjectId}`, { params: { date } });
        const init = {};
        r2.data.forEach((rec) => { init[rec.student_id] = rec.status; });
        setMarks(init);
      } catch (e) { toast.error(formatApiError(e)); }
    })();
  }, [subjectId, date]);

  const setAll = (status) => {
    const m = { ...marks };
    roster.forEach((s) => { m[s.id] = status; });
    setMarks(m);
  };

  const save = async () => {
    const entries = Object.entries(marks).map(([student_id, status]) => ({ student_id, status }));
    if (entries.length === 0) { toast.error("Mark at least one student"); return; }
    setLoading(true);
    try {
      const { data } = await api.post("/attendance/mark", { subject_id: subjectId, date, entries });
      toast.success(`Saved ${data.written} marks${data.low_attendance_alerts ? ` · ${data.low_attendance_alerts} low-attendance alerts sent` : ""}`);
    } catch (e) { toast.error(formatApiError(e)); }
    finally { setLoading(false); }
  };

  const markedCount = Object.keys(marks).length;

  return (
    <div className="space-y-6" data-testid="mark-attendance-page">
      <h1 className="text-4xl font-display font-bold">Mark attendance</h1>

      <Card>
        <CardContent className="p-6 grid md:grid-cols-4 gap-4 items-end">
          <div className="md:col-span-2">
            <Label>Subject</Label>
            <Select value={subjectId} onValueChange={setSubjectId}>
              <SelectTrigger data-testid="mark-subject"><SelectValue placeholder="Pick a subject" /></SelectTrigger>
              <SelectContent>
                {subjects.map((s) => <SelectItem key={s.id} value={s.id}>{s.code} — {s.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Date</Label>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} data-testid="mark-date" />
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setAll("present")} data-testid="mark-all-present">All present</Button>
            <Button variant="outline" onClick={() => setAll("absent")} data-testid="mark-all-absent">All absent</Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>Roster</span>
            <span className="text-sm font-normal text-muted-foreground">
              {markedCount}/{roster.length} marked
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {roster.length === 0 ? (
            <div className="text-sm text-muted-foreground text-center py-6">No students enrolled in this subject.</div>
          ) : (
            <div className="space-y-2">
              {roster.map((st) => (
                <div key={st.id} className="flex items-center justify-between p-3 rounded-lg border border-border" data-testid={`roster-row-${st.rollNumber || st.userId}`}>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-accent/20 text-accent grid place-items-center font-display font-bold">
                      {(st.name || "?").charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div className="font-medium">{st.name}</div>
                      <div className="text-xs text-muted-foreground num">{st.rollNumber || st.userId}</div>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    {STATUS_BTN.map((b) => {
                      const active = marks[st.id] === b.key;
                      return (
                        <button
                          key={b.key}
                          onClick={() => setMarks({ ...marks, [st.id]: b.key })}
                          data-testid={`mark-${b.key}-${st.rollNumber || st.userId}`}
                          className={`h-10 w-12 rounded-lg border text-sm font-bold flex items-center justify-center transition-all ${
                            active ? b.className + " scale-105" : "border-border hover:bg-secondary"
                          }`}
                          title={b.key}
                        >
                          {b.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
          <Button onClick={save} disabled={loading || markedCount === 0} className="mt-6 w-full" data-testid="mark-save">
            <Save className="w-4 h-4 mr-2" /> {loading ? "Saving…" : "Save attendance"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
