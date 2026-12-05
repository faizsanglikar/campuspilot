/* ==========================================================================
   CampusPilot — BLDEA's V.P. Dr. P.G. Halakatti CET, Vijayapur
   Official Data Provided by User Only (Timetable + 9 Subjects + Roll 190–252)
   All Student Progress Fields Start Clean for User Input
   ========================================================================== */

const STORAGE_KEY = 'campuspilot_bldea_v8';

// Official Updated Roll No. List for Academic Year 2026-27 — Branch: B.E CSE, Sem I, D Division
const DIV_D_STUDENTS = [
  { rollNo: '190', usn: '2BL26CS', name: 'ABDUL HADI MOMIN' },
  { rollNo: '191', usn: '2BL26CS', name: 'ABDULKAYUM MOULALI MULLA' },
  { rollNo: '192', usn: '2BL26CS', name: 'ABHISHEK PIRAPPA SANJEEVAPPAGOL' },
  { rollNo: '193', usn: '2BL26CS', name: 'ABUBAKAR AKBAR MULLA' },
  { rollNo: '194', usn: '2BL26CS', name: 'ADARSH UDAY KAMBLE' },
  { rollNo: '195', usn: '2BL26CS', name: 'ADITYA KOLURGI' },
  { rollNo: '196', usn: '2BL26CS', name: 'AFIFA BAGALI' },
  { rollNo: '197', usn: '2BL26CS', name: 'AISHAWARYA PATTANAD' },
  { rollNo: '198', usn: '2BL26CS', name: 'AISHWARYA ANGADI' },
  { rollNo: '199', usn: '2BL26CS', name: 'AISHWARYA CHINCHOLI' },
  { rollNo: '200', usn: '2BL26CS', name: 'AISHWARYA SHANKAR VANAKUDARI' },
  { rollNo: '201', usn: '2BL26CS', name: 'AMAN SHAIKH' },
  { rollNo: '202', usn: '2BL26CS', name: 'AMOGHASIDD SHRISHAIL DALAWAYI' },
  { rollNo: '203', usn: '2BL26CS', name: 'AMRUTA R RATHOD' },
  { rollNo: '204', usn: '2BL26CS', name: 'ANANYA JAHAGIRDAR' },
  { rollNo: '205', usn: '2BL26CS', name: 'ANIL REVAPPA NIMBAL' },
  { rollNo: '206', usn: '2BL26CS', name: 'ANITA PARASAPPA SAGAR' },
  { rollNo: '207', usn: '2BL26CS', name: 'ANJALI NAMADEV RATHOD' },
  { rollNo: '208', usn: '2BL26CS', name: 'ANUSHA A BAKATE' },
  { rollNo: '209', usn: '2BL26CS', name: 'ANUSHA MAMMADAKOTI' },
  { rollNo: '210', usn: '2BL26CS', name: 'ANVESHA PAWAR' },
  { rollNo: '211', usn: '2BL26CS', name: 'AQIFA SHAHJI' },
  { rollNo: '212', usn: '2BL26CS', name: 'ARFANOOR KARAJAGI' },
  { rollNo: '213', usn: '2BL26CS', name: 'ARHAM MAGI' },
  { rollNo: '214', usn: '2BL26CS', name: 'ARPITA ASHOK NAIK' },
  { rollNo: '215', usn: '2BL26CS', name: 'ARPITA CHANDRASHEKHAR SIDARADDI' },
  { rollNo: '216', usn: '2BL26CS', name: 'ASHWINI LAKSHMAN NAIK' },
  { rollNo: '217', usn: '2BL26CS', name: 'BANDENAWAZ SHAIKH' },
  { rollNo: '218', usn: '2BL26CS', name: 'BASAVARAJ GHANTEPPAGOL' },
  { rollNo: '219', usn: '2BL26CS', name: 'BHAGYASHREE GOLAPPA KOTYAL' },
  { rollNo: '220', usn: '2BL26CS', name: 'BHAVANI MARUTI NARASALE' },
  { rollNo: '221', usn: '2BL26CS', name: 'BHEEMANAGOUD RAJUGOUD PATIL' },
  { rollNo: '222', usn: '2BL26CS', name: 'CHAITANYA S MUNDAS' },
  { rollNo: '223', usn: '2BL26CS', name: 'CHINMAYI BURANPUR' },
  { rollNo: '224', usn: '2BL26CS', name: 'DANESH SANGAPPA TADDEWADI' },
  { rollNo: '225', usn: '2BL26CS', name: 'DANESHWARI ASHOK RATNAKAR' },
  { rollNo: '226', usn: '2BL26CS', name: 'DANESHWARI SAVALAGI' },
  { rollNo: '227', usn: '2BL26CS', name: 'DANESHWARI TUPPAD' },
  { rollNo: '228', usn: '2BL26CS', name: 'DHRITI D SHETTY' },
  { rollNo: '229', usn: '2BL26CS', name: 'DURGA J RAJPUT' },
  { rollNo: '230', usn: '2BL26CS', name: 'FAROOQ M PATEL' },
  { rollNo: '231', usn: '2BL26CS', name: 'FURQAN JAINAPUR' },
  { rollNo: '232', usn: '2BL26CS', name: 'HAJRA AYYUB DRAXI' },
  { rollNo: '233', usn: '2BL26CS', name: 'HANIYA BILAGI' },
  { rollNo: '234', usn: '2BL26CS', name: 'HARSHITA AMBRESI VANAKIHALAMATH' },
  { rollNo: '235', usn: '2BL26CS', name: 'HARSHKUMAR SHIVAKUMAR HIREMATH' },
  { rollNo: '236', usn: '2BL26CS', name: 'JAYANTH BIJJARAGI' },
  { rollNo: '237', usn: '2BL26CS', name: 'JINAMATI CHOODAPPA MUTTIN' },
  { rollNo: '238', usn: '2BL26CS', name: 'KEERTI RAJU CHAVAN' },
  { rollNo: '239', usn: '2BL26CS', name: 'KHUSHI NAGATHAN' },
  { rollNo: '240', usn: '2BL26CS', name: 'KISANSING HAJERI' },
  { rollNo: '241', usn: '2BL26CS', name: 'KRISH SINGH' },
  { rollNo: '242', usn: '2BL26CS', name: 'LAXMI L GORAD' },
  { rollNo: '243', usn: '2BL26CS', name: 'LAXMI MALLIKARJUN BIRADAR' },
  { rollNo: '244', usn: '2BL26CS', name: 'MADHU' },
  { rollNo: '245', usn: '2BL26CS', name: 'MAHASIDDA SIDARAYA PATIL' },
  { rollNo: '246', usn: '2BL26CS', name: 'MARIYABI ABDULRAZAK ATTAR' },
  { rollNo: '247', usn: '2BL26CS', name: 'MD ZAID BAGWAN' },
  { rollNo: '248', usn: '2BL26CS', name: 'MEGHA V MADIVAL' },
  { rollNo: '249', usn: '2BL26CS', name: 'MOHAMMAD ARSHAN WALIMOHAMMED' },
  { rollNo: '250', usn: '2BL26CS', name: 'MOHAMMAD FAIZ SANGLIKAR' },
  { rollNo: '251', usn: '2BL26CS', name: 'MOHAMMAD ILIYAS NAGATHAN' },
  { rollNo: '252', usn: '2BL26CS', name: 'MOHAMMAD JUNED MULLAL' }
];

