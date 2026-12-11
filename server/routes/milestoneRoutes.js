const express = require('express');
const {
  getMilestones,
  createMilestone,
  updateMilestone,
  deleteMilestone,
} = require('../controllers/milestoneController.js');
const protect = require('../middleware/authMiddleware.js');

const router = express.Router({ mergeParams: true });

router.use(protect);

router.get('/', getMilestones);
router.post('/', createMilestone);
router.patch('/:milestoneId', updateMilestone);
router.delete('/:milestoneId', deleteMilestone);

module.exports = router;
