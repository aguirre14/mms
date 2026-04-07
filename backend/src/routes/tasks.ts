import { Router } from 'express';
import {
  createTask,
  getTasksByMatter,
  updateTask,
  deleteTask,
} from '../controllers/taskController';

const router = Router();

router.post('/matter/:matterId', createTask);
router.get('/matter/:matterId', getTasksByMatter);
router.put('/:taskId', updateTask);
router.delete('/:taskId', deleteTask);

export default router;