function getBatchForRoll(rollNo) {
  const n = parseInt(rollNo, 10);
  if (!isNaN(n) && n >= 222) return 'D2';
  return 'D1';
}

const TIME_SLOTS = [
  { id: 's1', label: '9:00 am to 9:55 am' },
  { id: 's2', label: '9:55 am to 10:50 am' },
  { id: 'brk', label: '10:50 am to 11:20 am', isBreak: true, breakName: 'BREAK' },
  { id: 's3', label: '11:20 am to 12:15 pm' },
  { id: 's4', label: '12:15 pm to 1:10 pm' },
  { id: 'lunch', label: '01:15 pm to 2:15 pm', isBreak: true, breakName: 'Lunch Break' },
  { id: 's5', label: '2:15 pm to 3:10 pm' },
  { id: 's6', label: '3:10 pm to 4:05 pm' },
  { id: 's7', label: '4:05 pm to 5:00 pm' }
];

const WEEKLY_TIMETABLE = {
  Monday: [
    { slot: 's3', span: 2, subjectId: '1BIDTL158', label: '1BIDTL158 LAB D1', batch: 'D1', isLab: true },
    { slot: 's3', span: 2, subjectId: '1BIDTL158', label: '1BIDTL158 LAB D2', batch: 'D2', isLab: true },
    { slot: 's5', subjectId: '1BPHYS102', label: '1BPHYS102', batch: 'ALL' },
    { slot: 's6', subjectId: '1BMATS101', label: '1BMATS101', batch: 'ALL' },
    { slot: 's7', subjectId: '1BCEDS103', label: '1BCEDS103', batch: 'ALL' }
  ],
  Tuesday: [
    { slot: 's1', subjectId: '1BMATS101', label: '1BMATS101', batch: 'ALL' },
    { slot: 's2', subjectId: '1BEIT105', label: '1BEIT105', batch: 'ALL' },
    { slot: 's3', subjectId: '1BESC104D', label: '1BESC104D', batch: 'ALL' },
    { slot: 's4', subjectId: '1BCEDS103', label: '1BCEDS103', batch: 'ALL' },
    { slot: 's5', span: 2, subjectId: '1BPOPL107', label: '1BPOPL107 Lab D2', batch: 'D2', isLab: true }
  ],
  Wednesday: [
    { slot: 's1', subjectId: '1BESC104D', label: '1BESC104D', batch: 'ALL' },
    { slot: 's2', subjectId: '1BMATS101', label: '1BMATS101', batch: 'ALL' },
    { slot: 's3', subjectId: '1BPHYS102', label: '1BPHYS102', batch: 'ALL' },
    { slot: 's4', subjectId: '1BSKS106', label: '1BSKS106', batch: 'ALL' },
    { slot: 's5', span: 2, subjectId: '1BPHYS102', label: '1BPHYS102 Lab D1', batch: 'D1', isLab: true },
    { slot: 's5', span: 2, subjectId: '1BCEDS103', label: '1BCEDS103 D2', batch: 'D2', isLab: true }
  ],
  Thursday: [
    { slot: 's1', subjectId: '1BMATS101', label: '1BMATS101', batch: 'ALL' },
    { slot: 's2', subjectId: '1BESC104D', label: '1BESC104D', batch: 'ALL' },
    { slot: 's3', subjectId: '1BEIT105', label: '1BEIT105', batch: 'ALL' },
    { slot: 's4', subjectId: '1BKSK109', label: '1BKSK109', batch: 'ALL' },
    { slot: 's5', span: 2, subjectId: '1BPHYS102', label: '1BPHYS102 Lab D2', batch: 'D2', isLab: true },
    { slot: 's5', span: 2, subjectId: '1BCEDS103', label: '1BCEDS103 D1', batch: 'D1', isLab: true }
  ],
  Friday: [
    { slot: 's1', subjectId: '1BPHYS102', label: '1BPHYS102', batch: 'ALL' },
    { slot: 's2', subjectId: '1BEIT105', label: '1BEIT105', batch: 'ALL' },
    { slot: 's3', subjectId: '1BMATS101', label: '1BMATS101', batch: 'ALL' },
    { slot: 's4', subjectId: '1BCEDS103', label: '1BCEDS103', batch: 'ALL' },
    { slot: 's5', span: 2, subjectId: '1BPOPL107', label: '1BPOPL107 Lab D1', batch: 'D1', isLab: true }
  ],
  Saturday: [
    { slot: 's1', subjectId: '1BSKS106', label: '1BSKS106 LAB D1 (CS Lab)', batch: 'D1', isLab: true },
    { slot: 's2', subjectId: '1BSKS106', label: '1BSKS106 LAB D2 (CS Lab)', batch: 'D2', isLab: true }
  ]
};

