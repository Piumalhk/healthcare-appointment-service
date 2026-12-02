# MediBook - Healthcare Appointment Service
**IS 7108 - Web Service Technology | Group Project**

A localhost-only web application where patients register, find doctors, check live availability and book,
reschedule or cancel appointments. It demonstrates **RESTful web services (JSON)** and a **SOAP web service
with a WSDL (XML)** working together.

## 1. Technology stack

| Layer | Technology | Why |
|---|---|---|
| Frontend | React 18 + TypeScript + Vite | Interactive single-page UI |
| Backend | Node.js + Express | Hosts both the REST API and the SOAP service |
| REST service | Express routes, HTTP GET/POST/PUT/DELETE, JSON | CRUD on appointments, auth, doctors |
| SOAP service | `soap` npm package + `appointments.wsdl` | Availability check and doctor info (XML) |
| Database | **PostgreSQL 14+** (database service) | Reliable relational DB with constraints |
| Security | JWT login, bcrypt password hashing | Protects patient data |

Everything binds to `localhost` / `127.0.0.1` only. No cloud service is used.

## 2. Prerequisites (install once)

1. **Node.js 18 or newer** - https://nodejs.org (LTS). Check: `node -v`
2. **PostgreSQL 14 or newer** - https://www.postgresql.org/download/
   - Windows: use the EDB installer. Keep the default port **5432** and **remember the password** you set for the `postgres` user. pgAdmin 4 is installed with it.
   - macOS: `brew install postgresql@16 && brew services start postgresql@16`
   - Ubuntu: `sudo apt install postgresql && sudo service postgresql start`

## 3. Configure the database

`npm run db:setup` (step 4) creates the `healthcare_db` database automatically if it does not exist, so
this step is optional. To create it yourself instead:

### Option A - pgAdmin 4 (graphical)
1. Open pgAdmin and connect to your local server (enter the `postgres` password).
2. Right-click **Databases > Create > Database...**, name it `healthcare_db`, Save.
3. Done. The tables are created automatically in step 4.

### Option B - command line
```bash
psql -U postgres -c "CREATE DATABASE healthcare_db;"
```
On Ubuntu use `sudo -u postgres psql -c "CREATE DATABASE healthcare_db;"` and set a password with
`sudo -u postgres psql -c "ALTER USER postgres PASSWORD 'yourpassword';"`.

### Database design
Files are in `database/`: `schema.sql` (tables) and `seed.sql` (6 sample doctors).
Tables: `users`, `doctors`, `appointments`.
A partial unique index (`uniq_active_slot`) makes double-booking of a doctor's slot impossible, even if two patients click at the same moment.

