ASMA CYBERSEC — FULL-STACK STARTER

Includes:
- Responsive marketing website
- Client registration and login
- Client dashboard and booking history
- Service booking form
- Admin dashboard: view all bookings, update status, add/remove services
- Node.js + Express backend and SQLite database
- Password hashing with bcryptjs and session-based authentication

START:
1. Install Node.js LTS.
2. Extract this ZIP and open the folder in VS Code.
3. Open the terminal in this folder and run: npm install
4. Copy .env.example to .env.
5. Change SESSION_SECRET and ADMIN_PASSWORD in .env.
6. Run: npm start
7. Visit http://localhost:3000

FIRST ADMIN (development defaults; change before use):
Email: admin@asmacybersec.local
Password: ChangeMe123!

Admin is created only on first startup if that email is not already present.

IMPORTANT:
This is a learning/development starter, not production-hardened. Before public deployment, configure HTTPS and secure cookies, use a persistent session store, add CSRF protection, rate limiting, email verification, password reset, backups, logging, and privacy safeguards. The marketing contact form remains a front-end demo; service booking requests are saved in SQLite. Never test security services on systems without explicit written authorization.