const FLOWCHART_TEMPLATES = {
  custom: [],
  concept: [
    { id: 'f1', icon: '🎯', title: 'Select Topic', desc: 'Pick 1 chapter/topic', minutes: 5, done: false },
    { id: 'f2', icon: '📖', title: 'Read Notes', desc: 'Study core concepts', minutes: 20, done: false },
    { id: 'f3', icon: '📐', title: 'Formulas / Diagrams', desc: 'Write key points on 1 page', minutes: 15, done: false },
    { id: 'f4', icon: '✍️', title: 'Practice Questions', desc: 'Solve exam questions', minutes: 20, done: false },
    { id: 'f5', icon: '✅', title: 'Self Recall', desc: 'Test yourself from memory', minutes: 10, done: false }
  ],
  numerical: [
    { id: 'n1', icon: '📋', title: 'Formulas', desc: 'Review key formulas', minutes: 10, done: false },
    { id: 'n2', icon: '👀', title: 'Solved Examples', desc: 'Trace 2 examples', minutes: 15, done: false },
    { id: 'n3', icon: '⚙️', title: 'Solve Problems', desc: 'Practice unseen problems', minutes: 30, done: false },
    { id: 'n4', icon: '🔍', title: 'Check Mistakes', desc: 'Fix errors cleanly', minutes: 15, done: false }
  ],
  viva: [
    { id: 'v1', icon: '🧪', title: 'Journal Review', desc: 'Check aims & outputs', minutes: 10, done: false },
    { id: 'v2', icon: '💻', title: 'Code / Procedure', desc: 'Review logic & steps', minutes: 15, done: false },
    { id: 'v3', icon: '💬', title: 'Viva Questions', desc: 'Practice short answers', minutes: 20, done: false }
  ]
};

