/* ==========================================================================
   CampusPilot — React 18 Student Interface (BLDEA's CET, Vijayapur)
   ========================================================================== */

const { useState, useEffect, useMemo, useRef } = React;

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const TODAY_NAME = new Date().toLocaleDateString('en-US', { weekday: 'long' });
const DEFAULT_DAY = WEEKDAYS.includes(TODAY_NAME) ? TODAY_NAME : 'Monday';

function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function calcAttendanceMetrics(attended, total, criteriaPct) {
  const target = Math.min(99, Math.max(1, Number(criteriaPct) || 75));
  const c = target / 100;
  if (total <= 0) {
    return {
      pct: 0, target, status: 'neutral', needed: 0, canSkip: 0,
      shortLabel: 'No classes yet',
      instruction: `Criteria: ${target}% minimum attendance required.`
    };
  }
  const pct = (attended / total) * 100;
  if (pct < target) {
    const needed = Math.max(1, Math.ceil(((c * total - attended) / (1 - c)) - 1e-9));
    return {
      pct, target, status: 'danger', needed, canSkip: 0,
      shortLabel: `Attend next ${needed} class${needed > 1 ? 'es' : ''}`,
      instruction: `GO TO CLASS! Attend the next ${needed} class${needed > 1 ? 'es' : ''} in a row to reach ${target}%.`
    };
  }
  const canSkip = Math.max(0, Math.floor(((attended - c * total) / c) + 1e-9));
  if (canSkip === 0) {
    return {
      pct, target, status: 'warning', needed: 0, canSkip: 0,
      shortLabel: 'Attend next class',
      instruction: `Right on ${target}% — go to the next class (0 skips left).`
    };
  }
  return {
    pct, target, status: 'success', needed: 0, canSkip,
    shortLabel: `Safe • Can skip ${canSkip}`,
    instruction: `SAFE! You meet ${target}%. You can miss up to ${canSkip} class${canSkip > 1 ? 'es' : ''}.`
  };
}

function computeAcademicSummary(st) {
  const totalExp = st.experiments.length;
  const subExp = st.experiments.filter(e => e.submitted).length;
  const expScore = totalExp ? (subExp / totalExp) * 100 : 0;

  const totalAsg = st.assignments.length;
  const subAsg = st.assignments.filter(a => a.submitted).length;
  const asgScore = totalAsg ? (subAsg / totalAsg) * 100 : 0;

  const trackedSubs = st.subjects.filter(s => s.totalClasses > 0);
  const attScores = trackedSubs.map(s => {
    const m = calcAttendanceMetrics(s.attended, s.totalClasses, s.criteria);
    return m.pct >= m.target ? 100 : Math.max(0, (m.pct / m.target) * 100);
  });
  const attScore = attScores.length ? attScores.reduce((a, b) => a + b, 0) / attScores.length : 0;

  const weekTasks = st.examPrep.weekPlan.flatMap(d => d.tasks);
  const weekDone = weekTasks.filter(t => t.done).length;
  const flowDone = st.examPrep.dailyFlow.filter(f => f.done).length;
  const flowTotal = st.examPrep.dailyFlow.length;
  const hasExamData = weekTasks.length > 0 || flowTotal > 0;
  const examScore = hasExamData
    ? ((weekTasks.length ? (weekDone / weekTasks.length) * 65 : 0) + (flowTotal ? (flowDone / flowTotal) * 35 : 0))
    : 0;

  const hasAnyData = trackedSubs.length > 0 || totalExp > 0 || totalAsg > 0 || hasExamData;
  if (!hasAnyData) {
    return {
      score: 0,
      grade: '—',
      statusLabel: 'Ready',
      headline: 'Official BLDEA Div D timetable & roll numbers are loaded. Enter your attendance, practicals, assignments & exam plan.'
    };
  }

  const score = Math.round(attScore * 0.35 + expScore * 0.25 + asgScore * 0.20 + examScore * 0.20);
  let grade = 'A+';
  let statusLabel = 'Excellent Standing';
  if (score < 55) { grade = 'C'; statusLabel = 'Needs Attention'; }
  else if (score < 72) { grade = 'B'; statusLabel = 'Keep Improving'; }
  else if (score < 85) { grade = 'A'; statusLabel = 'On Track'; }

  const lowCount = trackedSubs.filter(s => calcAttendanceMetrics(s.attended, s.totalClasses, s.criteria).status === 'danger').length;
  const headline = lowCount > 0
    ? `${lowCount} subject${lowCount > 1 ? 's are' : ' is'} below ${st.globalCriteria}% attendance — attend those classes first.`
    : `All tracked subjects meet ${st.globalCriteria}% attendance.`;

  return { score, grade, statusLabel, headline };
}

function getTimeRangeForEntry(entry) {
  const idx = TIME_SLOTS.findIndex(t => t.id === entry.slot);
  if (idx < 0) return '';
  if (entry.span && entry.span > 1 && TIME_SLOTS[idx + entry.span - 1]) {
    const start = TIME_SLOTS[idx].label.split(' to ')[0].trim();
    const end = TIME_SLOTS[idx + entry.span - 1].label.split(' to ')[1].trim();
    return `${start} – ${end}`;
  }
  return TIME_SLOTS[idx].label.replace(' to ', ' – ');
}

