import { Router } from 'express';
import {
  createMatterComment,
  createMatter,
  getMatterActivity,
  getMatters,
  getMatterById,
  getMatterComments,
  getRecentMatterActivity,
  updateMatter,
  deleteMatter,
} from '../controllers/matterController';

const router = Router();

router.post('/', createMatter);
router.get('/', getMatters);
router.get('/recent-activity', getRecentMatterActivity);
router.get('/:id/comments', getMatterComments);
router.post('/:id/comments', createMatterComment);
router.get('/:id/activity', getMatterActivity);
router.get('/:id', getMatterById);
router.put('/:id', updateMatter);
router.delete('/:id', deleteMatter);

export default router;
