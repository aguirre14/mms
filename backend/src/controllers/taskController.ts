import { Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { query } from '../database/db';
import { AppError } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';
import { getAccessibleMatterById } from '../utils/permissions';

const validPriorities = ['low', 'medium', 'high', 'urgent'];

const taskSelect = `
  SELECT
    t.*,
    u.first_name AS assigned_to_first_name,
    u.last_name AS assigned_to_last_name,
    u.email AS assigned_to_email,
    u.role AS assigned_to_role
  FROM tasks t
  JOIN users u ON u.id = t.assigned_to
`;

export const createTask = async (req: AuthRequest, res: Response) => {
  const { matterId } = req.params;
  const { title, description, assigned_to, due_date, priority } = req.body;

  await getAccessibleMatterById(req, matterId, true);

  if (!title || !assigned_to) {
    throw new AppError('Title and assigned_to are required', 400);
  }

  if (priority !== undefined && !validPriorities.includes(priority)) {
    throw new AppError('priority must be low, medium, high, or urgent', 400);
  }

  const assigneeResult = await query('SELECT id FROM users WHERE id = $1', [assigned_to]);

  if (assigneeResult.rows.length === 0) {
    throw new AppError('assigned_to must reference an existing user', 400);
  }

  const taskId = uuidv4();

  await query(
    `INSERT INTO tasks (id, matter_id, title, description, priority, assigned_to, due_date, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [
      taskId,
      matterId,
      title,
      description || '',
      priority || 'medium',
      assigned_to,
      due_date || null,
      'pending',
    ]
  );

  const createdTask = await query(`${taskSelect} WHERE t.id = $1`, [taskId]);
  res.status(201).json(createdTask.rows[0]);
};

export const getTasksByMatter = async (req: AuthRequest, res: Response) => {
  const { matterId } = req.params;
  await getAccessibleMatterById(req, matterId);

  const result = await query(
    `${taskSelect}
     WHERE t.matter_id = $1
     ORDER BY
       CASE t.priority
         WHEN 'urgent' THEN 1
         WHEN 'high' THEN 2
         WHEN 'medium' THEN 3
         ELSE 4
       END,
       t.due_date ASC NULLS LAST,
       t.created_at DESC`,
    [matterId]
  );

  res.json(result.rows);
};

export const updateTask = async (req: AuthRequest, res: Response) => {
  const { taskId } = req.params;
  const { title, description, status, priority, assigned_to, due_date } = req.body;

  const existingTask = await query(
    `SELECT t.*, m.id AS matter_id
     FROM tasks t
     JOIN matters m ON m.id = t.matter_id
     WHERE t.id = $1`,
    [taskId]
  );

  if (existingTask.rows.length === 0) {
    throw new AppError('Task not found', 404);
  }

  await getAccessibleMatterById(req, existingTask.rows[0].matter_id, true);

  if (assigned_to !== undefined) {
    const assigneeResult = await query('SELECT id FROM users WHERE id = $1', [assigned_to]);

    if (assigneeResult.rows.length === 0) {
      throw new AppError('assigned_to must reference an existing user', 400);
    }
  }

  if (priority !== undefined && !validPriorities.includes(priority)) {
    throw new AppError('priority must be low, medium, high, or urgent', 400);
  }

  const updates: string[] = [];
  const values: any[] = [];
  let paramCount = 1;

  if (title !== undefined) {
    updates.push(`title = $${paramCount}`);
    values.push(title);
    paramCount++;
  }

  if (description !== undefined) {
    updates.push(`description = $${paramCount}`);
    values.push(description);
    paramCount++;
  }

  if (status !== undefined) {
    updates.push(`status = $${paramCount}`);
    values.push(status);
    paramCount++;
  }

  if (priority !== undefined) {
    updates.push(`priority = $${paramCount}`);
    values.push(priority);
    paramCount++;
  }

  if (assigned_to !== undefined) {
    updates.push(`assigned_to = $${paramCount}`);
    values.push(assigned_to);
    paramCount++;
  }

  if (due_date !== undefined) {
    updates.push(`due_date = $${paramCount}`);
    values.push(due_date || null);
    paramCount++;
  }

  if (updates.length === 0) {
    throw new AppError('No fields to update', 400);
  }

  updates.push('updated_at = NOW()');
  values.push(taskId);

  await query(
    `UPDATE tasks SET ${updates.join(', ')} WHERE id = $${paramCount}`,
    values
  );

  const result = await query(`${taskSelect} WHERE t.id = $1`, [taskId]);

  if (result.rows.length === 0) {
    throw new AppError('Task not found', 404);
  }

  res.json(result.rows[0]);
};

export const deleteTask = async (req: AuthRequest, res: Response) => {
  const { taskId } = req.params;

  const existingTask = await query(
    `SELECT t.*, m.id AS matter_id
     FROM tasks t
     JOIN matters m ON m.id = t.matter_id
     WHERE t.id = $1`,
    [taskId]
  );

  if (existingTask.rows.length === 0) {
    throw new AppError('Task not found', 404);
  }

  await getAccessibleMatterById(req, existingTask.rows[0].matter_id, true);

  const result = await query('DELETE FROM tasks WHERE id = $1 RETURNING *', [taskId]);

  if (result.rows.length === 0) {
    throw new AppError('Task not found', 404);
  }

  res.json({ message: 'Task deleted successfully' });
};
