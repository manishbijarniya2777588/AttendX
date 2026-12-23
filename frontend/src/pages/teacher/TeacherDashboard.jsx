// Teacher dashboard: assigned subjects + today's + upcoming weekly timetable.
import { useEffect, useState } from "react";
import { api, formatApiError } from "../../api";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/card";
import { Badge } from "../../components/ui/badge";
import { Skeleton } from "../../components/ui/skeleton";
import { Link } from "react-router-dom";
import { BookOpen, ClipboardCheck, ArrowRight, MapPin, Clock } from "lucide-react";
import { toast } from "sonner";

export default function TeacherDashboard() {
  const [subjects, setSubjects] = useState([]);
  const [week, setWeek] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [s, w] = await Promise.all([api.get("/subjects"), api.get("/timetable/week")]);
        setSubjects(s.data);
        setWeek(w.data);
      } catch (e) { toast.error(formatApiError(e)); }
      finally { setLoading(false); }
    })();
  }, []);

  if (loading) return <Skeleton className="h-60 w-full" />;

  const now = new Date();
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  const todayDay = week?.days.find((d) => d.date === todayIso);
  const upcoming = (week?.days || []).filter((d) => d.date >= todayIso && d.slots.length > 0).slice(0, 3);

  return (
    <div className="space-y-8" data-testid="teacher-dashboard">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-4xl font-display font-bold">Teaching today</h1>
          <p className="text-muted-foreground mt-1">Your subjects and schedule for the week.</p>
        </div>
        <Link to="/teacher/mark" className="inline-flex items-center gap-2 text-sm font-semibold text-accent hover:underline" data-testid="quick-mark-link">
          <ClipboardCheck className="w-4 h-4" /> Mark attendance
        </Link>
      </div>

      {/* Today */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Clock className="w-4 h-4 text-accent" /> Today — <span className="text-muted-foreground font-normal">{todayIso}</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!todayDay || todayDay.slots.length === 0 ? (
            <div className="text-sm text-muted-foreground text-center py-6">No classes scheduled today.</div>
          ) : (
            <div className="grid md:grid-cols-3 gap-3">
              {todayDay.slots.map((s) => (
                <div key={s.id} className="p-4 rounded-lg border border-accent/40 bg-accent/5" data-testid={`today-slot-${s.id}`}>
                  <div className="flex items-center justify-between">
                    <span className="num font-semibold">{s.start_time}–{s.end_time}</span>
                    <Badge variant="outline" className="num text-[10px]">{s.subject_code}</Badge>
                  </div>
                  <div className="font-display font-semibold mt-1">{s.subject_name}</div>
                  <div className="mt-2 flex items-center gap-1 text-xs text-muted-foreground">
                    <MapPin className="w-3 h-3" /> {s.location}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Subjects */}
      <div>
        <h2 className="text-xl font-display font-semibold mb-4">My subjects</h2>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {subjects.map((s) => (
            <Card key={s.id} className="hover:border-accent transition-colors" data-testid={`teacher-subject-${s.code}`}>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <Badge variant="outline" className="num text-[10px]">{s.code}</Badge>
                  <span className="text-xs text-muted-foreground">Sem {s.semester} · {s.department}</span>
                </div>
                <div className="mt-3 font-display font-semibold text-xl">{s.name}</div>
                <div className="mt-4 flex items-center justify-between text-sm">
                  <div className="text-muted-foreground flex items-center gap-2">
                    <BookOpen className="w-3.5 h-3.5" /> {s.students?.length || 0} students
                  </div>
                  <Link to={`/teacher/subject/${s.id}`} className="inline-flex items-center gap-1 text-accent font-semibold" data-testid={`open-subject-${s.code}`}>
                    Open <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
          {subjects.length === 0 && (
            <Card className="md:col-span-2 lg:col-span-3">
              <CardContent className="p-8 text-center text-muted-foreground">
                No subjects have been assigned to you yet. Ask your HOD / Admin to assign subjects.
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
