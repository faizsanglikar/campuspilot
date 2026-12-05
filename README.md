# CampusPilot — Student Companion & Admin Portal (React 18)

**BLDEA's V. P. Dr. P. G. Halakatti College of Engineering and Technology, Vijayapur – 586103**  
**Branch:** B.E. Computer Science and Engineering (CSE) • **Semester:** I (P-Cycle) • **Division:** D • **Room:** D 211

---

## Live Portals
- **Student Interface:** `index.html` — Login page (Roll No., Student Name, USN, Batch D1/D2, Branch, Semester), Dashboard, Official Weekly Timetable, Practical Journal, Assignments, Attendance & Class-Go Instructions, Daily Small Study Flowchart, 1-Week Revision Plan, and Printable Principal Report.
- **Admin / Faculty Portal:** `admin.html` — Separate control panel to select any official D Division student (Roll 190–252) and manage Attendance, Practical Journal experiments, Assignments, Daily Flowchart steps, and 7-Day Exam Revision plans.

## Tech Stack
- **React 18** (`src/StudentApp.jsx`, `src/AdminApp.jsx`)
- **Offline-Ready Local Bundle** (`vendor/react.production.min.js`, `vendor/react-dom.production.min.js`, `vendor/babel.min.js`)
- **HTML5 / CSS3** (Green & White responsive theme + printable PDF Principal Report)
- **Browser `localStorage` Sync** between Admin Portal and Student Interface

## Running Locally
Open `index.html` (Student View) or `admin.html` (Admin Portal) directly in Google Chrome, or serve locally with:
```bash
python3 -m http.server 8765
```
