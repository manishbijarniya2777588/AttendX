// Timetable: weekly view with real dates + uneven durations.
// - HOD/Admin edit from /admin/subjects (slot dialog).
// - Teachers see only their assigned slots; Students see only their branch+semester.
// Supports week navigation (prev / today / next) and indicates holidays.
import { useEffect, useMemo, useState } from "react";
import { api, formatApiError } from "../api";
import { useAuth } from "../store/auth";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Badge } from "../components/ui/badge";
import { toast } from "sonner";
import { ChevronLeft, ChevronRight, CalendarDays, MapPin, User } from "lucide-react";

function mondayOf(d) {
  const x = new Date(d);
  const day = x.getDay(); // 0=Sun .. 6=Sat
  const diff = day === 0 ? -6 : 1 - day; // go back to Monday
  x.setDate(x.getDate() + diff);
  x.setHours(0, 0, 0, 0);
  return x;
}
function isoDate(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export default function Timetable() {
  const { user } = useAuth();
  const [weekStart, setWeekStart] = useState(() => mondayOf(new Date()));
  const [week, setWeek] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/timetable/week", { params: { start: isoDate(weekStart) } });
      setWeek(data);
    } catch (e) { toast.error(formatApiError(e)); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [weekStart]);

  const totalSlots = useMemo(() => (week?.days || []).reduce((a, d) => a + d.slots.length, 0), [week]);

  const shiftWeek = (n) => {
    const d = new Date(weekStart);
    d.setDate(d.getDate() + n * 7);
    setWeekStart(d);
  };

  return (
    <div className="space-y-6" data-testid="timetable-page">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-4xl font-display font-bold">Timetable</h1>
          <p className="text-muted-foreground mt-1">
            {user?.role === "teacher" && "Your assigned classes for the week."}
            {user?.role === "student" && `Weekly schedule for ${user.department} Sem ${user.semester}.`}
            {["admin","hod"].includes(user?.role) && "Full weekly schedule. Edit from Subjects & Timetable."}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => shiftWeek(-1)} data-testid="week-prev"><ChevronLeft className="w-4 h-4" /></Button>
          <Button variant="outline" size="sm" onClick={() => setWeekStart(mondayOf(new Date()))} data-testid="week-today">Today</Button>
          <Button variant="outline" size="icon" onClick={() => shiftWeek(1)} data-testid="week-next"><ChevronRight className="w-4 h-4" /></Button>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <CalendarDays className="w-4 h-4 text-accent" />
            Week of {week?.week_start || "…"}
            <Badge variant="outline" className="num ml-2">{totalSlots} classes</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {loading && <div className="p-8 text-center text-muted-foreground text-sm">Loading…</div>}
          {!loading && week && (
            <div className="grid grid-cols-1 md:grid-cols-7 divide-y md:divide-y-0 md:divide-x divide-border">
              {week.days.map((d) => (
                <div key={d.date} className="p-3 min-h-[220px]" data-testid={`day-col-${d.date}`}>
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <div className="text-[10px] uppercase tracking-widest text-muted-foreground">{d.day_name}</div>
                      <div className="num font-display font-semibold">{d.date.slice(8)}</div>
                    </div>
                    {d.is_holiday && (
                      <Badge variant="destructive" className="text-[10px]">Holiday</Badge>
                    )}
                  </div>
                  {d.is_holiday && d.holiday_reason && (
                    <div className="text-[11px] text-destructive/80 mb-2 italic">{d.holiday_reason}</div>
                  )}
                  <div className="space-y-2">
                    {d.slots.length === 0 && <div className="text-xs text-muted-foreground">—</div>}
                    {d.slots.map((s) => (
                      <div
                        key={s.id + s.date}
                        className={`p-2.5 rounded-lg border text-xs ${
                          d.is_holiday
                            ? "border-dashed border-muted bg-muted/30 opacity-70"
                            : "border-border bg-accent/5 hover:border-accent/50"
                        } transition-colors`}
                        data-testid={`slot-card-${s.id}`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="num font-semibold">{s.start_time}–{s.end_time}</span>
                          <Badge variant="outline" className="num text-[9px] px-1.5">{s.subject_code}</Badge>
                        </div>
                        <div className="font-semibold mt-1 leading-tight">{s.subject_name}</div>
                        <div className="mt-1.5 space-y-0.5 text-[11px] text-muted-foreground">
                          <div className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {s.location}</div>
                          {user?.role !== "teacher" && s.teacher_name && (
                            <div className="flex items-center gap-1"><User className="w-3 h-3" /> {s.teacher_name}</div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {["admin","hod"].includes(user?.role) && (
        <div className="p-4 rounded-lg bg-accent/10 border border-accent/30 text-sm">
          Need to add or edit slots? Go to <b>Subjects &amp; Timetable</b> and add weekly slots under a subject.
        </div>
      )}
    </div>
  );
}
