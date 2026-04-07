import { Response } from 'express';
import { query } from '../database/db';
import { AppError } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';
import { requireAnyRole } from '../utils/permissions';

export const getProfile = async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;

  const result = await query(
    'SELECT id, email, first_name, last_name, role, created_at FROM users WHERE id = $1',
    [userId]
  );

  if (result.rows.length === 0) {
    throw new AppError('User not found', 404);
  }

  res.json(result.rows[0]);
};

export const getUsers = async (req: AuthRequest, res: Response) => {
  requireAnyRole(req, ['admin']);

  const role = req.query.role as string | undefined;

  let queryText = 'SELECT id, email, first_name, last_name, role, created_at FROM users';
  const params: any[] = [];

  if (role) {
    queryText += ' WHERE role = $1';
    params.push(role);
  }

  const result = await query(queryText, params);
  res.json(result.rows);
};

export const getClients = async (req: AuthRequest, res: Response) => {
  requireAnyRole(req, ['admin', 'attorney', 'paralegal']);

  const result = await query(
    `SELECT id, email, first_name, last_name, role, created_at
     FROM users
     WHERE role = $1
     ORDER BY first_name ASC, last_name ASC, email ASC`,
    ['client']
  );

  res.json(result.rows);
};

export const getAssignableUsers = async (req: AuthRequest, res: Response) => {
  requireAnyRole(req, ['admin', 'attorney', 'paralegal']);

  const result = await query(
    `SELECT id, email, first_name, last_name, role, created_at
     FROM users
     WHERE role IN ('admin', 'attorney', 'paralegal')
     ORDER BY first_name ASC, last_name ASC, email ASC`
  );

  res.json(result.rows);
};

export const updateProfile = async (req: AuthRequest, res: Response) => {
  const userId = req.user?.id;
  const { first_name, last_name } = req.body;

  const result = await query(
    `UPDATE users SET first_name = COALESCE($1, first_name), 
     last_name = COALESCE($2, last_name), updated_at = NOW()
     WHERE id = $3
     RETURNING id, email, first_name, last_name, role, created_at`,
    [first_name || null, last_name || null, userId]
  );

  if (result.rows.length === 0) {
    throw new AppError('User not found', 404);
  }

  res.json(result.rows[0]);
};