function createDefaultState() {
  return {
    isLoggedIn: false,
    theme: 'light',
    globalCriteria: 75,
    batch: 'D2', // Roll No. 250 belongs to Batch D2 (222-252)
    studentProfile: {
      name: 'MOHAMMAD FAIZ SANGLIKAR',
      rollNo: '250',
      usn: '2BL26CS',
      department: 'B.E. Computer Science and Engineering (CSE)',
      semester: 'I Semester',
      collegeName: "BLDEA's V. P. Dr. P. G. Halakatti College of Engineering and Technology, Vijayapur – 586103"
    },
    subjects: [
      { id: '1BMATS101', code: '1BMATS101', name: 'Calculus and Linear Algebra: CSE Stream', shortName: 'Calculus & Linear Algebra', faculty: 'Dr. M. Y. Dhange', attended: 0, totalClasses: 0, criteria: 75, hasLab: false },
      { id: '1BPHYS102', code: '1BPHYS102', name: 'Quantum Physics and Applications (CSE Stream)', shortName: 'Quantum Physics', faculty: 'Prof. K. A. Kalagond', attended: 0, totalClasses: 0, criteria: 75, hasLab: true },
      { id: '1BCEDS103', code: '1BCEDS103', name: 'Computer-Aided Engineering Drawing for CSE Stream', shortName: 'CAED', faculty: 'Prof. S. K. Sajjan', attended: 0, totalClasses: 0, criteria: 75, hasLab: true },
      { id: '1BESC104D', code: '1BESC104D', name: 'Introduction to Mechanical Engineering', shortName: 'Intro to Mechanical', faculty: 'Dr. S. S. Kulkarni', attended: 0, totalClasses: 0, criteria: 75, hasLab: false },
      { id: '1BEIT105', code: '1BEIT105', name: 'Programming in C', shortName: 'Programming in C', faculty: 'Prof. S. R. Patil', attended: 0, totalClasses: 0, criteria: 75, hasLab: false },
      { id: '1BSKS106', code: '1BSKS106', name: 'Soft Skills', shortName: 'Soft Skills', faculty: 'Prof. Satyajit Nimbargi', attended: 0, totalClasses: 0, criteria: 75, hasLab: true },
      { id: '1BPOPL107', code: '1BPOPL107', name: 'C Programming Lab', shortName: 'C Programming Lab', faculty: 'Prof. S. R. Patil', attended: 0, totalClasses: 0, criteria: 75, hasLab: true },
      { id: '1BIDTL158', code: '1BIDTL158', name: 'Innovation and Design Thinking Lab (Project-based learning)', shortName: 'IDT Lab', faculty: 'IDT Team', attended: 0, totalClasses: 0, criteria: 75, hasLab: true },
      { id: '1BKSK109', code: '1BKSK109/1BKBK109', name: 'Samskrutika Kannada/Balake Kannada', shortName: 'Kannada', faculty: 'Prof. Kaveri Awaradi', attended: 0, totalClasses: 0, criteria: 75, hasLab: false }
    ],
    experiments: [],
    assignments: [],
    examPrep: {
      examDate: '',
      template: 'custom',
      dailyTopic: '',
      dailyFlow: [],
      weekPlan: [
        { day: 1, label: 'Day 1', theme: 'Revision Day 1', tasks: [] },
        { day: 2, label: 'Day 2', theme: 'Revision Day 2', tasks: [] },
        { day: 3, label: 'Day 3', theme: 'Revision Day 3', tasks: [] },
        { day: 4, label: 'Day 4', theme: 'Revision Day 4', tasks: [] },
        { day: 5, label: 'Day 5', theme: 'Revision Day 5', tasks: [] },
        { day: 6, label: 'Day 6', theme: 'Revision Day 6', tasks: [] },
        { day: 7, label: 'Day 7', theme: 'Revision Day 7', tasks: [] }
      ]
    }
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.subjects)) return createDefaultState();
    const defaults = createDefaultState();
    return {
      ...defaults,
      ...parsed,
      studentProfile: { ...defaults.studentProfile, ...(parsed.studentProfile || {}) }
    };
  } catch (e) {
    return createDefaultState();
  }
}

function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('Could not persist state to localStorage:', e);
  }
}
