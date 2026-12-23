# Attendance Management SaaS - PRD

## Original Problem Statement
Build a production-ready Attendance Management SaaS web application for colleges with
role-based access (Student, Teacher, Admin, HOD), intelligent attendance prediction,
admin control panels, Excel upload, real-time notifications, and secure authentication
with security-question account recovery.

## Tech Stack
- **Backend**: FastAPI + Motor (MongoDB async) + bcrypt + PyJWT + openpyxl
- **Frontend**: React (CRA), Tailwind, shadcn/ui, recharts, sonner, lucide-react, react-router
- **Auth**: JWT access + refresh + token_version for "logout-all" + httpOnly cookies + Bearer fallback

## User Personas
1. **Student** - sees per-subject attendance, predictions, applies medical leave
2. **Teacher** - READ-ONLY subjects + own timetable; marks attendance P/A/M; recovers absences
3. **HOD** - department-scoped: users, **subject creation + teacher assignment + timetable**,
  announcements, holidays, medical reviews
4. **Admin (Office)** - global: user CRUD + Excel bulk import + subjects + timetable (all departments)

## Authorization Policy
| Action                                   | Student | Teacher | HOD       | Admin |
|------------------------------------------|:-------:|:-------:|:---------:|:-----:|
| Create/edit/delete subject               |    ✗    |    ✗    | own dept  |   ✓   |
| Enroll students in subject               |    ✗    |    ✗    | own dept  |   ✓   |
| Create/edit/delete timetable slot        |    ✗    |    ✗    | own dept  |   ✓   |
| View subjects                            | own     | own     | own dept  |   ✓   |
| View timetable                           | own branch+sem | own slots | own dept | all |
| Mark attendance                          |    ✗    |    ✓    | ✓         | ✓    |
| Approve medical                          |    ✗    |    ✓    | ✓         | ✓    |

## Implemented
**Iteration 1 (2026-04-21)** — MVP auth + roles + Excel + attendance + dashboards + predictions
**Iteration 2 (2026-04-21)** — Restructure: subject/timetable assignment moved to HOD/Admin;
teachers become read-only; timetable gains teacher_id/location/branch; weekly view with real dates.
**Iteration 3 (2026-04-21)** — Real-time + polish:
- Proper `/api/auth/refresh` (cookie + header, token_version aware)
- Medical approval scoping (teacher-subject, HOD-dept)
- Socket.IO real-time alerts at `/api/socket.io` (replaces 15s polling; bell still polls every 60s as safety net)
- Mocked Twilio SMS (`services/sms_service.py`) + new `parentContact` user field (Excel + admin form). Nudges parent when a student's attendance drops below 75%. Dedupe: one SMS per (student, subject) per day.
- Drag-and-drop timetable editor at `/admin/editor` via `@dnd-kit`
- Audit log at `/audit` for subject + timetable mutations, department-scoped for HOD

### Auth & Account
- JWT auth + forced first-login security question
- Forgot password via security Q with 2^k minute lockout (max 24h)
- Change password/userId with token-version bump (logout all devices)

### Users & Bulk
- Admin/HOD user CRUD + filters + search + pagination + bulk activate/deactivate/delete
- Excel bulk upload with drag-drop + preview + validation + commit

### Subjects & Timetable (HOD/Admin only)
- Create subject (name, code, branch, semester) + **mandatory teacher assignment**
- Enroll/remove students (department+semester scoped)
- Weekly timetable slots with day/start/end/location (uneven durations)
- Overlap detection per teacher (409 on clash)
- HOD restricted to their own department

### Attendance
- P/A/M marking with upsert by (subject, student, date)
- Auto low-attendance alerts (warning < 78%, critical if unreachable 75%)
- Absence recovery capped at 75%
- Student prediction engine (safe bunks / classes-needed / impossible flag)
- Trend chart + below-60% + below-75% insights per subject

### Medical
- Apply leave with base64 certificate upload
- >1-month soft warning for HOD submission
- Reviewer decision with note → auto-alert to student

### Other
- Holidays (blocks mark + extra class)
- Extra class scheduling with student alerts
- Announcements by scope (global/role/dept/user) + severity
- Weekly timetable view with real dates + prev/today/next navigation
- Notification bell (15s polling)
- Dark/light theme toggle
- Seeded demo accounts (admin, hod, teacher, 2 students) + CSE301 sample subject + 3 timetable slots

## Test Results
- Iteration 1: **18/18 backend** + frontend critical flows
- Iteration 2: **27/28 backend** + all restructure flows
- Iteration 3: **17/17 backend** (auth refresh, medical scoping, socket handshake, audit, SMS mock, parentContact, drag-drop) + frontend smoke

## Backlog / P1
- Twilio real credentials once you have them (set `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER`; the mock service auto-flips to real mode)
- Self-healing seed for timetable (insert-missing rather than gate-on-count)
- Kubernetes ingress WebSocket upgrades (Socket.IO currently long-polls; functional but noisy)

## P2
- Location/room double-booking detection
- Class postponement UX
- Attendance export to Excel
- i18n / Hindi UI
