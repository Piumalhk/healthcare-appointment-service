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

