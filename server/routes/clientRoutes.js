const express = require('express');
const {
  registerClient,
  verifyClientEmail,
  loginClient,
  logoutClient,
} = require('../controllers/clientController.js');
const { protectClient } = require('../middleware/clientAuthMiddleware.js');
const {
  getClientProjects,
  getClientProjectDetails,
  getClientProjectMilestones,
  getClientProjectDeliverables,
  getClientDeliverableFile,
  getClientProjectActivities,
} = require('../controllers/clientProjectController.js');
const {
  reviewClientDeliverable,
} = require('../controllers/clientReviewController');

const router = express.Router();

router.post('/register', registerClient);
router.post('/verify-email', verifyClientEmail);
router.post('/login', loginClient);
router.post('/logout', logoutClient);
router.get('/me', protectClient, (req, res) => {
  return res.status(200).json({
    client: {
      id: req.client._id,
      name: req.client.name,
      email: req.client.email,
    },
  });
});
router.get('/projects', protectClient, getClientProjects);
router.get('/projects/:projectId', protectClient, getClientProjectDetails);
router.get(
  '/projects/:projectId/milestones',
  protectClient,
  getClientProjectMilestones
);
router.get(
  '/projects/:projectId/deliverables',
  protectClient,
  getClientProjectDeliverables
);
router.get(
  '/projects/:projectId/deliverables/:deliverableId/file',
  protectClient,
  getClientDeliverableFile
);
router.patch(
  '/projects/:projectId/deliverables/:deliverableId/review',
  protectClient,
  reviewClientDeliverable
);
router.get(
  '/projects/:projectId/activities',
  protectClient,
  getClientProjectActivities
);

module.exports = router;
