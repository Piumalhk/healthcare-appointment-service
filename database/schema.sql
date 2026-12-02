-- Healthcare Appointment Service - PostgreSQL schema
-- Run inside the database "healthcare_db"

DROP TABLE IF EXISTS appointments CASCADE;
DROP TABLE IF EXISTS doctors CASCADE;
DROP TABLE IF EXISTS users CASCADE;

CREATE TABLE users (
  id            SERIAL PRIMARY KEY,
  full_name     VARCHAR(100) NOT NULL,
  email         VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,
  phone         VARCHAR(20),
  created_at    TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE doctors (
  id               SERIAL PRIMARY KEY,
  full_name        VARCHAR(100) NOT NULL,
  specialty        VARCHAR(80)  NOT NULL,
  hospital_room    VARCHAR(40)  NOT NULL,
  consultation_fee NUMERIC(10,2) NOT NULL,
  bio              TEXT
);

CREATE TABLE appointments (
  id               SERIAL PRIMARY KEY,
  user_id          INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  doctor_id        INTEGER NOT NULL REFERENCES doctors(id),
  appointment_date DATE NOT NULL,
  start_time       TIME NOT NULL,
  reason           TEXT,
  status           VARCHAR(20) NOT NULL DEFAULT 'BOOKED'
                   CHECK (status IN ('BOOKED','CANCELLED','COMPLETED')),
  created_at       TIMESTAMP NOT NULL DEFAULT NOW()
);

-- A doctor cannot have two active bookings in the same slot (prevents double booking)
CREATE UNIQUE INDEX uniq_active_slot
  ON appointments (doctor_id, appointment_date, start_time)
  WHERE status = 'BOOKED';