function DueBadge({ isoDate, isSubmitted }) {
  if (isSubmitted) return <span className="badge badge-success">✓ Submitted</span>;
  if (!isoDate) return null;
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const due = new Date(isoDate + 'T00:00:00');
  const diff = Math.round((due - today) / 86400000);
  if (diff < 0) return <span className="badge badge-danger">Overdue</span>;
  if (diff === 0) return <span className="badge badge-danger">Due Today</span>;
  if (diff === 1) return <span className="badge badge-warning">Tomorrow</span>;
  if (diff <= 3) return <span className="badge badge-warning">In {diff}d</span>;
  return <span className="badge badge-neutral">{due.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</span>;
}

/* ---------------- Login Page Component ---------------- */
function LoginPage({ state, onLogin }) {
  const p = state.studentProfile || {};
  const [rollNo, setRollNo] = useState(p.rollNo || '250');
  const [name, setName] = useState(p.name || 'MOHAMMAD FAIZ SANGLIKAR');
  const [usn, setUsn] = useState(p.usn || '2BL26CS');
  const [batch, setBatch] = useState(state.batch || 'D2');
  const [branch, setBranch] = useState(p.department || 'B.E. Computer Science and Engineering (CSE)');
  const [semester, setSemester] = useState(p.semester || 'I Semester');

  const handleRollChange = (val) => {
    setRollNo(val);
    const match = DIV_D_STUDENTS.find(s => s.rollNo === val.trim());
    if (match) {
      setName(match.name);
      setUsn(match.usn);
      setBatch(getBatchForRoll(match.rollNo));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name.trim() || !usn.trim()) return;
    onLogin({
      rollNo: rollNo.trim(),
      name: name.trim(),
      usn: usn.trim().toUpperCase(),
      batch,
      department: branch,
      semester
    });
  };

  return (
    <section className="login-screen">
      <div className="login-card">
        <div className="login-brand">
          <div className="login-logo">🎓</div>
          <div className="login-college">BLDEA's V. P. Dr. P. G. Halakatti CET, Vijayapur</div>
          <h1>CampusPilot Student Login</h1>
          <p className="sub">Enter your details to open your academic dashboard</p>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          <label className="field">
            <span>Roll Number</span>
            <input type="text" className="input" placeholder="Enter roll number" value={rollNo} onChange={e => handleRollChange(e.target.value)} required autoComplete="off" />
          </label>

          <label className="field">
            <span>Student Name</span>
            <input type="text" className="input" placeholder="Enter student full name" value={name} onChange={e => setName(e.target.value)} required autoComplete="off" />
          </label>

          <div className="form-2">
            <label className="field">
              <span>USN</span>
              <input type="text" className="input" placeholder="e.g., 2BL26CS" value={usn} onChange={e => setUsn(e.target.value)} required autoComplete="off" />
            </label>
            <label className="field">
              <span>Batch</span>
              <select className="input" value={batch} onChange={e => setBatch(e.target.value)} required>
                <option value="D1">D1</option>
                <option value="D2">D2</option>
              </select>
            </label>
          </div>

          <label className="field">
            <span>Branch Name</span>
            <select className="input" value={branch} onChange={e => setBranch(e.target.value)} required>
              <option value="B.E. Computer Science and Engineering (CSE)">B.E. Computer Science and Engineering (CSE)</option>
              <option value="B.E. Information Science and Engineering (ISE)">B.E. Information Science and Engineering (ISE)</option>
              <option value="B.E. Artificial Intelligence and Machine Learning (AIML)">B.E. Artificial Intelligence and Machine Learning (AIML)</option>
              <option value="B.E. Electronics and Communication Engineering (ECE)">B.E. Electronics and Communication Engineering (ECE)</option>
              <option value="B.E. Electrical and Electronics Engineering (EEE)">B.E. Electrical and Electronics Engineering (EEE)</option>
              <option value="B.E. Mechanical Engineering (ME)">B.E. Mechanical Engineering (ME)</option>
              <option value="B.E. Civil Engineering (CE)">B.E. Civil Engineering (CE)</option>
            </select>
          </label>

          <label className="field">
            <span>Semester</span>
            <select className="input" value={semester} onChange={e => setSemester(e.target.value)} required>
              {['I Semester','II Semester','III Semester','IV Semester','V Semester','VI Semester','VII Semester','VIII Semester'].map(sem => (
                <option key={sem} value={sem}>{sem}</option>
              ))}
            </select>
          </label>

          <button type="submit" className="btn btn-primary login-submit-btn">Login to Dashboard →</button>
        </form>
      </div>
    </section>
  );
}

/* ---------------- Attendance SVG Bar Chart ---------------- */
function AttendanceBarChart({ subjects, globalCriteria }) {
  if (!subjects.length) return <div className="empty-box">No subjects added yet.</div>;
  const w = 880, h = 195, padL = 38, padR = 18, padT = 18, padB = 34;
  const plotW = w - padL - padR, plotH = h - padT - padB;
  const slot = plotW / subjects.length;
  const barW = Math.min(46, slot * 0.56);
  const critY = padT + plotH * (1 - globalCriteria / 100);

  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" style={{ maxHeight: 190, display: 'block' }}>
      <line x1={padL} y1={padT + plotH} x2={w - padR} y2={padT + plotH} stroke="var(--border-strong)" strokeWidth="1" />
      <text x={padL - 6} y={padT + 4} textAnchor="end" fontSize="10" fill="var(--muted)">100%</text>
      <text x={padL - 6} y={padT + plotH / 2 + 4} textAnchor="end" fontSize="10" fill="var(--muted)">50%</text>
      <text x={padL - 6} y={padT + plotH + 3} textAnchor="end" fontSize="10" fill="var(--muted)">0%</text>
      {subjects.map((s, i) => {
        const m = calcAttendanceMetrics(s.attended, s.totalClasses, s.criteria);
        const bh = Math.max(4, (Math.min(100, m.pct) / 100) * plotH);
        const x = padL + i * slot + (slot - barW) / 2;
        const y = padT + plotH - bh;
        const fill = m.status === 'danger' ? '#ef4444' : (m.status === 'warning' ? '#f59e0b' : (m.status === 'neutral' ? '#cbd5e1' : '#16a34a'));
        const shortCode = s.code.split('/')[0];
        return (
          <g key={s.id}>
            <rect x={x} y={y} width={barW} height={bh} rx="6" fill={fill} opacity="0.92" />
            <text x={x + barW / 2} y={y - 5} textAnchor="middle" fontSize="11" fontWeight="800" fill="currentColor">{m.pct.toFixed(0)}%</text>
            <text x={x + barW / 2} y={h - 10} textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--muted)">{shortCode}</text>
          </g>
        );
      })}
      <line x1={padL} y1={critY} x2={w - padR} y2={critY} stroke="#15803d" strokeWidth="2" strokeDasharray="6 4" />
      <text x={w - padR} y={critY - 5} textAnchor="end" fontSize="11" fontWeight="800" fill="#15803d">Target {globalCriteria}%</text>
    </svg>
  );
}

