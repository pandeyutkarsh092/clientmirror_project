const express = require('express');
const {
  getDeliverables,
  createDeliverable,
  updateDeliverable,
  reviewDeliverable,
  deleteDeliverable,
} = require('../controllers/deliverableController.js');
const protect = require('../middleware/authMiddleware.js');

const router = express.Router({ mergeParams: true });

router.use(protect);

router.get('/', getDeliverables);
router.post('/', createDeliverable);
router.patch('/:deliverableId', updateDeliverable);
router.patch('/:deliverableId/review', reviewDeliverable);
router.delete('/:deliverableId', deleteDeliverable);

module.exports = router;
