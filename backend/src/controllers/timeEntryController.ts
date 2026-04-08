import { Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { query } from '../database/db';
import { AppError } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';
import {
  buildMatterAccessClause,
  getAccessibleMatterById,
  getRequestUser,
} from '../utils/permissions';

const timeEntrySelect = `
  SELECT
    te.*,
    u.first_name,
    u.last_name,
    u.email,
    u.role
  FROM time_entries te
  JOIN users u ON u.id = te.user_id
`;

const billingSummarySelect = `
  COUNT(te.id)::int AS entry_count,
  COALESCE(SUM(te.hours), 0)::float AS total_hours,
  COALESCE(SUM(te.hours * COALESCE(te.rate_per_hour, 0)), 0)::float AS total_value
`;

export const createTimeEntry = async (req: AuthRequest, res: Response) => {
  const { matterId } = req.params;
  const { hours, description, rate_per_hour, date } = req.body;
  const user = getRequestUser(req);

  await getAccessibleMatterById(req, matterId, true);

  const parsedHours = Number(hours);
  const parsedRate =
    rate_per_hour === undefined || rate_per_hour === null || rate_per_hour === ''
      ? null
      : Number(rate_per_hour);

  if (!Number.isFinite(parsedHours) || parsedHours <= 0) {
    throw new AppError('hours must be a positive number', 400);
  }

  if (!description || !description.trim()) {
    throw new AppError('description is required', 400);
  }

  if (!date) {
    throw new AppError('date is required', 400);
  }

  if (parsedRate !== null && (!Number.isFinite(parsedRate) || parsedRate < 0)) {
    throw new AppError('rate_per_hour must be zero or greater', 400);
  }

  const timeEntryId = uuidv4();

  await query(
    `INSERT INTO time_entries (id, matter_id, user_id, hours, description, rate_per_hour, date)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      timeEntryId,
      matterId,
      user.id,
      parsedHours,
      description.trim(),
      parsedRate,
      date,
    ]
  );

  const createdTimeEntry = await query(`${timeEntrySelect} WHERE te.id = $1`, [timeEntryId]);
  res.status(201).json(createdTimeEntry.rows[0]);
};

export const getTimeEntriesByMatter = async (req: AuthRequest, res: Response) => {
  const { matterId } = req.params;
  await getAccessibleMatterById(req, matterId);

  const result = await query(
    `${timeEntrySelect}
     WHERE te.matter_id = $1
     ORDER BY te.date DESC, te.created_at DESC`,
    [matterId]
  );

  res.json(result.rows);
};

export const getTimeEntrySummary = async (req: AuthRequest, res: Response) => {
  const access = buildMatterAccessClause(req, {
    alias: 'm',
    startIndex: 1,
  });

  const whereClause = access.clause ? `WHERE ${access.clause}` : '';
  const result = await query(
    `SELECT ${billingSummarySelect}
     FROM matters m
     LEFT JOIN time_entries te ON te.matter_id = m.id
     ${whereClause}`,
    access.params
  );

  res.json(result.rows[0]);
};

export const getTimeEntrySummaryByMatter = async (req: AuthRequest, res: Response) => {
  const { matterId } = req.params;
  await getAccessibleMatterById(req, matterId);

  const result = await query(
    `SELECT ${billingSummarySelect}
     FROM time_entries te
     WHERE te.matter_id = $1`,
    [matterId]
  );

  res.json(result.rows[0]);
};

export const deleteTimeEntry = async (req: AuthRequest, res: Response) => {
  const { timeEntryId } = req.params;
  const user = getRequestUser(req);

  const existingTimeEntry = await query(
    `SELECT te.*, m.id AS matter_id
     FROM time_entries te
     JOIN matters m ON m.id = te.matter_id
     WHERE te.id = $1`,
    [timeEntryId]
  );

  if (existingTimeEntry.rows.length === 0) {
    throw new AppError('Time entry not found', 404);
  }

  const timeEntry = existingTimeEntry.rows[0];
  await getAccessibleMatterById(req, timeEntry.matter_id, true);

  if (user.role === 'paralegal' && timeEntry.user_id !== user.id) {
    throw new AppError('Paralegals can only delete their own time entries', 403);
  }

  const result = await query('DELETE FROM time_entries WHERE id = $1 RETURNING *', [timeEntryId]);

  if (result.rows.length === 0) {
    throw new AppError('Time entry not found', 404);
  }

  res.json({ message: 'Time entry deleted successfully' });
};
