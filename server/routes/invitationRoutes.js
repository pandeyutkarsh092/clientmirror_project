const express = require('express');
const protect = require('../middleware/authMiddleware.js');
const {
  createInvitation,
  revokeInvitation,
  acceptInvitation,
} = require('../controllers/invitationController.js');
const { protectClient } = require('../middleware/clientAuthMiddleware.js');

const router = express.Router({ mergeParams: true });

router.post('/', protect, createInvitation);
router.delete('/:invitationId', protect, revokeInvitation);
router.post('/accept', protectClient, acceptInvitation);

module.exports = router;
