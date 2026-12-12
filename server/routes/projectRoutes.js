const express = require('express');
const {
  getProjects,
  createProject,
  updateProject,
  deleteProject,
  revokeProjectAccess,
} = require('../controllers/projectController.js');
const protect = require('../middleware/authMiddleware.js');

const router = express.Router();

router.use(protect);

router.get('/', getProjects);
router.post('/', createProject);
router.patch('/:id', updateProject);
router.delete('/:id', deleteProject);
router.delete('/:projectId/access/:accessId', revokeProjectAccess);

module.exports = router;
