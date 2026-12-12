require('dotenv').config();

const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const connectDB = require('./config/db.js');
const authRoutes = require('./routes/authRoutes.js');
const milestoneRoutes = require('./routes/milestoneRoutes.js');
const deliverableRoutes = require('./routes/deliverableRoutes.js');
const activityRoutes = require('./routes/activityRoutes.js');
const invitationRoutes = require('./routes/invitationRoutes.js');
const clientRoutes = require('./routes/clientRoutes.js');
const projectRoutes = require('./routes/projectRoutes.js');
const {
  csrfProtection,
  issueCsrfToken,
} = require('./middleware/csrfMiddleware.js');

const app = express();

app.use(helmet());

app.use(
  cors({
    origin: process.env.CLIENT_URL,
    credentials: true,
  })
);

app.use(express.json({ limit: '10kb' }));
app.use(cookieParser());
app.use(csrfProtection);

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    message: 'Too many requests. Please try again later.',
  },
});

app.get('/', (req, res) => {
  res.send('ClientMirror API is running.');
});

app.get('/api/csrf-token', issueCsrfToken);

app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/projects/:projectId/milestones', milestoneRoutes);
app.use('/api/projects/:projectId/deliverables', deliverableRoutes);
app.use('/api/projects/:projectId/activities', activityRoutes);
app.use('/api/projects/:projectId/invitations', invitationRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/client', clientRoutes);

const port = process.env.PORT || 5000;

module.exports = app;

if (require.main === module) {
  const startServer = async () => {
    await connectDB();

    app.listen(port, () => {
      console.log(`Server running on port ${port}`);
    });
  };

  startServer();
}