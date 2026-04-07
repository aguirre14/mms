import { Pool, PoolClient } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://mms_user:mms_password_dev@localhost:5432/matter_management_db',
});

pool.on('error', (err) => {
  console.error('Unexpected error on idle client', err);
});

export const getClient = () => pool.connect();

export const query = (text: string, params?: any[]) => {
  return pool.query(text, params);
};

export default pool;
