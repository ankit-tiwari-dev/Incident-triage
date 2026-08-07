import { Router } from 'express';
import { incidentController } from '../controllers/incidentController.js';

const router = Router();

router.post('/', (req, res, next) => incidentController.createIncident(req, res, next));
router.get('/', (req, res, next) => incidentController.getIncidents(req, res, next));
router.get('/summary', (req, res, next) => incidentController.getSummary(req, res, next));
router.patch('/:id/status', (req, res, next) => incidentController.updateStatus(req, res, next));

export default router;
