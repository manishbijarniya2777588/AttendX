// Student dashboard: per-subject attendance cards with predictions + overall chart.
import { useEffect, useState } from "react";
import { api, formatApiError } from "../../api";
import { useAuth } from "../../store/auth";
import { Card, CardContent } from "../../components/ui/card";
import { Badge } from "../../components/ui/badge";
import { Progress } from "../../components/ui/progress";
import { Skeleton } from "../../components/ui/skeleton";
import { TrendingDown, TrendingUp, AlertTriangle, CheckCircle2, Calendar } from "lucide-react";
import { toast } from "sonner";
import { RadialBarChart, RadialBar, PolarAngleAxis, ResponsiveContainer } from "recharts";

function Ring({ pct }) {
  // Color changes with threshold for intuitive feedback
  const ok = pct >= 75;
  const warn = pct >= 60 && pct < 75;
  const color = ok ? "hsl(173 70% 45%)" : warn ? "hsl(36 90% 55%)" : "hsl(0 75% 55%)";
  return (
    <div className="relative w-28 h-28">
      <ResponsiveContainer width="100%" height="100%">
        <RadialBarChart innerRadius="75%" outerRadius="100%" data={[{ v: pct }]} startAngle={90} endAngle={-270}>
          <PolarAngleAxis type="number" domain={[0, 100]} tick={false} />
          <RadialBar dataKey="v" cornerRadius={20} fill={color} background={{ fill: "hsl(var(--muted))" }} />
        </RadialBarChart>
      </ResponsiveContainer>
      <div className="absolute inset-0 grid place-items-center">
        <div className="text-center">
          <div className="text-2xl font-bold num">{pct.toFixed(0)}</div>
          <div className="text-[10px] uppercase tracking-widest text-muted-foreground">percent</div>
        </div>
      </div>
    </div>
  );
}

export default function StudentDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get(`/attendance/student/${user.id}/summary`);
        setData(data);
      } catch (e) { toast.error(formatApiError(e)); }
      finally { setLoading(false); }
    })();
  }, [user?.id]);

  if (loading) return <div className="space-y-4"><Skeleton className="h-40 w-full" /><Skeleton className="h-60 w-full" /></div>;

  const subjects = data?.subjects || [];
  const overall = data?.overall_percentage || 0;
  const atRisk = subjects.filter((s) => s.percentage < 75 && s.total_marked > 0);

  return (
    <div className="space-y-8" data-testid="student-dashboard">
      {/* Hero */}
      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 overflow-hidden relative grain">
          <CardContent className="p-8">
            <div className="text-xs uppercase tracking-widest text-muted-foreground">Overall attendance</div>
            <div className="mt-4 flex items-end gap-6">
              <div>
                <div className="text-7xl font-display font-bold num tracking-tight">{overall.toFixed(1)}</div>
                <div className="text-sm text-muted-foreground mt-2">across {subjects.length} subjects</div>
              </div>
              <div className="mb-3">
                {overall >= 75 ? (
                  <Badge className="bg-teal-500/20 text-teal-600 dark:text-teal-400 border-teal-500/40">
                    <TrendingUp className="w-3 h-3 mr-1" /> On track
                  </Badge>
                ) : (
                  <Badge variant="destructive">
                    <TrendingDown className="w-3 h-3 mr-1" /> Below 75%
                  </Badge>
                )}
              </div>
            </div>
            <Progress value={overall} className="mt-6" />
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="text-xs uppercase tracking-widest text-muted-foreground">Subjects at risk</div>
            <div className="mt-3 text-5xl font-display font-bold num">{atRisk.length}</div>
            {atRisk.length === 0 ? (
              <div className="mt-4 flex items-center gap-2 text-sm text-teal-600 dark:text-teal-400">
                <CheckCircle2 className="w-4 h-4" /> All subjects healthy
              </div>
            ) : (
              <div className="mt-4 space-y-1.5">
                {atRisk.slice(0, 4).map((s) => (
                  <div key={s.subject_id} className="flex justify-between items-center text-sm">
                    <span className="truncate">{s.subject_name}</span>
                    <span className="num font-semibold text-destructive">{s.percentage.toFixed(0)}%</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Subject cards */}
      <div>
        <h2 className="text-xl font-display font-semibold mb-4">Subject breakdown</h2>
        {subjects.length === 0 && (
          <Card><CardContent className="p-8 text-center text-muted-foreground">
            You aren't enrolled in any subjects yet. Ask your teacher to add you.
          </CardContent></Card>
        )}
        <div className="grid md:grid-cols-2 gap-4">
          {subjects.map((s) => (
            <Card key={s.subject_id} data-testid={`subject-card-${s.subject_code}`}>
              <CardContent className="p-6">
                <div className="flex gap-5 items-start">
                  <Ring pct={s.percentage} />
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="num text-[10px]">{s.subject_code}</Badge>
                      <span className="text-xs text-muted-foreground">{s.teacher_name}</span>
                    </div>
                    <div className="font-display font-semibold text-lg mt-1">{s.subject_name}</div>
                    <div className="mt-3 grid grid-cols-3 gap-3 text-xs">
                      <div><div className="text-muted-foreground uppercase text-[10px]">Present</div><div className="num font-semibold">{s.present}</div></div>
                      <div><div className="text-muted-foreground uppercase text-[10px]">Absent</div><div className="num font-semibold">{s.absent}</div></div>
                      <div><div className="text-muted-foreground uppercase text-[10px]">Medical</div><div className="num font-semibold">{s.medical}</div></div>
                    </div>
                  </div>
                </div>

                {/* Prediction */}
                <div className="mt-5 pt-5 border-t border-border text-sm">
                  {s.percentage >= 75 ? (
                    <div className="flex items-center gap-2 text-teal-600 dark:text-teal-400">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>You can safely skip <b className="num">{s.safe_bunks}</b> more {s.safe_bunks === 1 ? "class" : "classes"}.</span>
                    </div>
                  ) : s.impossible_to_reach_75 ? (
                    <div className="flex items-start gap-2 text-destructive">
                      <AlertTriangle className="w-4 h-4 mt-0.5" />
                      <div>
                        <div className="font-semibold">Cannot reach 75% this semester.</div>
                        <div className="text-xs text-muted-foreground mt-1">Apply for medical leave or request a recovery from your teacher.</div>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 text-foreground">
                      <Calendar className="w-4 h-4 text-accent" />
                      <span>Attend the next <b className="num text-accent">{s.classes_needed_for_75}</b> classes to reach 75% ({s.classes_remaining} remaining).</span>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
