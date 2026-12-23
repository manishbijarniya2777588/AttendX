// Teacher: subject detail view with insights & recovery.
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { api, formatApiError } from "../../api";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import { Badge } from "../../components/ui/badge";
import { Button } from "../../components/ui/button";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { toast } from "sonner";
import { ArrowLeft, RotateCcw } from "lucide-react";

export default function SubjectDetail() {
  const { id } = useParams();
  const [data, setData] = useState(null);

  const load = async () => {
    try { const { data } = await api.get(`/attendance/teacher/insights/${id}`); setData(data); }
    catch (e) { toast.error(formatApiError(e)); }
  };
  useEffect(() => { load(); }, [id]);

  const recover = async (student) => {
    // Find last absent record for this student in this subject
    try {
      const { data: recs } = await api.get(`/attendance/subject/${id}`);
      const lastAbsent = [...recs].reverse().find((r) => r.student_id === student.id && r.status === "absent");
      if (!lastAbsent) { toast.error("No absent record to recover"); return; }
      await api.post("/attendance/recover", { subject_id: id, student_id: student.id, date: lastAbsent.date });
      toast.success(`Recovered ${student.name}'s absence on ${lastAbsent.date}`);
      load();
    } catch (e) { toast.error(formatApiError(e)); }
  };

  if (!data) return null;
  const { subject, below_60, below_75, trend } = data;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Link to="/teacher/subjects" className="text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="w-4 h-4 inline" /> Back</Link>
      </div>
      <div>
        <Badge variant="outline" className="num text-[10px]">{subject.code}</Badge>
        <h1 className="text-4xl font-display font-bold mt-2">{subject.name}</h1>
        <p className="text-muted-foreground mt-1">Sem {subject.semester} · {subject.department} · {subject.students?.length || 0} students</p>
      </div>

      <Card>
        <CardHeader><CardTitle>Daily attendance trend</CardTitle></CardHeader>
        <CardContent>
          <div style={{ height: 260 }}>
            <ResponsiveContainer>
              <BarChart data={trend}>
                <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={11} />
                <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))" }} />
                <Bar dataKey="present" stackId="a" fill="hsl(173 70% 45%)" />
                <Bar dataKey="medical" stackId="a" fill="hsl(36 90% 55%)" />
                <Bar dataKey="absent" stackId="a" fill="hsl(0 75% 55%)" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <CardHeader><CardTitle className="text-destructive">Critical (&lt;60%)</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {below_60.length === 0 && <div className="text-muted-foreground text-sm">None 🎉</div>}
            {below_60.map((r) => (
              <div key={r.student.id} className="flex items-center justify-between p-3 border border-destructive/30 rounded-lg">
                <div>
                  <div className="font-medium">{r.student.name}</div>
                  <div className="text-xs text-muted-foreground num">{r.student.rollNumber}</div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-lg font-bold num text-destructive">{r.percentage}%</span>
                  <Button size="sm" variant="outline" onClick={() => recover(r.student)} data-testid={`recover-${r.student.id}`}>
                    <RotateCcw className="w-3 h-3 mr-1" /> Recover
                  </Button>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-accent">At-risk (60–75%)</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {below_75.length === 0 && <div className="text-muted-foreground text-sm">None 🎉</div>}
            {below_75.map((r) => (
              <div key={r.student.id} className="flex items-center justify-between p-3 border border-accent/30 rounded-lg">
                <div>
                  <div className="font-medium">{r.student.name}</div>
                  <div className="text-xs text-muted-foreground num">{r.student.rollNumber}</div>
                </div>
                <span className="text-lg font-bold num text-accent">{r.percentage}%</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
