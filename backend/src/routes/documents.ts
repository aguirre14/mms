import { Router } from 'express';
import fs from 'fs';
import path from 'path';
import multer from 'multer';
import {
  getDocumentsByMatter,
  uploadDocument,
  deleteDocument,
  getDocument,
  downloadDocument,
} from '../controllers/documentController';

const router = Router();
const uploadDirectory = path.resolve(process.cwd(), 'uploads');
fs.mkdirSync(uploadDirectory, { recursive: true });
const upload = multer({ dest: uploadDirectory });

router.get('/matter/:matterId', getDocumentsByMatter);
router.post('/matter/:matterId', upload.single('file'), uploadDocument);
router.get('/:documentId/download', downloadDocument);
router.get('/:documentId', getDocument);
router.delete('/:documentId', deleteDocument);

export default router;
