// Teacher: READ-ONLY list of subjects assigned to them by HOD/Admin.
// Subject creation/edit is locked to HOD/Admin per spec.
import { useEffect, useState } from "react";
import { api, formatApiError } from "../../api";
import { Link } from "react-router-dom";
import { Card, CardContent } from "../../components/ui/card";
import { Badge } from "../../components/ui/badge";
import { Skeleton } from "../../components/ui/skeleton";
import { toast } from "sonner";
import { BookOpen, Users, ArrowRight, Info } from "lucide-react";

export default function TeacherSubjects() {
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get("/subjects");
        setSubjects(data);
      } catch (e) { toast.error(formatApiError(e)); }
      finally { setLoading(false); }
    })();
  }, []);

  if (loading) return <Skeleton className="h-60 w-full" />;

  return (
    <div className="space-y-6" data-testid="teacher-subjects-page">
      <div>
        <h1 className="text-4xl font-display font-bold">My subjects</h1>
        <p className="text-muted-foreground mt-1">Subjects assigned to you by your HOD / Admin.</p>
      </div>

      <div className="p-4 rounded-lg bg-accent/10 border border-accent/30 text-sm flex items-start gap-2">
        <Info className="w-4 h-4 text-accent mt-0.5 flex-shrink-0" />
        <div>
          Subjects are assigned and managed by your <b>HOD / Admin</b>. To add a new subject
          or change the enrolled students, please contact them.
        </div>
      </div>

      {subjects.length === 0 && (
        <Card><CardContent className="p-8 text-center text-muted-foreground">
          No subjects have been assigned to you yet.
        </CardContent></Card>
      )}

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {subjects.map((s) => (
          <Card key={s.id} className="group hover:border-accent transition-colors" data-testid={`ts-subject-${s.code}`}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <Badge variant="outline" className="num text-[10px]">{s.code}</Badge>
                <span className="text-xs text-muted-foreground">Sem {s.semester} · {s.department}</span>
              </div>
              <div className="mt-3 font-display font-semibold text-xl">{s.name}</div>
              <div className="mt-4 flex items-center justify-between text-sm">
                <div className="text-muted-foreground flex items-center gap-2">
                  <Users className="w-3.5 h-3.5" /> {s.students?.length || 0} students
                </div>
                <Link to={`/teacher/subject/${s.id}`}
                      className="inline-flex items-center gap-1 text-accent font-semibold"
                      data-testid={`ts-open-${s.code}`}>
                  Insights <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
