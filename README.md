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

## 4. Run the backend (REST + SOAP)

```bash
cd backend
npm install
cp .env.example .env        # Windows: copy .env.example .env
```
Open `backend/.env` and set `DB_PASSWORD` to your PostgreSQL password. Then:
```bash
npm run db:setup            # creates the database, tables + sample doctors (re-running resets all data)
npm start
```
You should see:
```
REST API : http://localhost:4000/api
SOAP     : http://localhost:4000/soap/appointments  (WSDL: ?wsdl)
```
Quick checks in a browser: http://localhost:4000/api/health and http://localhost:4000/soap/appointments?wsdl

## 5. Run the frontend (new terminal)

```bash
cd frontend
npm install
npm run dev
```
Open **http://localhost:5173**. Register a patient account, then browse doctors and book.

> Vite proxies `/api` and `/soap` to the backend on port 4000, so the browser needs no cross-origin requests.

## 6. Troubleshooting

| Problem | Fix |
|---|---|
| `password authentication failed` | `DB_PASSWORD` in `backend/.env` is wrong |
| `database "healthcare_db" does not exist` | Run `npm run db:setup` in `backend/` |
| `ECONNREFUSED 127.0.0.1:5432` | PostgreSQL service is not running |
| Port 5173 or 4000 in use | Close the other program (the ports are fixed on purpose) |
| Frontend shows network errors | Backend is not running; start it first |

## 7. Where web services are used (map for the live demo)

| Demo requirement | Where to show it |
|---|---|
| RESTful services + HTTP methods | `backend/src/routes/*.js`; `frontend/src/api.ts` function `rest()` |
| SOAP service | `backend/src/soap/service.js` (operations) |
| WSDL | `backend/src/soap/appointments.wsdl`, live at `/soap/appointments?wsdl` |
| SOAP client in the browser (build envelope, parse XML) | `frontend/src/api.ts` function `soap()` |
| Service-to-service integration (REST calls SOAP) | `backend/src/soap/client.js` (client generated from the WSDL); used in `backend/src/routes/appointments.js` before every booking and reschedule |
| Service discovery | `GET /api` returns a directory of all REST endpoints and the SOAP service + WSDL (`backend/src/routes/discovery.js`) |
| JSON and XML formats | REST bodies are JSON; SOAP bodies are XML |
| Validation and error handling | `backend/src/http.js` (`asyncHandler`, `parseId`), central error handler in `server.js`, SOAP faults in `soap/service.js` |
| Live request/response | Postman collection `postman/MediBook.postman_collection.json` (see section 8); browser DevTools **Network** tab for the website's own calls |

### How a booking flows through the services
1. Browser -> **SOAP** `CheckAvailability` (XML) to show the free slots.
2. Browser -> **REST** `POST /api/appointments` (JSON) with the chosen slot.
3. REST API -> **SOAP** `CheckAvailability` again (server-side SOAP client) to confirm the slot is still free.
4. REST API -> PostgreSQL `INSERT`; the unique index is the final guard against two patients booking at the same moment.
5. REST API -> browser: `201 Created` with the appointment (JSON), or `409 Conflict` if the slot was taken.

### REST endpoints
| Method | URL | Purpose | Auth |
|---|---|---|---|
| GET | /api | Service directory (discovery) | - |
| GET | /api/health | Service and database status | - |
| POST | /api/auth/register | Create patient account | - |
| POST | /api/auth/login | Login, returns JWT | - |
| GET | /api/auth/me | Current user | Yes |
| GET | /api/doctors?specialty=&q= | List / search doctors | - |
| GET | /api/doctors/:id | One doctor | - |
| GET | /api/specialties | Specialty list | - |
| GET | /api/appointments | My appointments | Yes |
| POST | /api/appointments | Book | Yes |
| PUT | /api/appointments/:id | Reschedule | Yes |
| DELETE | /api/appointments/:id | Cancel | Yes |

### SOAP operations (WSDL service `AppointmentService`)
| Operation | Input | Output |
|---|---|---|
| CheckAvailability | doctorId, date | doctorName, date, list of availableSlot |
| GetDoctorInfo | doctorId | id, fullName, specialty, room, fee |

SOAP errors (unknown doctor, invalid doctorId, bad or past date) return a `soap:Fault`, shown as an error in the UI.

### Business rules enforced by the server
- Slots are 30 minutes, 09:00-16:30, Monday to Friday; past dates and already-passed times today are rejected.
- Dates must be real calendar dates (`2027-02-31` is rejected with 400).
- A slot can only be booked once (`409 Conflict`); appointments whose time has passed become `COMPLETED`.
- Cancelling is a soft delete: `DELETE` sets the status to `CANCELLED` so the history is kept.

### Suggested demo script (follows the guideline's 7 stages)
1. **Introduce** the problem: booking clinic appointments without phone calls.
2. **Architecture**: React (browser) -> REST/JSON + SOAP/XML -> Express -> PostgreSQL.
3. **Why these technologies**: REST for resource CRUD; SOAP + WSDL for a formally described availability contract.
4. **Working demo**: register, search a doctor, pick a date, choose a slot, book, reschedule, cancel.
5. **Code**: show `appointments.wsdl`, `soap/service.js`, `api.ts`, one REST route, and `soap/client.js` (REST calling SOAP).
6. **Request/response**: after booking, open the browser DevTools **Network** tab and show the SOAP envelope for `CheckAvailability`, then the `POST /api/appointments` JSON. Then show the same calls in Postman, including a `soap:Fault` and a `409 Conflict`.
7. **Questions**: each member explains their own part.

### Suggested split of responsibilities
Database and SQL | REST API and auth | SOAP service and WSDL | React UI (doctors, booking) | React UI (appointments) plus testing and documentation.

## 8. Testing with Postman

`postman/MediBook.postman_collection.json` contains every REST and SOAP request plus error cases, each with
assertions. In Postman: **Import** the file, start the backend, then **Run collection**. Requests pass values
to each other (Register saves the token, CheckAvailability saves free slots, Book saves the appointment id).

From the command line: `npx newman run postman/MediBook.postman_collection.json`

## 9. Acknowledgements
Libraries: React, Vite, React Router, Express, soap, pg, bcryptjs, jsonwebtoken, cors, dotenv. All application code is original to this project.