/* ---------------- Main Student App ---------------- */
function StudentApp() {
  const [state, setState] = useState(() => loadState());
  const [activeTab, setActiveTab] = useState('dashboard');
  const [selectedDay, setSelectedDay] = useState(DEFAULT_DAY);
  const [pracSubFilter, setPracSubFilter] = useState('all');
  const [pracStatusFilter, setPracStatusFilter] = useState('pending');
  const [asgSubFilter, setAsgSubFilter] = useState('all');
  const [asgStatusFilter, setAsgStatusFilter] = useState('pending');
  const [modalType, setModalType] = useState(null); // 'studentSwitcher' | 'report' | 'settings' | 'addExp' | 'addAsg' | 'addSub' | 'addStep'
  const [studentSearch, setStudentSearch] = useState('');
  const [toasts, setToasts] = useState([]);

  // Focus timer
  const [timerSec, setTimerSec] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);

  const pushToast = (msg) => {
    const id = uid('t');
    setToasts(prev => [...prev, { id, msg }]);
    setTimeout(() => setToasts(prev => prev.filter(x => x.id !== id)), 2400);
  };

  const updateState = (updater, toastMsg) => {
    setState(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      saveState(next);
      return next;
    });
    if (toastMsg) pushToast(toastMsg);
  };

  useEffect(() => {
    document.body.classList.toggle('dark', state.theme === 'dark');
  }, [state.theme]);

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === STORAGE_KEY) setState(loadState());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    if (!timerRunning) return;
    const iv = setInterval(() => {
      setTimerSec(sec => {
        if (sec <= 1) {
          setTimerRunning(false);
          pushToast('🎉 Study session complete!');
          return 0;
        }
        return sec - 1;
      });
    }, 1000);
    return () => clearInterval(iv);
  }, [timerRunning]);

  const getSubject = (id) => state.subjects.find(s => s.id === id) || {
    id, code: 'GEN', name: 'General', shortName: 'General', faculty: 'Faculty',
    attended: 0, totalClasses: 0, criteria: state.globalCriteria
  };

  const summary = useMemo(() => computeAcademicSummary(state), [state]);

  if (!state.isLoggedIn) {
    return (
      <>
        <LoginPage
          state={state}
          onLogin={({ rollNo, name, usn, batch, department, semester }) => {
            updateState(prev => ({
              ...prev,
              isLoggedIn: true,
              batch,
              studentProfile: { ...prev.studentProfile, rollNo, name, usn, department, semester }
            }), `Welcome, ${name}!`);
          }}
        />
        <div className="toast-container">
          {toasts.map(t => <div key={t.id} className="toast">{t.msg}</div>)}
        </div>
      </>
    );
  }

  const p = state.studentProfile || {};
  const shortName = (p.name || 'Student').split(' ').slice(0, 2).join(' ');
  const pendExpCount = state.experiments.filter(e => !e.submitted).length;
  const pendAsgCount = state.assignments.filter(a => !a.submitted).length;
  const lowAttSubjects = state.subjects.filter(s => calcAttendanceMetrics(s.attended, s.totalClasses, s.criteria).status === 'danger');

  const attTot = state.subjects.reduce((a, s) => a + s.totalClasses, 0);
  const attAtt = state.subjects.reduce((a, s) => a + s.attended, 0);
  const avgAtt = attTot ? ((attAtt / attTot) * 100).toFixed(0) : '0';

  const weekTasks = state.examPrep.weekPlan.flatMap(d => d.tasks);
  const weekDone = weekTasks.filter(t => t.done).length;
  const weekPct = weekTasks.length ? Math.round((weekDone / weekTasks.length) * 100) : 0;

  const deg = Math.min(360, Math.max(0, (summary.score / 100) * 360));
  const ringCol = summary.score >= 80 ? '#4ade80' : (summary.score >= 60 ? '#fbbf24' : '#f87171');

  const pendingCombined = [
    ...state.experiments.filter(e => !e.submitted).map(e => ({
      kind: 'Practical', id: e.id, title: `Exp #${e.number}: ${e.title}`,
      sub: `${getSubject(e.subjectId).code} • ${getSubject(e.subjectId).faculty}`, due: e.dueDate
    })),
    ...state.assignments.filter(a => !a.submitted).map(a => ({
      kind: 'Assignment', id: a.id, title: `Asg #${a.number}: ${a.title}`,
      sub: `${getSubject(a.subjectId).code} • ${getSubject(a.subjectId).faculty}`, due: a.dueDate
    }))
  ].sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999')).slice(0, 4);

  const renderReportSheet = () => (
    <div className="report-sheet">
      <div className="report-header">
        <h2>{p.collegeName || 'College Academic Report'}</h2>
        <div style={{ color: '#15803d', fontWeight: 700, fontSize: '0.84rem' }}>CampusPilot — Student Academic Progress &amp; Attendance Report</div>
      </div>
      <div className="report-meta">
        <div><strong>Student Name:</strong> {p.name}</div>
        <div><strong>Roll No / USN:</strong> {p.rollNo} &nbsp;•&nbsp; {p.usn || '2BL26CS'} (Batch {state.batch || 'D2'})</div>
        <div><strong>Branch:</strong> {p.department}</div>
        <div><strong>Semester:</strong> {p.semester} (Div D • Room D 211)</div>
        <div><strong>Overall Score:</strong> {summary.score}/100 (Grade {summary.grade})</div>
        <div><strong>Min. Attendance Criteria:</strong> {state.globalCriteria}%</div>
      </div>
      <table className="report-table">
        <thead>
          <tr><th>Subject Code &amp; Name</th><th>Staff Name</th><th>Practicals</th><th>Assignments</th><th>Attendance</th><th>Status</th></tr>
        </thead>
        <tbody>
          {state.subjects.map(s => {
            const m = calcAttendanceMetrics(s.attended, s.totalClasses, s.criteria);
            const exps = state.experiments.filter(e => e.subjectId === s.id);
            const asgs = state.assignments.filter(a => a.subjectId === s.id);
            return (
              <tr key={s.id}>
                <td><strong>{s.code}</strong> {s.name}</td>
                <td>{s.faculty}</td>
                <td>{exps.filter(e => e.submitted).length}/{exps.length}</td>
                <td>{asgs.filter(a => a.submitted).length}/{asgs.length}</td>
                <td><strong>{m.pct.toFixed(1)}%</strong> ({s.attended}/{s.totalClasses})</td>
                <td>{m.shortLabel}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="report-sigs-4">
        <div className="sig-line">First Year Co-ordinator</div>
        <div className="sig-line">Academic Co-ordinator</div>
        <div className="sig-line">Vice Principal (Academic &amp; R&amp;D)</div>
        <div className="sig-line">Principal<br /><span style={{ fontWeight: 500, fontSize: '0.68rem' }}>BLDEA's V.P. Dr. P.G.H CET</span></div>
      </div>
    </div>
  );

  // Filtered practicals & assignments
  const labSubjects = state.subjects.filter(s => s.hasLab || state.experiments.some(e => e.subjectId === s.id));
  const filteredPracticals = state.experiments
    .filter(e => pracSubFilter === 'all' || e.subjectId === pracSubFilter)
    .filter(e => pracStatusFilter === 'all' || (pracStatusFilter === 'pending' ? !e.submitted : e.submitted))
    .sort((a, b) => Number(a.submitted) - Number(b.submitted) || (a.dueDate || '9999').localeCompare(b.dueDate || '9999'));

  const asgSubjects = state.subjects.filter(s => !s.hasLab || state.assignments.some(a => a.subjectId === s.id));
  const filteredAssignments = state.assignments
    .filter(a => asgSubFilter === 'all' || a.subjectId === asgSubFilter)
    .filter(a => asgStatusFilter === 'all' || (asgStatusFilter === 'pending' ? !a.submitted : a.submitted))
    .sort((a, b) => Number(a.submitted) - Number(b.submitted) || (a.dueDate || '9999').localeCompare(b.dueDate || '9999'));

  const rank = { danger: 0, warning: 1, success: 2, neutral: 3 };
  const sortedAttendance = state.subjects
    .map(sub => ({ sub, m: calcAttendanceMetrics(sub.attended, sub.totalClasses, sub.criteria) }))
    .sort((a, b) => rank[a.m.status] - rank[b.m.status] || a.m.pct - b.m.pct);

  const dayEntries = (WEEKLY_TIMETABLE[selectedDay] || []).filter(e => e.batch === 'ALL' || e.batch === (state.batch || 'D2'));

  // Exam countdown
  let countdownText = 'Set Exam Date';
  if (state.examPrep.examDate) {
    const t0 = new Date(); t0.setHours(0, 0, 0, 0);
    const ex = new Date(state.examPrep.examDate + 'T00:00:00');
    const diff = Math.max(0, Math.round((ex - t0) / 86400000));
    countdownText = diff === 0 ? 'Exam Today!' : `${diff} days left`;
  }

  const mm = String(Math.floor(timerSec / 60)).padStart(2, '0');
  const ss = String(timerSec % 60).padStart(2, '0');
  const nextFlowIdx = state.examPrep.dailyFlow.findIndex(s => !s.done);

  return (
    <>
      <div className="app-wrapper">
        {/* Top Navbar */}
        <header className="navbar">
          <div className="navbar-inner">
            <div className="brand" onClick={() => setActiveTab('dashboard')} role="button" tabIndex={0}>
              <div className="brand-logo">🎓</div>
              <div>
                <div className="brand-name">CampusPilot</div>
                <div className="brand-student">{shortName} • {p.semester || 'I Semester'} • Roll {p.rollNo || '250'}</div>
              </div>
            </div>

            <nav className="top-tabs" aria-label="Primary navigation">
              <button className={`tab-btn ${activeTab === 'dashboard' ? 'active' : ''}`} onClick={() => setActiveTab('dashboard')}>🏠 Home</button>
              <button className={`tab-btn ${activeTab === 'timetable' ? 'active' : ''}`} onClick={() => setActiveTab('timetable')}>🗓️ Timetable</button>
              <button className={`tab-btn ${activeTab === 'practicals' ? 'active' : ''}`} onClick={() => setActiveTab('practicals')}>
                🧪 Practicals {pendExpCount > 0 && <span className="tab-pill">{pendExpCount}</span>}
              </button>
              <button className={`tab-btn ${activeTab === 'assignments' ? 'active' : ''}`} onClick={() => setActiveTab('assignments')}>
                📝 Assignments {pendAsgCount > 0 && <span className="tab-pill">{pendAsgCount}</span>}
              </button>
              <button className={`tab-btn ${activeTab === 'attendance' ? 'active' : ''}`} onClick={() => setActiveTab('attendance')}>
                📅 Attendance {lowAttSubjects.length > 0 && <span className="tab-pill danger">{lowAttSubjects.length}</span>}
              </button>
              <button className={`tab-btn ${activeTab === 'examprep' ? 'active' : ''}`} onClick={() => setActiveTab('examprep')}>🎯 Exam Plan</button>
            </nav>

            <div className="nav-actions">
              <button className="btn btn-soft btn-sm" onClick={() => { setStudentSearch(''); setModalType('studentSwitcher'); }}>👤 Roll {p.rollNo || '250'} ▾</button>
              <button className="btn btn-soft btn-sm" onClick={() => setModalType('report')}>🖨️ Report</button>
              <button className="icon-btn" onClick={() => setModalType('settings')} title="Settings">⚙</button>
              <button className="btn btn-ghost btn-sm" onClick={() => updateState(prev => ({ ...prev, isLoggedIn: false }), 'Logged out.')}>Logout</button>
            </div>
          </div>
        </header>

        <main className="container">
          {/* 1. HOME */}
          {activeTab === 'dashboard' && (
            <section className="view active">
              <div className="hero-strip">
                <div className="hero-left">
                  <div className="score-circle" style={{ background: `conic-gradient(${ringCol} ${deg}deg, rgba(255,255,255,0.18) 0deg)` }}>
                    <div className="score-inner">
                      <strong>{summary.score}</strong>
                      <span>Score</span>
                    </div>
                  </div>
                  <div className="hero-text">
                    <h1>{p.name || 'Student'} — Roll {p.rollNo || '250'}</h1>
                    <p>{summary.headline}</p>
                  </div>
                </div>
                <div className="inline-actions">
                  <button className="btn btn-white btn-sm" onClick={() => setActiveTab('timetable')}>🗓️ Today's Timetable</button>
                  <button className="btn btn-outline-white btn-sm" onClick={() => setModalType('report')}>🖨️ Print Report</button>
                </div>
              </div>

              <div className="summary-grid">
                <div className="summary-card" onClick={() => setActiveTab('practicals')}>
                  <div className="summary-label"><span>Practical Journal</span><span>🧪</span></div>
                  <div className="summary-num">{state.experiments.length - pendExpCount} / {state.experiments.length}</div>
                  <div className="summary-note">{pendExpCount} pending to submit</div>
                </div>
                <div className="summary-card" onClick={() => setActiveTab('assignments')}>
                  <div className="summary-label"><span>Assignments</span><span>📝</span></div>
                  <div className="summary-num">{state.assignments.length - pendAsgCount} / {state.assignments.length}</div>
                  <div className="summary-note">{pendAsgCount} pending to submit</div>
                </div>
                <div className="summary-card" onClick={() => setActiveTab('attendance')}>
                  <div className="summary-label"><span>Attendance</span><span>📅</span></div>
                  <div className="summary-num">{avgAtt}%</div>
                  <div className="summary-note">{lowAttSubjects.length ? `${lowAttSubjects.length} subject(s) below ${state.globalCriteria}%` : `All above ${state.globalCriteria}%`}</div>
                </div>
                <div className="summary-card" onClick={() => setActiveTab('examprep')}>
                  <div className="summary-label"><span>7-Day Revision</span><span>🎯</span></div>
                  <div className="summary-num">{weekPct}%</div>
                  <div className="summary-note">{weekDone} of {weekTasks.length} tasks done</div>
                </div>
              </div>

              {attTot === 0 ? (
                <div className="alert-strip safe">
                  <div><strong>📅 Attendance Not Entered Yet:</strong> Open the Attendance or Timetable tab to view your subjects.</div>
                  <button className="btn btn-soft btn-sm" onClick={() => setActiveTab('attendance')}>Open Attendance →</button>
                </div>
              ) : lowAttSubjects.length > 0 ? (
                <div className="alert-strip">
                  <div>
                    <strong>🚨 GO TO CLASS: </strong>
                    {lowAttSubjects.map((s, idx) => {
                      const m = calcAttendanceMetrics(s.attended, s.totalClasses, s.criteria);
                      return (
                        <span key={s.id}>
                          {idx > 0 ? ' • ' : ''}
                          <strong>{s.code} {s.shortName || s.name}</strong> ({m.pct.toFixed(0)}% → attend next <strong>{m.needed}</strong> classes)
                        </span>
                      );
                    })}
                  </div>
                  <button className="btn btn-soft btn-sm" onClick={() => setActiveTab('attendance')}>Open Attendance →</button>
                </div>
              ) : (
                <div className="alert-strip safe">
                  <div><strong>✅ Attendance Safe!</strong> All subjects meet your {state.globalCriteria}% criteria.</div>
                  <button className="btn btn-soft btn-sm" onClick={() => setActiveTab('attendance')}>View Details →</button>
                </div>
              )}

              <div className="two-col">
                <div className="card">
                  <div className="card-head">
                    <div>
                      <h2>Next Things To Submit</h2>
                      <p className="sub">Pending practicals &amp; assignments for faculty</p>
                    </div>
                    <button className="link-btn" onClick={() => setActiveTab('practicals')}>See all →</button>
                  </div>
                  <div className="simple-list">
                    {pendingCombined.length ? pendingCombined.map(item => (
                      <div key={item.id} className="simple-row">
                        <div className="row-left">
                          <button
                            className="check-circle"
                            title="Mark submitted"
                            onClick={() => updateState(prev => ({
                              ...prev,
                              experiments: item.kind === 'Practical' ? prev.experiments.map(e => e.id === item.id ? { ...e, submitted: true } : e) : prev.experiments,
                              assignments: item.kind === 'Assignment' ? prev.assignments.map(a => a.id === item.id ? { ...a, submitted: true } : a) : prev.assignments
                            }), 'Marked as submitted to faculty!')}
                          >✓</button>
                          <div>
                            <div className="row-title">{item.title}</div>
                            <div className="row-meta">{item.kind} • {item.sub}</div>
                          </div>
                        </div>
                        <div className="row-actions"><DueBadge isoDate={item.due} isSubmitted={false} /></div>
                      </div>
                    )) : (
                      <div className="empty-box">No pending experiments or assignments yet. Add them in Practicals or Assignments.</div>
                    )}
                  </div>
                </div>

                <div className="card">
                  <div className="card-head">
                    <div>
                      <h2>Today's Small Study Flowchart</h2>
                      <p className="sub">Tap each step as you finish it</p>
                    </div>
                    <button className="link-btn" onClick={() => setActiveTab('examprep')}>7-Day Plan →</button>
                  </div>
                  {state.examPrep.dailyFlow.length ? state.examPrep.dailyFlow.map((step, i) => (
                    <div
                      key={step.id}
                      className={`mini-flow-item ${step.done ? 'done' : ''}`}
                      onClick={() => updateState(prev => ({
                        ...prev,
                        examPrep: {
                          ...prev.examPrep,
                          dailyFlow: prev.examPrep.dailyFlow.map(f => f.id === step.id ? { ...f, done: !f.done } : f)
                        }
                      }))}
                    >
                      <span>{step.done ? '✅' : `${i + 1}.`}</span>
                      <span>{step.icon} <strong>{step.title}</strong></span>
                      <span className="sub" style={{ marginLeft: 'auto' }}>{step.minutes}m</span>
                    </div>
                  )) : (
                    <div className="empty-box">No daily flowchart steps yet. Open <strong>Exam Plan</strong> to add yours.</div>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* 2. TIMETABLE */}
          {activeTab === 'timetable' && (
            <section className="view active">
              <div className="page-head">
                <div>
                  <h1>🗓️ Class Time Table — Div D (Room D 211)</h1>
                  <p className="sub">BLDEA's V.P. Dr. P.G. Halakatti CET • I Semester B.E. CSE (P-Cycle) • W.E.F. 31.08.2026</p>
                </div>
                <div className="head-actions">
                  <div className="pill-tabs">
                    <button className={`pill-tab ${state.batch === 'D1' ? 'active' : ''}`} onClick={() => updateState(prev => ({ ...prev, batch: 'D1' }), 'Switched to Batch D1')}>Batch D1 (190–221)</button>
                    <button className={`pill-tab ${state.batch === 'D2' ? 'active' : ''}`} onClick={() => updateState(prev => ({ ...prev, batch: 'D2' }), 'Switched to Batch D2')}>Batch D2 (222–252)</button>
                  </div>
                </div>
              </div>

              <div className="card">
                <div className="card-head wrap">
                  <div>
                    <h2>{selectedDay === TODAY_NAME ? "Today's" : `${selectedDay}'s`} Classes (Batch {state.batch || 'D2'} • Room D 211)</h2>
                    <p className="sub">Color-coded by your attendance status for each subject</p>
                  </div>
                  <select className="input select" value={selectedDay} onChange={e => setSelectedDay(e.target.value)}>
                    {WEEKDAYS.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div className="simple-list">
                  {dayEntries.length ? dayEntries.map((entry, i) => {
                    const sub = getSubject(entry.subjectId);
                    const m = calcAttendanceMetrics(sub.attended, sub.totalClasses, sub.criteria);
                    return (
                      <div key={i} className="simple-row">
                        <div className="row-left">
                          <span className="badge badge-primary" style={{ minWidth: 136, justifyContent: 'center' }}>{getTimeRangeForEntry(entry)}</span>
                          <div>
                            <div className="row-title">{entry.label} — {sub.shortName || sub.name}</div>
                            <div className="row-meta">{sub.faculty} • {entry.isLab ? 'Lab Session' : 'Room D 211'} • {m.shortLabel}</div>
                          </div>
                        </div>
                        <div className="row-actions">
                          <span className={`badge badge-${m.status}`}>
                            {m.status === 'danger' ? `🔴 GO TO CLASS (${m.pct.toFixed(0)}%)` : m.status === 'warning' ? `🟡 Attend (${m.pct.toFixed(0)}%)` : m.status === 'neutral' ? '0/0 entered' : `🟢 Safe (${m.pct.toFixed(0)}%)`}
                          </span>
                        </div>
                      </div>
                    );
                  }) : (
                    <div className="empty-box">No scheduled classes for Batch {state.batch || 'D2'} on {selectedDay}.</div>
                  )}
                </div>
              </div>

              <div className="card">
                <div className="card-head">
                  <div>
                    <h2>Full Weekly Schedule (Monday – Saturday)</h2>
                    <p className="sub">Shows all Division D periods (your active batch is highlighted)</p>
                  </div>
                </div>
                <div className="tt-scroll">
                  <table className="tt-table">
                    <thead>
                      <tr>
                        <th>TIME / DAY</th>
                        {TIME_SLOTS.map(t => <th key={t.id}>{t.label}</th>)}
                      </tr>
                    </thead>
                    <tbody>
                      {WEEKDAYS.map((day, rowIdx) => {
                        const entries = WEEKLY_TIMETABLE[day] || [];
                        const cells = [];
                        let skip = 0;
                        TIME_SLOTS.forEach((slotObj) => {
                          if (skip > 0) { skip--; return; }
                          if (slotObj.isBreak) {
                            if (rowIdx === 0) {
                              cells.push(<td key={slotObj.id} className="tt-break-cell" rowSpan={WEEKDAYS.length}>{slotObj.breakName}</td>);
                            }
                            return;
                          }
                          const matching = entries.filter(e => e.slot === slotObj.id);
                          if (!matching.length) {
                            cells.push(<td key={slotObj.id} className="sub"></td>);
                            return;
                          }
                          const span = Math.max(...matching.map(e => e.span || 1));
                          if (span > 1) skip = span - 1;
                          cells.push(
                            <td key={slotObj.id} colSpan={span}>
                              <div className="tt-cell-stack">
                                {matching.map((entry, idx) => {
                                  const sub = getSubject(entry.subjectId);
                                  const m = calcAttendanceMetrics(sub.attended, sub.totalClasses, sub.criteria);
                                  const isMine = entry.batch === 'ALL' || entry.batch === (state.batch || 'D2');
                                  const cls = !isMine ? 'other-batch' : (m.status === 'danger' ? 'urgent' : (entry.isLab ? 'lab' : ''));
                                  return (
                                    <div key={idx} className={`tt-slot ${cls}`}>
                                      <div>{entry.label}</div>
                                      <div className="tt-slot-sub">{sub.shortName || sub.name} • {m.pct.toFixed(0)}%</div>
                                    </div>
                                  );
                                })}
                              </div>
                            </td>
                          );
                        });
                        return (
                          <tr key={day}>
                            <td className="tt-day-cell">
                              {day} {day === TODAY_NAME && <span className="badge badge-primary" style={{ fontSize: '0.65rem' }}>Today</span>}
                            </td>
                            {cells}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="card">
                <div className="card-head">
                  <div>
                    <h2>Subject Codes &amp; Faculty Directory</h2>
                    <p className="sub">All 9 subjects for I Semester B.E. CSE (P-Cycle, Div D)</p>
                  </div>
                </div>
                <div className="tt-scroll">
                  <table className="dir-table">
                    <thead><tr><th>Sl No</th><th>Sub. Code</th><th>Subject Name</th><th>Staff Name</th><th>Attendance</th></tr></thead>
                    <tbody>
                      {state.subjects.map((s, idx) => {
                        const m = calcAttendanceMetrics(s.attended, s.totalClasses, s.criteria);
                        return (
                          <tr key={s.id}>
                            <td>{idx + 1}</td>
                            <td><strong>{s.code}</strong></td>
                            <td>{s.name}</td>
                            <td>{s.faculty}</td>
                            <td><span className={`badge badge-${m.status}`}>{m.pct.toFixed(0)}% ({s.attended}/{s.totalClasses})</span></td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {/* 3. PRACTICALS */}
          {activeTab === 'practicals' && (
            <section className="view active">
              <div className="page-head">
                <div>
                  <h1>🧪 Practical Journal Book</h1>
                  <p className="sub">Total experiments, submitted to faculty, and pending tasks</p>
                </div>
                <div className="head-actions">
                  <select className="input select" value={pracSubFilter} onChange={e => setPracSubFilter(e.target.value)}>
                    <option value="all">All Subjects</option>
                    {state.subjects.map(s => <option key={s.id} value={s.id}>{s.code} — {s.shortName || s.name}</option>)}
                  </select>
                  <button className="btn btn-primary" onClick={() => setModalType('addExp')}>+ Add Experiment</button>
                </div>
              </div>

              <div className="subject-strip">
                {labSubjects.map(sub => {
                  const all = state.experiments.filter(e => e.subjectId === sub.id);
                  const done = all.filter(e => e.submitted).length;
                  const pend = all.length - done;
                  const pct = all.length ? Math.round((done / all.length) * 100) : 0;
                  return (
                    <div key={sub.id} className="mini-subject-card">
                      <h3>{sub.code} • {sub.shortName || sub.name}</h3>
                      <div className="sub" style={{ fontSize: '0.74rem' }}>{sub.faculty}</div>
                      <div className="mini-counts">
                        <span>Submitted: <strong>{done}/{all.length}</strong></span>
                        <span style={{ color: pend ? 'var(--warning)' : 'var(--success)', fontWeight: 700 }}>{pend ? `${pend} Pending` : 'Complete'}</span>
                      </div>
                      <div className="progress-track"><div className={`progress-fill ${pct === 100 ? 'done' : ''}`} style={{ width: `${pct}%` }} /></div>
                    </div>
                  );
                })}
              </div>

              <div className="card">
                <div className="card-head">
                  <div className="pill-tabs">
                    {['pending', 'submitted', 'all'].map(f => (
                      <button key={f} className={`pill-tab ${pracStatusFilter === f ? 'active' : ''}`} onClick={() => setPracStatusFilter(f)}>
                        {f === 'pending' ? 'Pending Tasks' : f === 'submitted' ? 'Submitted' : 'All'}
                      </button>
                    ))}
                  </div>
                  <span className="sub">{filteredPracticals.length} experiment{filteredPracticals.length === 1 ? '' : 's'}</span>
                </div>
                <div className="simple-list">
                  {filteredPracticals.length ? filteredPracticals.map(exp => {
                    const sub = getSubject(exp.subjectId);
                    return (
                      <div key={exp.id} className={`simple-row ${exp.submitted ? 'submitted' : ''}`}>
                        <div className="row-left">
                          <button
                            className={`check-circle ${exp.submitted ? 'checked' : ''}`}
                            onClick={() => updateState(prev => ({
                              ...prev,
                              experiments: prev.experiments.map(x => x.id === exp.id ? { ...x, submitted: !x.submitted } : x)
                            }), exp.submitted ? 'Moved to pending.' : 'Experiment submitted!')}
                          >✓</button>
                          <div>
                            <div className="row-title">Exp #{exp.number}: {exp.title}</div>
                            <div className="row-meta">{sub.code} ({sub.shortName || sub.name}) • Faculty: {sub.faculty}</div>
                          </div>
                        </div>
                        <div className="row-actions">
                          <DueBadge isoDate={exp.dueDate} isSubmitted={exp.submitted} />
                          <button className="btn btn-ghost btn-xs" onClick={() => updateState(prev => ({ ...prev, experiments: prev.experiments.filter(x => x.id !== exp.id) }), 'Removed.')}>✕</button>
                        </div>
                      </div>
                    );
                  }) : (
                    <div className="empty-box">No experiments here! Switch tabs or click <strong>+ Add Experiment</strong>.</div>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* 4. ASSIGNMENTS */}
          {activeTab === 'assignments' && (
            <section className="view active">
              <div className="page-head">
                <div>
                  <h1>📝 Assignments</h1>
                  <p className="sub">Track submitted vs pending assignments and finish remaining tasks</p>
                </div>
                <div className="head-actions">
                  <select className="input select" value={asgSubFilter} onChange={e => setAsgSubFilter(e.target.value)}>
                    <option value="all">All Subjects</option>
                    {state.subjects.map(s => <option key={s.id} value={s.id}>{s.code} — {s.shortName || s.name}</option>)}
                  </select>
                  <button className="btn btn-primary" onClick={() => setModalType('addAsg')}>+ Add Assignment</button>
                </div>
              </div>

              <div className="subject-strip">
                {asgSubjects.map(sub => {
                  const all = state.assignments.filter(a => a.subjectId === sub.id);
                  const done = all.filter(a => a.submitted).length;
                  const pend = all.length - done;
                  const pct = all.length ? Math.round((done / all.length) * 100) : 0;
                  return (
                    <div key={sub.id} className="mini-subject-card">
                      <h3>{sub.code} • {sub.shortName || sub.name}</h3>
                      <div className="sub" style={{ fontSize: '0.74rem' }}>{sub.faculty}</div>
                      <div className="mini-counts">
                        <span>Submitted: <strong>{done}/{all.length}</strong></span>
                        <span style={{ color: pend ? 'var(--warning)' : 'var(--success)', fontWeight: 700 }}>{pend ? `${pend} Pending` : 'All Done'}</span>
                      </div>
                      <div className="progress-track"><div className={`progress-fill ${pct === 100 ? 'done' : ''}`} style={{ width: `${pct}%` }} /></div>
                    </div>
                  );
                })}
              </div>

              <div className="card">
                <div className="card-head">
                  <div className="pill-tabs">
                    {['pending', 'submitted', 'all'].map(f => (
                      <button key={f} className={`pill-tab ${asgStatusFilter === f ? 'active' : ''}`} onClick={() => setAsgStatusFilter(f)}>
                        {f === 'pending' ? 'Pending Tasks' : f === 'submitted' ? 'Submitted' : 'All'}
                      </button>
                    ))}
                  </div>
                  <span className="sub">{filteredAssignments.length} assignment{filteredAssignments.length === 1 ? '' : 's'}</span>
                </div>
                <div className="simple-list">
                  {filteredAssignments.length ? filteredAssignments.map(asg => {
                    const sub = getSubject(asg.subjectId);
                    return (
                      <div key={asg.id} className={`simple-row ${asg.submitted ? 'submitted' : ''}`}>
                        <div className="row-left">
                          <button
                            className={`check-circle ${asg.submitted ? 'checked' : ''}`}
                            onClick={() => updateState(prev => ({
                              ...prev,
                              assignments: prev.assignments.map(x => x.id === asg.id ? { ...x, submitted: !x.submitted } : x)
                            }), asg.submitted ? 'Moved to pending.' : 'Assignment submitted!')}
                          >✓</button>
                          <div>
                            <div className="row-title">Assignment #{asg.number}: {asg.title}</div>
                            <div className="row-meta">{sub.code} ({sub.shortName || sub.name}) • Faculty: {sub.faculty}</div>
                          </div>
                        </div>
                        <div className="row-actions">
                          <DueBadge isoDate={asg.dueDate} isSubmitted={asg.submitted} />
                          <button className="btn btn-ghost btn-xs" onClick={() => updateState(prev => ({ ...prev, assignments: prev.assignments.filter(x => x.id !== asg.id) }), 'Removed.')}>✕</button>
                        </div>
                      </div>
                    );
                  }) : (
                    <div className="empty-box">No assignments here! Click <strong>+ Add Assignment</strong> to add one.</div>
                  )}
                </div>
              </div>
            </section>
          )}

          {/* 5. ATTENDANCE (Read-only cards — no Present/Absent/Edit buttons!) */}
          {activeTab === 'attendance' && (
            <section className="view active">
              <div className="page-head">
                <div>
                  <h1>📅 Attendance &amp; Class Instructions</h1>
                  <p className="sub">Know how many classes you must attend to complete your criteria</p>
                </div>
                <div className="head-actions">
                  <label className="criteria-box">
                    <span>Criteria:</span>
                    <input
                      type="number" min="50" max="99" value={state.globalCriteria}
                      onChange={e => {
                        const val = Math.min(99, Math.max(50, parseInt(e.target.value, 10) || 75));
                        updateState(prev => ({
                          ...prev,
                          globalCriteria: val,
                          subjects: prev.subjects.map(s => ({ ...s, criteria: val }))
                        }), `Attendance criteria set to ${val}%`);
                      }}
                    />
                    <span>%</span>
                  </label>
                  <button className="btn btn-primary" onClick={() => setModalType('addSub')}>+ Add Subject</button>
                </div>
              </div>

              <div className="card">
                <div className="card-head">
                  <div>
                    <h2>Attendance Overview</h2>
                    <p className="sub">Red bars are below criteria — attend those classes first!</p>
                  </div>
                </div>
                <AttendanceBarChart subjects={state.subjects} globalCriteria={state.globalCriteria} />
              </div>

              <div className="attendance-grid">
                {sortedAttendance.map(({ sub, m }) => (
                  <div key={sub.id} className="att-card">
                    <div className="att-head">
                      <div>
                        <div style={{ fontSize: '0.74rem', fontWeight: 800, color: 'var(--primary)' }}>{sub.code}</div>
                        <h3 style={{ fontSize: '0.96rem' }}>{sub.name}</h3>
                        <div className="sub">{sub.attended} / {sub.totalClasses} classes • {sub.faculty}</div>
                      </div>
                      <div className={`att-pct ${m.status}`}>{m.pct.toFixed(0)}%</div>
                    </div>
                    <div
                      className={`att-guide ${m.status === 'neutral' ? 'success' : m.status}`}
                      style={m.status === 'neutral' ? { background: 'var(--surface-2)', color: 'var(--muted)', border: '1px solid var(--border)' } : undefined}
                    >
                      {m.status === 'danger' ? '🔴 ' : m.status === 'warning' ? '🟡 ' : m.status === 'neutral' ? 'ℹ️ ' : '🟢 '}
                      {m.instruction}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 6. EXAM PLAN */}
          {activeTab === 'examprep' && (
            <section className="view active">
              <div className="page-head">
                <div>
                  <h1>🎯 Exam Flowchart &amp; 1-Week Revision</h1>
                  <p className="sub">Follow a small flowchart daily and complete your 7-day revision plan</p>
                </div>
                <div className="head-actions">
                  <label className="criteria-box">
                    <span>Exam Date:</span>
                    <input
                      type="date"
                      value={state.examPrep.examDate || ''}
                      onChange={e => updateState(prev => ({ ...prev, examPrep: { ...prev.examPrep, examDate: e.target.value } }), 'Exam date updated!')}
                    />
                  </label>
                  <span className="countdown-pill">{countdownText}</span>
                </div>
              </div>

              <div className="card">
                <div className="card-head wrap">
                  <div>
                    <h2>1. Daily Small Study Flowchart</h2>
                    <p className="sub">Click any box to mark it complete</p>
                  </div>
                  <div className="inline-actions">
                    <select
                      className="input select"
                      value={state.examPrep.template || 'custom'}
                      onChange={e => {
                        const key = e.target.value;
                        updateState(prev => ({
                          ...prev,
                          examPrep: {
                            ...prev.examPrep,
                            template: key,
                            dailyFlow: JSON.parse(JSON.stringify(FLOWCHART_TEMPLATES[key] || []))
                          }
                        }), 'Flowchart updated!');
                      }}
                    >
                      <option value="custom">Custom Flowchart</option>
                      <option value="concept">Load Theory Flow</option>
                      <option value="numerical">Load Problem Flow</option>
                      <option value="viva">Load Viva Flow</option>
                    </select>
                    <div className="timer-pill">
                      <span>{mm}:{ss}</span>
                      <button className="btn btn-soft btn-xs" onClick={() => setTimerRunning(r => !r)}>{timerRunning ? 'Pause' : 'Start'}</button>
                      <button className="btn btn-ghost btn-xs" onClick={() => { setTimerRunning(false); setTimerSec(25 * 60); }}>↺</button>
                    </div>
                    <button className="btn btn-soft btn-sm" onClick={() => setModalType('addStep')}>+ Step</button>
                    <button
                      className="btn btn-ghost btn-sm"
                      onClick={() => updateState(prev => ({
                        ...prev,
                        examPrep: { ...prev.examPrep, dailyFlow: prev.examPrep.dailyFlow.map(s => ({ ...s, done: false })) }
                      }), 'Daily flowchart reset!')}
                    >Reset</button>
                  </div>
                </div>

                <div className="topic-row">
                  <span className="topic-label">Today's Topic:</span>
                  <input
                    type="text"
                    className="input topic-input"
                    placeholder="Type today's topic..."
                    value={state.examPrep.dailyTopic || ''}
                    onChange={e => updateState(prev => ({ ...prev, examPrep: { ...prev.examPrep, dailyTopic: e.target.value } }))}
                  />
                </div>

                <div className="flowchart-row">
                  {state.examPrep.dailyFlow.length ? state.examPrep.dailyFlow.map((step, i) => (
                    <div key={step.id} className="flow-unit">
                      <div
                        className={`flow-box ${step.done ? 'done' : (i === nextFlowIdx ? 'next' : '')}`}
                        onClick={() => updateState(prev => ({
                          ...prev,
                          examPrep: {
                            ...prev.examPrep,
                            dailyFlow: prev.examPrep.dailyFlow.map(f => f.id === step.id ? { ...f, done: !f.done } : f)
                          }
                        }), step.done ? `Unchecked: ${step.title}` : `Done: ${step.title}`)}
                      >
                        <div className="flow-step-num">
                          <span>STEP {i + 1}</span>
                          <span>{step.done ? '✓' : `${step.minutes}m`}</span>
                        </div>
                        <div className="flow-box-title">{step.icon} {step.title}</div>
                        <div className="flow-box-desc">{step.desc}</div>
                      </div>
                      {i < state.examPrep.dailyFlow.length - 1 && <div className={`flow-arrow ${step.done ? 'done' : ''}`}>→</div>}
                    </div>
                  )) : (
                    <div className="empty-box" style={{ width: '100%' }}>No flowchart steps yet. Click <strong>+ Step</strong> to add your own daily study steps (or select a template).</div>
                  )}
                </div>
              </div>

              <div className="card">
                <div className="card-head wrap">
                  <div>
                    <h2>2. 1-Week (7-Day) Revision Plan</h2>
                    <p className="sub">Check off tasks day by day — or add your own task to any day</p>
                  </div>
                  <span className="badge badge-primary">{weekDone}/{weekTasks.length} tasks ({weekPct}%)</span>
                </div>
                <div className="week-grid">
                  {state.examPrep.weekPlan.map(dayObj => {
                    const doneCount = dayObj.tasks.filter(t => t.done).length;
                    const allDone = dayObj.tasks.length > 0 && doneCount === dayObj.tasks.length;
                    return (
                      <div key={dayObj.day} className={`day-box ${allDone ? 'all-done' : ''}`}>
                        <div className="day-head">
                          <div>
                            <div className="day-label">{dayObj.label}</div>
                            <div className="day-title">{dayObj.theme}</div>
                          </div>
                          <span className={`badge ${allDone ? 'badge-success' : 'badge-neutral'}`}>{doneCount}/{dayObj.tasks.length}</span>
                        </div>
                        {dayObj.tasks.map(t => (
                          <label key={t.id} className={`day-task ${t.done ? 'done' : ''}`}>
                            <input
                              type="checkbox"
                              checked={t.done}
                              onChange={e => updateState(prev => ({
                                ...prev,
                                examPrep: {
                                  ...prev.examPrep,
                                  weekPlan: prev.examPrep.weekPlan.map(d => d.day === dayObj.day ? {
                                    ...d,
                                    tasks: d.tasks.map(x => x.id === t.id ? { ...x, done: e.target.checked } : x)
                                  } : d)
                                }
                              }))}
                            />
                            <span style={{ flex: 1 }}>{t.text}</span>
                          </label>
                        ))}
                        <form
                          className="day-add"
                          onSubmit={e => {
                            e.preventDefault();
                            const inp = e.target.elements.taskText;
                            const txt = inp.value.trim();
                            if (!txt) return;
                            inp.value = '';
                            updateState(prev => ({
                              ...prev,
                              examPrep: {
                                ...prev.examPrep,
                                weekPlan: prev.examPrep.weekPlan.map(d => d.day === dayObj.day ? {
                                  ...d,
                                  tasks: [...d.tasks, { id: uid('wt'), text: txt, done: false }]
                                } : d)
                              }
                            }), `Added to Day ${dayObj.day}!`);
                          }}
                        >
                          <input name="taskText" type="text" placeholder="+ Add task..." required />
                          <button type="submit" className="btn btn-soft btn-xs">Add</button>
                        </form>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          )}
        </main>
      </div>

      {/* Printable Formal Report */}
      <div id="printableReportArea" className="printable-report-area">{renderReportSheet()}</div>

      {/* Modals */}
      {modalType && (
        <div className="modal-overlay open" onClick={e => { if (e.target === e.currentTarget) setModalType(null); }}>
          <div className={`modal ${modalType === 'report' || modalType === 'studentSwitcher' ? 'wide' : ''}`} role="dialog" aria-modal="true">
            <div className="modal-head">
              <h3>
                {modalType === 'studentSwitcher' && '👤 Select Student — D Division (Roll 190–252)'}
                {modalType === 'report' && '🖨️ Principal Academic Report'}
                {modalType === 'settings' && '⚙ Student Profile & Settings'}
                {modalType === 'addExp' && 'Add Practical Experiment'}
                {modalType === 'addAsg' && 'Add Assignment'}
                {modalType === 'addSub' && 'Add Subject'}
                {modalType === 'addStep' && 'Add Daily Flowchart Step'}
              </h3>
              <button className="icon-btn" onClick={() => setModalType(null)}>✕</button>
            </div>

            <div className="modal-body">
              {modalType === 'studentSwitcher' && (
                <>
                  <input
                    type="text" className="input"
                    placeholder="Search by Roll No. (e.g., 250) or Student Name..."
                    value={studentSearch}
                    onChange={e => setStudentSearch(e.target.value)}
                    autoFocus
                  />
                  <div className="student-picker-list">
                    {DIV_D_STUDENTS.filter(s => {
                      const q = studentSearch.trim().toLowerCase();
                      return !q || s.rollNo.includes(q) || s.name.toLowerCase().includes(q) || s.usn.toLowerCase().includes(q);
                    }).map(s => {
                      const b = getBatchForRoll(s.rollNo);
                      const isCur = s.rollNo === String(p.rollNo);
                      return (
                        <button
                          key={s.rollNo}
                          type="button"
                          className={`student-pick-row ${isCur ? 'active' : ''}`}
                          onClick={() => {
                            updateState(prev => ({
                              ...prev,
                              batch: b,
                              studentProfile: { ...prev.studentProfile, rollNo: s.rollNo, name: s.name, usn: s.usn }
                            }), `Switched to Roll ${s.rollNo} — ${s.name} (Batch ${b})`);
                            setModalType(null);
                          }}
                        >
                          <div>
                            <strong>Roll {s.rollNo} — {s.name}</strong>
                            <div className="sub" style={{ fontSize: '0.74rem' }}>USN: {s.usn} • Batch {b}</div>
                          </div>
                          <span className={`badge ${isCur ? 'badge-primary' : 'badge-neutral'}`}>{isCur ? 'Active' : `Batch ${b}`}</span>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}

              {modalType === 'report' && (
                <>
                  {renderReportSheet()}
                  <div className="modal-footer">
                    <button type="button" className="btn btn-soft" onClick={() => setModalType('studentSwitcher')}>👤 Switch Student</button>
                    <button type="button" className="btn btn-primary" onClick={() => window.print()}>🖨️ Print / Save PDF</button>
                  </div>
                </>
              )}

              {modalType === 'settings' && (
                <form
                  className="stack-form"
                  onSubmit={e => {
                    e.preventDefault();
                    const fd = new FormData(e.target);
                    const newRoll = fd.get('rollNo').trim();
                    updateState(prev => ({
                      ...prev,
                      theme: fd.get('theme'),
                      batch: getBatchForRoll(newRoll),
                      studentProfile: {
                        ...prev.studentProfile,
                        name: fd.get('name').trim(),
                        rollNo: newRoll,
                        usn: fd.get('usn').trim().toUpperCase(),
                        semester: fd.get('semester').trim(),
                        department: fd.get('department').trim(),
                        collegeName: fd.get('collegeName').trim()
                      }
                    }), 'Settings saved!');
                    setModalType(null);
                  }}
                >
                  <div className="form-2">
                    <label className="field"><span>Student Name</span><input name="name" className="input" defaultValue={p.name || ''} required /></label>
                    <label className="field"><span>Roll Number</span><input name="rollNo" className="input" defaultValue={p.rollNo || ''} required /></label>
                  </div>
                  <div className="form-2">
                    <label className="field"><span>USN</span><input name="usn" className="input" defaultValue={p.usn || '2BL26CS'} required /></label>
                    <label className="field"><span>Semester</span><input name="semester" className="input" defaultValue={p.semester || ''} required /></label>
                  </div>
                  <label className="field"><span>Branch Name</span><input name="department" className="input" defaultValue={p.department || ''} required /></label>
                  <label className="field"><span>College Name</span><input name="collegeName" className="input" defaultValue={p.collegeName || ''} required /></label>
                  <label className="field">
                    <span>Appearance Theme</span>
                    <select name="theme" className="input" defaultValue={state.theme}>
                      <option value="light">🌿 Green &amp; White (Light)</option>
                      <option value="dark">🌙 Dark Green Mode</option>
                    </select>
                  </label>
                  <div className="modal-footer">
                    <button type="button" className="btn btn-danger-soft" style={{ marginRight: 'auto' }} onClick={() => { updateState(createDefaultState(), 'Default data restored!'); setModalType(null); }}>↺ Reset Data</button>
                    <button type="button" className="btn btn-soft" onClick={() => setModalType(null)}>Cancel</button>
                    <button type="submit" className="btn btn-primary">Save</button>
                  </div>
                </form>
              )}

              {modalType === 'addExp' && (
                <form
                  className="stack-form"
                  onSubmit={e => {
                    e.preventDefault();
                    const fd = new FormData(e.target);
                    updateState(prev => ({
                      ...prev,
                      experiments: [...prev.experiments, {
                        id: uid('exp'),
                        subjectId: fd.get('subjectId'),
                        number: parseInt(fd.get('number'), 10) || 1,
                        title: fd.get('title').trim(),
                        dueDate: fd.get('dueDate'),
                        submitted: false
                      }]
                    }), 'Experiment added!');
                    setModalType(null);
                  }}
                >
                  <label className="field">
                    <span>Subject</span>
                    <select name="subjectId" className="input">
                      {state.subjects.map(s => <option key={s.id} value={s.id}>{s.code} — {s.shortName || s.name}</option>)}
                    </select>
                  </label>
                  <div className="form-2">
                    <label className="field"><span>Exp. Number</span><input type="number" name="number" min="1" defaultValue="1" className="input" required /></label>
                    <label className="field"><span>Due Date</span><input type="date" name="dueDate" className="input" /></label>
                  </div>
                  <label className="field"><span>Experiment Title</span><input name="title" className="input" placeholder="Enter experiment title" required /></label>
                  <div className="modal-footer">
                    <button type="button" className="btn btn-soft" onClick={() => setModalType(null)}>Cancel</button>
                    <button type="submit" className="btn btn-primary">Add</button>
                  </div>
                </form>
              )}

              {modalType === 'addAsg' && (
                <form
                  className="stack-form"
                  onSubmit={e => {
                    e.preventDefault();
                    const fd = new FormData(e.target);
                    updateState(prev => ({
                      ...prev,
                      assignments: [...prev.assignments, {
                        id: uid('asg'),
                        subjectId: fd.get('subjectId'),
                        number: parseInt(fd.get('number'), 10) || 1,
                        title: fd.get('title').trim(),
                        dueDate: fd.get('dueDate'),
                        priority: 'Medium',
                        submitted: false
                      }]
                    }), 'Assignment added!');
                    setModalType(null);
                  }}
                >
                  <label className="field">
                    <span>Subject</span>
                    <select name="subjectId" className="input">
                      {state.subjects.map(s => <option key={s.id} value={s.id}>{s.code} — {s.shortName || s.name}</option>)}
                    </select>
                  </label>
                  <div className="form-2">
                    <label className="field"><span>Number</span><input type="number" name="number" min="1" defaultValue="1" className="input" required /></label>
                    <label className="field"><span>Due Date</span><input type="date" name="dueDate" className="input" /></label>
                  </div>
                  <label className="field"><span>Assignment Title</span><input name="title" className="input" placeholder="Enter assignment title" required /></label>
                  <div className="modal-footer">
                    <button type="button" className="btn btn-soft" onClick={() => setModalType(null)}>Cancel</button>
                    <button type="submit" className="btn btn-primary">Add</button>
                  </div>
                </form>
              )}

              {modalType === 'addSub' && (
                <form
                  className="stack-form"
                  onSubmit={e => {
                    e.preventDefault();
                    const fd = new FormData(e.target);
                    const att = Math.max(0, parseInt(fd.get('attended'), 10) || 0);
                    const tot = Math.max(att, parseInt(fd.get('totalClasses'), 10) || 0);
                    updateState(prev => ({
                      ...prev,
                      subjects: [...prev.subjects, {
                        id: uid('sub'),
                        name: fd.get('name').trim(),
                        code: fd.get('code').trim(),
                        faculty: fd.get('faculty').trim(),
                        shortName: fd.get('shortName').trim() || fd.get('name').trim(),
                        attended: att,
                        totalClasses: tot,
                        criteria: prev.globalCriteria,
                        hasLab: false
                      }]
                    }), 'Subject added!');
                    setModalType(null);
                  }}
                >
                  <div className="form-2">
                    <label className="field"><span>Subject Name</span><input name="name" className="input" required /></label>
                    <label className="field"><span>Subject Code</span><input name="code" className="input" required /></label>
                  </div>
                  <div className="form-2">
                    <label className="field"><span>Faculty Name</span><input name="faculty" className="input" required /></label>
                    <label className="field"><span>Short Name</span><input name="shortName" className="input" /></label>
                  </div>
                  <div className="form-2">
                    <label className="field"><span>Classes Present</span><input type="number" name="attended" min="0" defaultValue="0" className="input" required /></label>
                    <label className="field"><span>Total Classes</span><input type="number" name="totalClasses" min="0" defaultValue="0" className="input" required /></label>
                  </div>
                  <div className="modal-footer">
                    <button type="button" className="btn btn-soft" onClick={() => setModalType(null)}>Cancel</button>
                    <button type="submit" className="btn btn-primary">Add</button>
                  </div>
                </form>
              )}

              {modalType === 'addStep' && (
                <form
                  className="stack-form"
                  onSubmit={e => {
                    e.preventDefault();
                    const fd = new FormData(e.target);
                    updateState(prev => ({
                      ...prev,
                      examPrep: {
                        ...prev.examPrep,
                        dailyFlow: [...prev.examPrep.dailyFlow, {
                          id: uid('flw'),
                          icon: fd.get('icon').trim() || '📌',
                          title: fd.get('title').trim(),
                          desc: fd.get('desc').trim(),
                          minutes: parseInt(fd.get('minutes'), 10) || 15,
                          done: false
                        }]
                      }
                    }), 'Step added to flowchart!');
                    setModalType(null);
                  }}
                >
                  <div className="form-2">
                    <label className="field"><span>Icon</span><input name="icon" className="input" defaultValue="📌" maxLength="4" /></label>
                    <label className="field"><span>Minutes</span><input type="number" name="minutes" min="5" max="120" defaultValue="15" className="input" required /></label>
                  </div>
                  <label className="field"><span>Step Title</span><input name="title" className="input" placeholder="e.g., Revise Formulas" required /></label>
                  <label className="field"><span>Short Description</span><input name="desc" className="input" placeholder="e.g., Write key equations from memory" required /></label>
                  <div className="modal-footer">
                    <button type="button" className="btn btn-soft" onClick={() => setModalType(null)}>Cancel</button>
                    <button type="submit" className="btn btn-primary">Add Step</button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Toasts */}
      <div className="toast-container">
        {toasts.map(t => <div key={t.id} className="toast">{t.msg}</div>)}
      </div>
    </>
  );
}

ReactDOM.createRoot(document.getElementById('root')).render(<StudentApp />);
