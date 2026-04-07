import { Response } from 'express';
import fs from 'fs/promises';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { query } from '../database/db';
import { AppError } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';
import { getAccessibleMatterById } from '../utils/permissions';

export const getDocumentsByMatter = async (req: AuthRequest, res: Response) => {
  const { matterId } = req.params;
  await getAccessibleMatterById(req, matterId);

  const result = await query(
    `SELECT * FROM documents WHERE matter_id = $1 ORDER BY created_at DESC`,
    [matterId]
  );

  res.json(result.rows);
};

export const uploadDocument = async (req: AuthRequest, res: Response) => {
  const { matterId } = req.params;
  const file = (req as any).file;

  await getAccessibleMatterById(req, matterId, true);

  if (!file) {
    throw new AppError('No file provided', 400);
  }

  const documentId = uuidv4();
  const userId = req.user?.id;
  const storedPath = path.resolve(file.path);

  const result = await query(
    `INSERT INTO documents (id, matter_id, filename, file_path, file_size, mime_type, uploaded_by)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING *`,
    [
      documentId,
      matterId,
      file.originalname,
      storedPath,
      file.size,
      file.mimetype,
      userId,
    ]
  );

  res.status(201).json(result.rows[0]);
};

export const deleteDocument = async (req: AuthRequest, res: Response) => {
  const { documentId } = req.params;

  const result = await query(
    `DELETE FROM documents d
     USING matters m
     WHERE d.id = $1
       AND d.matter_id = m.id
       AND (
         $2 = 'admin'
         OR ($2 = 'attorney' AND m.attorney_id = $3)
         OR EXISTS (
           SELECT 1
           FROM matter_access ma
           WHERE ma.matter_id = m.id
             AND ma.user_id = $3
             AND ma.access_level IN ('edit', 'admin')
         )
       )
     RETURNING d.*`,
    [documentId, req.user?.role, req.user?.id]
  );

  if (result.rows.length === 0) {
    throw new AppError('Document not found', 404);
  }

  try {
    await fs.unlink(result.rows[0].file_path);
  } catch (error: any) {
    if (error?.code !== 'ENOENT') {
      throw error;
    }
  }

  res.json({ message: 'Document deleted successfully' });
};

export const getDocument = async (req: AuthRequest, res: Response) => {
  const { documentId } = req.params;

  const result = await query(
    `SELECT d.*
     FROM documents d
     JOIN matters m ON m.id = d.matter_id
     WHERE d.id = $1
       AND (
         $2 = 'admin'
         OR ($2 = 'attorney' AND m.attorney_id = $3)
         OR ($2 = 'client' AND m.client_id = $3)
         OR EXISTS (
           SELECT 1
           FROM matter_access ma
           WHERE ma.matter_id = m.id
             AND ma.user_id = $3
         )
       )`,
    [documentId, req.user?.role, req.user?.id]
  );

  if (result.rows.length === 0) {
    throw new AppError('Document not found', 404);
  }

  res.json({
    ...result.rows[0],
    download_url: `/api/documents/${documentId}/download`,
  });
};

export const downloadDocument = async (req: AuthRequest, res: Response) => {
  const { documentId } = req.params;

  const result = await query(
    `SELECT d.*
     FROM documents d
     JOIN matters m ON m.id = d.matter_id
     WHERE d.id = $1
       AND (
         $2 = 'admin'
         OR ($2 = 'attorney' AND m.attorney_id = $3)
         OR ($2 = 'client' AND m.client_id = $3)
         OR EXISTS (
           SELECT 1
           FROM matter_access ma
           WHERE ma.matter_id = m.id
             AND ma.user_id = $3
         )
       )`,
    [documentId, req.user?.role, req.user?.id]
  );

  if (result.rows.length === 0) {
    throw new AppError('Document not found', 404);
  }

  const document = result.rows[0];
  res.download(document.file_path, document.filename);
};
