import { Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { query } from '../database/db';
import { AppError } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';
import {
  buildMatterAccessClause,
  getAccessibleMatterById,
  requireAnyRole,
} from '../utils/permissions';

const buildActivityUnionQuery = (whereClause: string) => `
  SELECT *
  FROM (
    SELECT
      'matter-' || m.id AS id,
      m.id AS matter_id,
      'matter_created' AS activity_type,
      'Matter created' AS title,
      m.description AS description,
      creator.first_name || ' ' || creator.last_name AS actor_name,
      m.created_at
    FROM matters m
    LEFT JOIN users creator ON creator.id = m.attorney_id
    WHERE ${whereClause}

    UNION ALL

    SELECT
      'matter-update-' || m.id AS id,
      m.id AS matter_id,
      'matter_updated' AS activity_type,
      'Matter updated' AS title,
      m.description AS description,
      updater.first_name || ' ' || updater.last_name AS actor_name,
      m.updated_at AS created_at
    FROM matters m
    LEFT JOIN users updater ON updater.id = m.attorney_id
    WHERE ${whereClause}
      AND m.updated_at > m.created_at

    UNION ALL

    SELECT
      'document-' || d.id AS id,
      d.matter_id,
      'document_uploaded' AS activity_type,
      'Document uploaded' AS title,
      d.filename AS description,
      uploader.first_name || ' ' || uploader.last_name AS actor_name,
      d.created_at
    FROM documents d
    JOIN matters m ON m.id = d.matter_id
    LEFT JOIN users uploader ON uploader.id = d.uploaded_by
    WHERE ${whereClause}

    UNION ALL

    SELECT
      'task-' || t.id AS id,
      t.matter_id,
      'task_created' AS activity_type,
      'Task created' AS title,
      t.title AS description,
      assignee.first_name || ' ' || assignee.last_name AS actor_name,
      t.created_at
    FROM tasks t
    JOIN matters m ON m.id = t.matter_id
    LEFT JOIN users assignee ON assignee.id = t.assigned_to
    WHERE ${whereClause}

    UNION ALL

    SELECT
      'comment-' || c.id AS id,
      c.matter_id,
      'comment_added' AS activity_type,
      'Comment added' AS title,
      c.content AS description,
      commenter.first_name || ' ' || commenter.last_name AS actor_name,
      c.created_at
    FROM comments c
    JOIN matters m ON m.id = c.matter_id
    LEFT JOIN users commenter ON commenter.id = c.user_id
    WHERE c.matter_id IS NOT NULL
      AND ${whereClause}
  ) AS activity_feed
`;

export const createMatter = async (req: AuthRequest, res: Response) => {
  const { title, description, client_id } = req.body;
  const user = requireAnyRole(req, ['admin', 'attorney']);

  if (!title || !client_id) {
    throw new AppError('Title and client_id are required', 400);
  }

  const clientResult = await query(
    'SELECT id FROM users WHERE id = $1 AND role = $2',
    [client_id, 'client']
  );

  if (clientResult.rows.length === 0) {
    throw new AppError('client_id must reference an existing client user', 400);
  }

  const matterId = uuidv4();
  const attorneyId = user.id;

  const result = await query(
    `INSERT INTO matters (id, title, description, client_id, attorney_id, status)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING *`,
    [matterId, title, description || '', client_id, attorneyId, 'active']
  );

  res.status(201).json(result.rows[0]);
};

export const getMatters = async (req: AuthRequest, res: Response) => {
  const search = req.query.q as string | undefined;
  const status = req.query.status as string | undefined;
  let queryText = 'SELECT * FROM matters';
  const access = buildMatterAccessClause(req);
  const params: any[] = [...access.params];
  const whereConditions: string[] = [];

  if (access.clause) {
    whereConditions.push(access.clause);
  }

  if (status) {
    params.push(status);
    whereConditions.push(`status = $${params.length}`);
  }

  if (search?.trim()) {
    params.push(`%${search.trim()}%`);
    whereConditions.push(`(title ILIKE $${params.length} OR description ILIKE $${params.length})`);
  }

  if (whereConditions.length > 0) {
    queryText += ` WHERE ${whereConditions.join(' AND ')}`;
  }

  queryText += ' ORDER BY created_at DESC';

  const result = await query(queryText, params);
  res.json(result.rows);
};

export const getRecentMatterActivity = async (req: AuthRequest, res: Response) => {
  const access = buildMatterAccessClause(req, {
    alias: 'm',
    startIndex: 1,
  });

  const activityQuery = buildActivityUnionQuery(access.clause || 'TRUE');
  const result = await query(
    `${activityQuery}
     ORDER BY created_at DESC
     LIMIT 10`,
    access.params
  );

  res.json(result.rows);
};

export const getMatterById = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const matter = await getAccessibleMatterById(req, id);
  res.json(matter);
};

