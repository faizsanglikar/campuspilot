/* ==========================================================================
   CampusPilot — React 18 Admin / Faculty Control Portal
   Syncs live with StudentApp via shared localStorage (STORAGE_KEY)
   ========================================================================== */

const { useState, useEffect } = React;

function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function calcPreview(attended, total, criteriaPct) {
  const target = Math.min(99, Math.max(1, Number(criteriaPct) || 75));
  const c = target / 100;
  if (total <= 0) return { status: 'neutral', text: '0% (No classes yet)' };
  const pct = (attended / total) * 100;
  if (pct < target) {
    const needed = Math.max(1, Math.ceil(((c * total - attended) / (1 - c)) - 1e-9));
    return { status: 'danger', text: `${pct.toFixed(1)}% • Must attend next ${needed}` };
  }
  const canSkip = Math.max(0, Math.floor(((attended - c * total) / c) + 1e-9));
  if (canSkip === 0) return { status: 'warning', text: `${pct.toFixed(1)}% • 0 skips left` };
  return { status: 'success', text: `${pct.toFixed(1)}% • Safe (skip ${canSkip})` };
}

function AdminApp() {
  const [state, setState] = useState(() => loadState());
  const [activeTab, setActiveTab] = useState('student');
  const [studentQuery, setStudentQuery] = useState('');
  const [pracFilter, setPracFilter] = useState('all');
  const [asgFilter, setAsgFilter] = useState('all');
  const [toasts, setToasts] = useState([]);

  const pushToast = (msg) => {
    const id = uid('t');
    setToasts(prev => [...prev, { id, msg }]);
    setTimeout(() => setToasts(prev => prev.filter(x => x.id !== id)), 2400);
  };

  const commit = (updater, msg) => {
    setState(prev => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      saveState(next);
      return next;
    });
    if (msg) pushToast(msg);
  };

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === STORAGE_KEY) setState(loadState());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const p = state.studentProfile || {};
  const getSub = (id) => state.subjects.find(s => s.id === id) || { code: 'GEN', shortName: 'General', name: 'General', faculty: 'Faculty' };

  const filteredStudents = DIV_D_STUDENTS.filter(s => {
    const q = studentQuery.trim().toLowerCase();
    return !q || s.rollNo.includes(q) || s.name.toLowerCase().includes(q) || s.usn.toLowerCase().includes(q);
  });

  const filteredPracs = state.experiments.filter(e => pracFilter === 'all' || e.subjectId === pracFilter);
  const filteredAsgs = state.assignments.filter(a => asgFilter === 'all' || a.subjectId === asgFilter);

  const exportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `campuspilot-roll-${p.rollNo || '250'}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('Exported JSON backup!');
  };

  const importJson = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (!parsed || !Array.isArray(parsed.subjects)) throw new Error('Invalid');
        commit(parsed, 'Imported data into Student Interface!');
      } catch {
        pushToast('Invalid JSON backup file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <>
      <header className="admin-navbar">
        <div className="admin-navbar-inner">
          <div className="brand">
            <div className="brand-logo">🛡️</div>
            <div>
              <div className="brand-name">CampusPilot <span className="role-badge">ADMIN PORTAL</span></div>
              <div className="brand-sub">React 18 Admin Panel — Manages Student Interface Data</div>
            </div>
          </div>

          <nav className="admin-tabs">
            <button className={`tab-btn ${activeTab === 'student' ? 'active' : ''}`} onClick={() => setActiveTab('student')}>👤 Student &amp; Rules</button>
            <button className={`tab-btn ${activeTab === 'attendance' ? 'active' : ''}`} onClick={() => setActiveTab('attendance')}>📅 Attendance</button>
            <button className={`tab-btn ${activeTab === 'practicals' ? 'active' : ''}`} onClick={() => setActiveTab('practicals')}>
              🧪 Practicals <span className="pill">{state.experiments.length}</span>
            </button>
            <button className={`tab-btn ${activeTab === 'assignments' ? 'active' : ''}`} onClick={() => setActiveTab('assignments')}>
              📝 Assignments <span className="pill">{state.assignments.length}</span>
            </button>
            <button className={`tab-btn ${activeTab === 'examprep' ? 'active' : ''}`} onClick={() => setActiveTab('examprep')}>🎯 Exam Plan</button>
          </nav>

          <div className="nav-actions">
            <a href="index.html" target="_blank" rel="noopener" className="btn btn-primary btn-sm">👨‍🎓 Open Student Page ↗</a>
          </div>
        </div>
      </header>

      <main className="container">
        <div className="sync-banner">
          <div>
            <strong>⚡ Connected to Student Interface:</strong> Changes save live for <strong>Roll {p.rollNo || '250'} — {p.name || 'Student'} (Batch {state.batch || 'D2'})</strong>.
          </div>
          <div className="sync-actions">
            <button className="btn btn-soft btn-xs" onClick={exportJson}>⬇ Export Data</button>
            <label className="btn btn-soft btn-xs" style={{ cursor: 'pointer' }}>
              ⬆ Import Data
              <input type="file" accept=".json" hidden onChange={importJson} />
            </label>
            <button className="btn btn-danger-soft btn-xs" onClick={() => commit(createDefaultState(), 'Cleared all entered data.')}>↺ Clear All</button>
          </div>
        </div>

        {/* 1. STUDENT & RULES */}
        {activeTab === 'student' && (
          <section className="panel active">
            <div className="panel-head">
              <div>
                <h1>👤 Student Selection &amp; App Rules</h1>
                <p className="sub">Select any official D Division student and set minimum attendance criteria</p>
              </div>
            </div>

            <div className="grid-2">
              <div className="card">
                <h2>Select Student (Official D Division 190–252)</h2>
                <p className="sub" style={{ marginBottom: 12 }}>Click any row to switch student Name, Roll No., USN &amp; Batch</p>
                <input
                  type="text"
                  className="input full"
                  placeholder="Search roll number or student name..."
                  value={studentQuery}
                  onChange={e => setStudentQuery(e.target.value)}
                  style={{ marginBottom: 10 }}
                />
                <div className="student-scroll">
                  {filteredStudents.length ? filteredStudents.map(s => {
                    const b = getBatchForRoll(s.rollNo);
                    const isCur = s.rollNo === String(p.rollNo);
                    return (
                      <button
                        key={s.rollNo}
                        type="button"
                        className={`student-row-btn ${isCur ? 'active' : ''}`}
                        onClick={() => commit(prev => ({
                          ...prev,
                          batch: b,
                          studentProfile: { ...prev.studentProfile, rollNo: s.rollNo, name: s.name, usn: s.usn }
                        }), `Selected Roll ${s.rollNo} — ${s.name} (Batch ${b})`)}
                      >
                        <div>
                          <strong>Roll {s.rollNo} — {s.name}</strong>
                          <div className="sub" style={{ fontSize: '0.74rem' }}>USN: {s.usn} • Batch {b}</div>
                        </div>
                        <span className={`badge ${isCur ? 'badge-primary' : 'badge-neutral'}`}>{isCur ? 'Selected' : b}</span>
                      </button>
                    );
                  }) : <div className="empty-box">No matching students.</div>}
                </div>
              </div>

              <div className="card">
                <h2>Active Student &amp; Criteria Settings</h2>
                <p className="sub" style={{ marginBottom: 14 }}>Edit and save to update the Student Interface immediately</p>
                <form
                  key={`${p.rollNo}-${p.name}-${state.batch}-${state.globalCriteria}-${state.isLoggedIn}`}
                  className="stack-form"
                  onSubmit={e => {
                    e.preventDefault();
                    const fd = new FormData(e.target);
                    const crit = Math.min(99, Math.max(50, parseInt(fd.get('criteria'), 10) || 75));
                    commit(prev => ({
                      ...prev,
                      globalCriteria: crit,
                      batch: fd.get('batch'),
                      isLoggedIn: fd.get('isLoggedIn') === 'true',
                      subjects: prev.subjects.map(s => ({ ...s, criteria: crit })),
                      studentProfile: {
                        ...prev.studentProfile,
                        rollNo: fd.get('rollNo').trim(),
                        usn: fd.get('usn').trim().toUpperCase(),
                        name: fd.get('name').trim(),
                        semester: fd.get('semester'),
                        department: fd.get('department').trim(),
                        collegeName: fd.get('collegeName').trim()
                      }
                    }), 'Saved! Student Interface updated.');
                  }}
                >
                  <div className="form-2">
                    <label className="field"><span>Roll Number</span><input name="rollNo" className="input" defaultValue={p.rollNo || ''} required /></label>
                    <label className="field"><span>USN</span><input name="usn" className="input" defaultValue={p.usn || '2BL26CS'} required /></label>
                  </div>
                  <label className="field"><span>Student Name</span><input name="name" className="input" defaultValue={p.name || ''} required /></label>
                  <div className="form-2">
                    <label className="field">
                      <span>Batch</span>
                      <select name="batch" className="input" defaultValue={state.batch || 'D2'}>
                        <option value="D1">Batch D1 (190–221)</option>
                        <option value="D2">Batch D2 (222–252)</option>
                      </select>
                    </label>
                    <label className="field">
                      <span>Semester</span>
                      <select name="semester" className="input" defaultValue={p.semester || 'I Semester'}>
                        {['I Semester','II Semester','III Semester','IV Semester','V Semester','VI Semester','VII Semester','VIII Semester'].map(sem => (
                          <option key={sem} value={sem}>{sem}</option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <label className="field"><span>Branch Name</span><input name="department" className="input" defaultValue={p.department || ''} required /></label>
                  <label className="field"><span>College Name</span><input name="collegeName" className="input" defaultValue={p.collegeName || ''} required /></label>
                  <div className="form-2">
                    <label className="field"><span>Min. Attendance Criteria (%)</span><input type="number" name="criteria" min="50" max="99" className="input" defaultValue={state.globalCriteria || 75} required /></label>
                    <label className="field">
                      <span>Student Page View</span>
                      <select name="isLoggedIn" className="input" defaultValue={String(Boolean(state.isLoggedIn))}>
                        <option value="true">Open Directly on Dashboard</option>
                        <option value="false">Show Student Login Page First</option>
                      </select>
                    </label>
                  </div>
                  <button type="submit" className="btn btn-primary">💾 Save Student &amp; Criteria</button>
                </form>
              </div>
            </div>
          </section>
        )}

        {/* 2. ATTENDANCE */}
        {activeTab === 'attendance' && (
          <section className="panel active">
            <div className="panel-head">
              <div>
                <h1>📅 Enter Subject-Wise Attendance</h1>
                <p className="sub">Every change saves live to the Student Attendance view &amp; bar chart</p>
              </div>
            </div>

            <div className="card">
              <div className="table-scroll">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Code</th>
                      <th>Subject Name</th>
                      <th>Staff Name</th>
                      <th>Attended</th>
                      <th>Total Held</th>
                      <th>Quick Mark</th>
                      <th>Student Sees</th>
                    </tr>
                  </thead>
                  <tbody>
                    {state.subjects.map(sub => {
                      const prev = calcPreview(sub.attended, sub.totalClasses, sub.criteria);
                      return (
                        <tr key={sub.id}>
                          <td><strong>{sub.code}</strong></td>
                          <td>{sub.name}</td>
                          <td>
                            <input
                              type="text" className="input" style={{ width: 165, padding: '6px 8px', fontSize: '0.8rem' }}
                              value={sub.faculty}
                              onChange={e => commit(s => ({ ...s, subjects: s.subjects.map(x => x.id === sub.id ? { ...x, faculty: e.target.value } : x) }))}
                            />
                          </td>
                          <td>
                            <input
                              type="number" min="0" className="input num-sm"
                              value={sub.attended}
                              onChange={e => {
                                const val = Math.max(0, parseInt(e.target.value, 10) || 0);
                                commit(s => ({
                                  ...s,
                                  subjects: s.subjects.map(x => x.id === sub.id ? { ...x, attended: val, totalClasses: Math.max(val, x.totalClasses) } : x)
                                }));
                              }}
                            />
                          </td>
                          <td>
                            <input
                              type="number" min="0" className="input num-sm"
                              value={sub.totalClasses}
                              onChange={e => {
                                const val = Math.max(0, parseInt(e.target.value, 10) || 0);
                                commit(s => ({
                                  ...s,
                                  subjects: s.subjects.map(x => x.id === sub.id ? { ...x, totalClasses: Math.max(x.attended, val) } : x)
                                }));
                              }}
                            />
                          </td>
                          <td>
                            <div className="inline-actions">
                              <button className="btn btn-success btn-xs" onClick={() => commit(s => ({ ...s, subjects: s.subjects.map(x => x.id === sub.id ? { ...x, attended: x.attended + 1, totalClasses: x.totalClasses + 1 } : x) }), `+1 Present for ${sub.code}`)}>+1 P</button>
                              <button className="btn btn-danger-soft btn-xs" onClick={() => commit(s => ({ ...s, subjects: s.subjects.map(x => x.id === sub.id ? { ...x, totalClasses: x.totalClasses + 1 } : x) }), `+1 Absent for ${sub.code}`)}>+1 A</button>
                            </div>
                          </td>
                          <td><span className={`badge badge-${prev.status}`}>{prev.text}</span></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="card">
              <h2>+ Add Extra Subject (Optional)</h2>
              <form
                className="inline-form" style={{ marginTop: 10 }}
                onSubmit={e => {
                  e.preventDefault();
                  const fd = new FormData(e.target);
                  const code = fd.get('code').trim();
                  const name = fd.get('name').trim();
                  const faculty = fd.get('faculty').trim();
                  commit(prev => ({
                    ...prev,
                    subjects: [...prev.subjects, {
                      id: code.replace(/\s+/g, '') || uid('sub'),
                      code, name, shortName: name, faculty,
                      attended: 0, totalClasses: 0, criteria: prev.globalCriteria,
                      hasLab: Boolean(fd.get('hasLab'))
                    }]
                  }), `Added subject ${code}!`);
                  e.target.reset();
                }}
              >
                <input name="code" className="input" placeholder="Code" required />
                <input name="name" className="input" placeholder="Subject Full Name" required />
                <input name="faculty" className="input" placeholder="Faculty Name" required />
                <label className="check-inline"><input type="checkbox" name="hasLab" /> Has Lab</label>
                <button type="submit" className="btn btn-soft">+ Add Subject</button>
              </form>
            </div>
          </section>
        )}

        {/* 3. PRACTICALS */}
        {activeTab === 'practicals' && (
          <section className="panel active">
            <div className="panel-head">
              <div>
                <h1>🧪 Provide Practical Journal Experiments</h1>
                <p className="sub">Add experiments and set status (Pending / Submitted to Faculty)</p>
              </div>
            </div>

            <div className="card">
              <h2>Add New Experiment for Students</h2>
              <form
                className="grid-form"
                onSubmit={e => {
                  e.preventDefault();
                  const fd = new FormData(e.target);
                  commit(prev => ({
                    ...prev,
                    experiments: [...prev.experiments, {
                      id: uid('exp'),
                      subjectId: fd.get('subjectId'),
                      number: parseInt(fd.get('number'), 10) || 1,
                      title: fd.get('title').trim(),
                      dueDate: fd.get('dueDate'),
                      submitted: fd.get('submitted') === 'true'
                    }]
                  }), 'Experiment added to Student Journal!');
                  e.target.elements.title.value = '';
                  e.target.elements.number.value = (parseInt(fd.get('number'), 10) || 1) + 1;
                }}
              >
                <label className="field">
                  <span>Subject</span>
                  <select name="subjectId" className="input" required>
                    {state.subjects.map(s => <option key={s.id} value={s.id}>{s.code} — {s.shortName || s.name}</option>)}
                  </select>
                </label>
                <label className="field"><span>Exp. No.</span><input type="number" name="number" min="1" defaultValue="1" className="input" required /></label>
                <label className="field span-2"><span>Experiment Title</span><input type="text" name="title" className="input" placeholder="Enter experiment title..." required /></label>
                <label className="field"><span>Due Date</span><input type="date" name="dueDate" className="input" /></label>
                <label className="field">
                  <span>Status</span>
                  <select name="submitted" className="input">
                    <option value="false">Pending (Remaining Task)</option>
                    <option value="true">Submitted to Faculty</option>
                  </select>
                </label>
                <div className="field" style={{ justifyContent: 'flex-end' }}>
                  <button type="submit" className="btn btn-primary">+ Add to Student Journal</button>
                </div>
              </form>
            </div>

            <div className="card">
              <div className="card-head">
                <div>
                  <h2>All Practical Experiments Shown to Student</h2>
                  <p className="sub">{state.experiments.length} total • {state.experiments.filter(e => e.submitted).length} submitted • {state.experiments.filter(e => !e.submitted).length} pending</p>
                </div>
                <select className="input" value={pracFilter} onChange={e => setPracFilter(e.target.value)}>
                  <option value="all">All Subjects</option>
                  {state.subjects.map(s => <option key={s.id} value={s.id}>{s.code} — {s.shortName || s.name}</option>)}
                </select>
              </div>
              <div className="list-stack">
                {filteredPracs.length ? filteredPracs.map(exp => {
                  const s = getSub(exp.subjectId);
                  return (
                    <div key={exp.id} className="list-item">
                      <div>
                        <strong>Exp #{exp.number}: {exp.title}</strong>
                        <div className="sub">{s.code} ({s.shortName || s.name}) • {s.faculty} • Due: {exp.dueDate || 'Not set'}</div>
                      </div>
                      <div className="inline-actions">
                        <span className={`badge ${exp.submitted ? 'badge-success' : 'badge-warning'}`}>{exp.submitted ? '✓ Submitted' : 'Pending'}</span>
                        <button className="btn btn-soft btn-xs" onClick={() => commit(prev => ({ ...prev, experiments: prev.experiments.map(x => x.id === exp.id ? { ...x, submitted: !x.submitted } : x) }), 'Updated status!')}>
                          {exp.submitted ? 'Set Pending' : 'Mark Submitted'}
                        </button>
                        <button className="btn btn-danger-soft btn-xs" onClick={() => commit(prev => ({ ...prev, experiments: prev.experiments.filter(x => x.id !== exp.id) }), 'Removed.')}>Delete</button>
                      </div>
                    </div>
                  );
                }) : <div className="empty-box">No practical experiments added yet.</div>}
              </div>
            </div>
          </section>
        )}

        {/* 4. ASSIGNMENTS */}
        {activeTab === 'assignments' && (
          <section className="panel active">
            <div className="panel-head">
              <div>
                <h1>📝 Provide Subject Assignments</h1>
                <p className="sub">Add assignments and toggle Submitted / Pending status</p>
              </div>
            </div>

            <div className="card">
              <h2>Add New Assignment for Students</h2>
              <form
                className="grid-form"
                onSubmit={e => {
                  e.preventDefault();
                  const fd = new FormData(e.target);
                  commit(prev => ({
                    ...prev,
                    assignments: [...prev.assignments, {
                      id: uid('asg'),
                      subjectId: fd.get('subjectId'),
                      number: parseInt(fd.get('number'), 10) || 1,
                      title: fd.get('title').trim(),
                      dueDate: fd.get('dueDate'),
                      priority: 'Medium',
                      submitted: fd.get('submitted') === 'true'
                    }]
                  }), 'Assignment added to Student Interface!');
                  e.target.elements.title.value = '';
                  e.target.elements.number.value = (parseInt(fd.get('number'), 10) || 1) + 1;
                }}
              >
                <label className="field">
                  <span>Subject</span>
                  <select name="subjectId" className="input" required>
                    {state.subjects.map(s => <option key={s.id} value={s.id}>{s.code} — {s.shortName || s.name}</option>)}
                  </select>
                </label>
                <label className="field"><span>Asg. No.</span><input type="number" name="number" min="1" defaultValue="1" className="input" required /></label>
                <label className="field span-2"><span>Assignment Title</span><input type="text" name="title" className="input" placeholder="Enter assignment title..." required /></label>
                <label className="field"><span>Due Date</span><input type="date" name="dueDate" className="input" /></label>
                <label className="field">
                  <span>Status</span>
                  <select name="submitted" className="input">
                    <option value="false">Pending (Remaining Task)</option>
                    <option value="true">Submitted to Faculty</option>
                  </select>
                </label>
                <div className="field" style={{ justifyContent: 'flex-end' }}>
                  <button type="submit" className="btn btn-primary">+ Add Assignment</button>
                </div>
              </form>
            </div>

            <div className="card">
              <div className="card-head">
                <div>
                  <h2>All Assignments Shown to Student</h2>
                  <p className="sub">{state.assignments.length} total • {state.assignments.filter(a => a.submitted).length} submitted • {state.assignments.filter(a => !a.submitted).length} pending</p>
                </div>
                <select className="input" value={asgFilter} onChange={e => setAsgFilter(e.target.value)}>
                  <option value="all">All Subjects</option>
                  {state.subjects.map(s => <option key={s.id} value={s.id}>{s.code} — {s.shortName || s.name}</option>)}
                </select>
              </div>
              <div className="list-stack">
                {filteredAsgs.length ? filteredAsgs.map(asg => {
                  const s = getSub(asg.subjectId);
                  return (
                    <div key={asg.id} className="list-item">
                      <div>
                        <strong>Assignment #{asg.number}: {asg.title}</strong>
                        <div className="sub">{s.code} ({s.shortName || s.name}) • {s.faculty} • Due: {asg.dueDate || 'Not set'}</div>
                      </div>
                      <div className="inline-actions">
                        <span className={`badge ${asg.submitted ? 'badge-success' : 'badge-warning'}`}>{asg.submitted ? '✓ Submitted' : 'Pending'}</span>
                        <button className="btn btn-soft btn-xs" onClick={() => commit(prev => ({ ...prev, assignments: prev.assignments.map(x => x.id === asg.id ? { ...x, submitted: !x.submitted } : x) }), 'Updated status!')}>
                          {asg.submitted ? 'Set Pending' : 'Mark Submitted'}
                        </button>
                        <button className="btn btn-danger-soft btn-xs" onClick={() => commit(prev => ({ ...prev, assignments: prev.assignments.filter(x => x.id !== asg.id) }), 'Removed.')}>Delete</button>
                      </div>
                    </div>
                  );
                }) : <div className="empty-box">No assignments added yet.</div>}
              </div>
            </div>
          </section>
        )}

        {/* 5. EXAM PLAN */}
        {activeTab === 'examprep' && (
          <section className="panel active">
            <div className="panel-head">
              <div>
                <h1>🎯 Configure Exam Flowchart &amp; 1-Week Revision</h1>
                <p className="sub">Set exam date, daily study flowchart steps, and Day 1–Day 7 revision plan</p>
              </div>
            </div>

            <div className="card">
              <h2>Exam Date &amp; Today's Study Topic</h2>
              <div className="inline-form" style={{ marginTop: 12 }}>
                <label className="field">
                  <span>Next Exam Date</span>
                  <input
                    type="date" className="input" value={state.examPrep.examDate || ''}
                    onChange={e => commit(prev => ({ ...prev, examPrep: { ...prev.examPrep, examDate: e.target.value } }), 'Exam date saved!')}
                  />
                </label>
                <label className="field" style={{ flex: 1, minWidth: 240 }}>
                  <span>Today's Flowchart Topic</span>
                  <input
                    type="text" className="input" value={state.examPrep.dailyTopic || ''}
                    placeholder="e.g., 1BMATS101 — Partial Differentiation"
                    onChange={e => commit(prev => ({ ...prev, examPrep: { ...prev.examPrep, dailyTopic: e.target.value } }))}
                  />
                </label>
              </div>
            </div>

            <div className="card">
              <div className="card-head wrap">
                <div>
                  <h2>1. Daily Small Flowchart Steps</h2>
                  <p className="sub">Add steps or pick a preset for students</p>
                </div>
                <div className="inline-actions">
                  <select
                    className="input"
                    defaultValue=""
                    onChange={e => {
                      const key = e.target.value;
                      if (!key || !FLOWCHART_TEMPLATES[key]) return;
                      commit(prev => ({
                        ...prev,
                        examPrep: { ...prev.examPrep, template: key, dailyFlow: JSON.parse(JSON.stringify(FLOWCHART_TEMPLATES[key])) }
                      }), 'Loaded flowchart preset!');
                      e.target.value = '';
                    }}
                  >
                    <option value="">Load Preset...</option>
                    <option value="concept">Theory Flow (5 steps)</option>
                    <option value="numerical">Problem-Solving Flow (4 steps)</option>
                    <option value="viva">Lab Viva Flow (3 steps)</option>
                  </select>
                  <button className="btn btn-danger-soft btn-sm" onClick={() => commit(prev => ({ ...prev, examPrep: { ...prev.examPrep, dailyFlow: [] } }), 'Flowchart cleared.')}>Clear Flow</button>
                </div>
              </div>

              <form
                className="inline-form" style={{ marginBottom: 14 }}
                onSubmit={e => {
                  e.preventDefault();
                  const fd = new FormData(e.target);
                  commit(prev => ({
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
                  }), 'Added flowchart step!');
                  e.target.elements.title.value = '';
                  e.target.elements.desc.value = '';
                }}
              >
                <input name="icon" className="input" defaultValue="📌" style={{ width: 62, textAlign: 'center' }} maxLength="4" />
                <input name="title" className="input" placeholder="Step Title" required />
                <input name="desc" className="input" placeholder="Short instruction" style={{ flex: 1, minWidth: 180 }} required />
                <input type="number" name="minutes" min="5" max="120" defaultValue="15" className="input" style={{ width: 88 }} required />
                <button type="submit" className="btn btn-primary">+ Add Step</button>
              </form>

              <div className="list-stack">
                {state.examPrep.dailyFlow.length ? state.examPrep.dailyFlow.map((st, idx) => (
                  <div key={st.id} className="list-item">
                    <div>
                      <strong>Step {idx + 1}: {st.icon} {st.title}</strong>
                      <div className="sub">{st.desc} • {st.minutes} mins</div>
                    </div>
                    <div className="inline-actions">
                      <button className="btn btn-soft btn-xs" onClick={() => commit(prev => ({ ...prev, examPrep: { ...prev.examPrep, dailyFlow: prev.examPrep.dailyFlow.map(x => x.id === st.id ? { ...x, done: !x.done } : x) } }))}>
                        {st.done ? '✓ Done' : 'Pending'}
                      </button>
                      <button className="btn btn-danger-soft btn-xs" onClick={() => commit(prev => ({ ...prev, examPrep: { ...prev.examPrep, dailyFlow: prev.examPrep.dailyFlow.filter(x => x.id !== st.id) } }), 'Step removed.')}>Remove</button>
                    </div>
                  </div>
                )) : <div className="empty-box">No daily flowchart steps yet.</div>}
              </div>
            </div>

            <div className="card">
              <div className="card-head">
                <div>
                  <h2>2. 1-Week (Day 1 – Day 7) Revision Plan</h2>
                  <p className="sub">Edit each day's title and add tasks</p>
                </div>
              </div>
              <div className="week-admin-grid">
                {state.examPrep.weekPlan.map(dayObj => (
                  <div key={dayObj.day} className="day-admin-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span className="badge badge-primary">{dayObj.label}</span>
                      <span className="sub">{dayObj.tasks.length} task{dayObj.tasks.length === 1 ? '' : 's'}</span>
                    </div>
                    <input
                      type="text" className="day-theme-input" value={dayObj.theme}
                      onChange={e => commit(prev => ({
                        ...prev,
                        examPrep: {
                          ...prev.examPrep,
                          weekPlan: prev.examPrep.weekPlan.map(d => d.day === dayObj.day ? { ...d, theme: e.target.value } : d)
                        }
                      }))}
                    />
                    <div className="list-stack" style={{ gap: 6 }}>
                      {dayObj.tasks.length ? dayObj.tasks.map(t => (
                        <div key={t.id} className="day-task-row">
                          <span>{t.done ? '✅ ' : ''}{t.text}</span>
                          <button className="btn btn-danger-soft btn-xs" onClick={() => commit(prev => ({
                            ...prev,
                            examPrep: {
                              ...prev.examPrep,
                              weekPlan: prev.examPrep.weekPlan.map(d => d.day === dayObj.day ? { ...d, tasks: d.tasks.filter(x => x.id !== t.id) } : d)
                            }
                          }))}>✕</button>
                        </div>
                      )) : <div className="sub" style={{ fontSize: '0.78rem', padding: '4px 0' }}>No tasks yet.</div>}
                    </div>
                    <form
                      className="day-add-form"
                      onSubmit={e => {
                        e.preventDefault();
                        const inp = e.target.elements.wtask;
                        const txt = inp.value.trim();
                        if (!txt) return;
                        inp.value = '';
                        commit(prev => ({
                          ...prev,
                          examPrep: {
                            ...prev.examPrep,
                            weekPlan: prev.examPrep.weekPlan.map(d => d.day === dayObj.day ? { ...d, tasks: [...d.tasks, { id: uid('wt'), text: txt, done: false }] } : d)
                          }
                        }), `Added task to Day ${dayObj.day}!`);
                      }}
                    >
                      <input name="wtask" type="text" className="input" placeholder="Add revision task..." required />
                      <button type="submit" className="btn btn-primary btn-xs">Add</button>
                    </form>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>

      <div className="toast-container">
        {toasts.map(t => <div key={t.id} className="toast">{t.msg}</div>)}
      </div>
    </>
  );
}

ReactDOM.createRoot(document.getElementById('admin-root')).render(<AdminApp />);
