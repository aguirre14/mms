import { Router } from 'express';
import {
  getAssignableUsers,
  getClients,
  getProfile,
  getUsers,
  updateProfile,
} from '../controllers/userController';

const router = Router();

router.get('/profile', getProfile);
router.get('/clients', getClients);
router.get('/assignable', getAssignableUsers);
router.get('/', getUsers);
router.put('/profile', updateProfile);

export default router;
