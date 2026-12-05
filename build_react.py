#!/usr/bin/env python3
"""Embeds src/StudentApp.jsx and src/AdminApp.jsx into index.html and admin.html
so both React 18 apps run 100% offline via file:// or http:// with zero CORS errors."""

from pathlib import Path

ROOT = Path(__file__).parent

student_jsx = (ROOT / "src" / "StudentApp.jsx").read_text(encoding="utf-8")
admin_jsx = (ROOT / "src" / "AdminApp.jsx").read_text(encoding="utf-8")

index_html = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>CampusPilot — BLDEA Student Companion (React 18)</title>
  <link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><rect width=%22100%22 height=%22100%22 rx=%2222%22 fill=%22%2315803d%22/><text x=%2250%%22 y=%2268%%22 text-anchor=%22middle%22 font-size=%2258%22>🎓</text></svg>" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="styles.css" />
</head>
<body>
  <div id="root"></div>
  <script src="vendor/react.production.min.js"></script>
  <script src="vendor/react-dom.production.min.js"></script>
  <script src="vendor/babel.min.js"></script>
  <script src="data.js"></script>
  <script type="text/babel">
{student_jsx}
  </script>
</body>
</html>
"""

admin_html = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>CampusPilot — Admin / Faculty Portal (React 18)</title>
  <link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><rect width=%22100%22 height=%22100%22 rx=%2222%22 fill=%22%2314532d%22/><text x=%2250%%22 y=%2268%%22 text-anchor=%22middle%22 font-size=%2256%22>🛠️</text></svg>" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="admin.css" />
</head>
<body>
  <div id="admin-root"></div>
  <script src="vendor/react.production.min.js"></script>
  <script src="vendor/react-dom.production.min.js"></script>
  <script src="vendor/babel.min.js"></script>
  <script src="data.js"></script>
  <script type="text/babel">
{admin_jsx}
  </script>
</body>
</html>
"""

(ROOT / "index.html").write_text(index_html, encoding="utf-8")
(ROOT / "admin.html").write_text(admin_html, encoding="utf-8")
print("Built React 18 index.html and admin.html successfully!")
