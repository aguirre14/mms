import { Router } from 'express';
import {
  createTimeEntry,
  deleteTimeEntry,
  getTimeEntriesByMatter,
  getTimeEntrySummary,
  getTimeEntrySummaryByMatter,
} from '../controllers/timeEntryController';

const router = Router();

router.get('/summary', getTimeEntrySummary);
router.get('/matter/:matterId/summary', getTimeEntrySummaryByMatter);
router.post('/matter/:matterId', createTimeEntry);
router.get('/matter/:matterId', getTimeEntriesByMatter);
router.delete('/:timeEntryId', deleteTimeEntry);

export default router;
