// Creates the database (if missing), all tables and sample doctors using database/schema.sql + seed.sql
import fs from 'fs';
import path from 'path';
import pg from 'pg';
import { fileURLToPath } from 'url';
import 'dotenv/config';

const dbName = process.env.DB_NAME || 'healthcare_db';
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../database');

// Connect to the built-in "postgres" database to create ours if it does not exist yet
async function ensureDatabase() {
  const admin = new pg.Client({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 5432),
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD,
    database: 'postgres',
  });
  await admin.connect();
  try {
    const { rowCount } = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName]);
    if (rowCount === 0) {
      await admin.query(`CREATE DATABASE ${admin.escapeIdentifier(dbName)}`);
      console.log(`Created database "${dbName}".`);
    }
  } finally {
    await admin.end();
  }
}