export const getMatterComments = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  await getAccessibleMatterById(req, id);

  const result = await query(
    `SELECT
      c.*,
      u.first_name,
      u.last_name,
      u.email,
      u.role
     FROM comments c
     JOIN users u ON u.id = c.user_id
     WHERE c.matter_id = $1
     ORDER BY c.created_at DESC`,
    [id]
  );

  res.json(result.rows);
};

export const createMatterComment = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { content } = req.body;

  await getAccessibleMatterById(req, id, true);

  if (!content || !content.trim()) {
    throw new AppError('Comment content is required', 400);
  }

  const commentId = uuidv4();
  await query(
    `INSERT INTO comments (id, matter_id, user_id, content)
     VALUES ($1, $2, $3, $4)`,
    [commentId, id, req.user?.id, content.trim()]
  );

  const createdComment = await query(
    `SELECT
      c.*,
      u.first_name,
      u.last_name,
      u.email,
      u.role
     FROM comments c
     JOIN users u ON u.id = c.user_id
     WHERE c.id = $1`,
    [commentId]
  );

  res.status(201).json(createdComment.rows[0]);
};

export const getMatterActivity = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  await getAccessibleMatterById(req, id);

  const activityQuery = buildActivityUnionQuery('m.id = $1');
  const result = await query(
    `${activityQuery}
     ORDER BY created_at DESC
     LIMIT 25`,
    [id]
  );

  res.json(result.rows);
};

export const updateMatter = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  const { title, description, status } = req.body;

  await getAccessibleMatterById(req, id, true);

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

  if (updates.length === 0) {
    throw new AppError('No fields to update', 400);
  }

  updates.push('updated_at = NOW()');
  values.push(id);

  const access = buildMatterAccessClause(req, {
    alias: 'matters',
    startIndex: paramCount + 1,
    requireWrite: true,
  });
  const whereClause = access.clause
    ? `WHERE id = $${paramCount} AND ${access.clause}`
    : `WHERE id = $${paramCount}`;

  const result = await query(
    `UPDATE matters SET ${updates.join(', ')} ${whereClause} RETURNING *`,
    [...values, ...access.params]
  );

  if (result.rows.length === 0) {
    throw new AppError('Matter not found', 404);
  }

  res.json(result.rows[0]);
};

export const deleteMatter = async (req: AuthRequest, res: Response) => {
  const { id } = req.params;
  await getAccessibleMatterById(req, id, true);

  const access = buildMatterAccessClause(req, {
    alias: 'matters',
    startIndex: 2,
    requireWrite: true,
  });
  const whereClause = access.clause
    ? `WHERE id = $1 AND ${access.clause}`
    : 'WHERE id = $1';
  const result = await query(
    `DELETE FROM matters ${whereClause} RETURNING *`,
    [id, ...access.params]
  );

  if (result.rows.length === 0) {
    throw new AppError('Matter not found', 404);
  }

  res.json({ message: 'Matter deleted successfully' });
};
