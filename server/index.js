require('dotenv').config();
const express = require('express');
const http = require('http');
const path = require('path');
const cors = require('cors');
const requestId = require('./middleware/requestId');

const authRoutes = require('./routes/auth');
const serviceRoutes = require('./routes/services');
const agricultureRoutes = require('./routes/agriculture');
const transportRoutes = require('./routes/transport');
const jobsRoutes = require('./routes/jobs');
const universityRoutes = require('./routes/university');
const profileRoutes = require('./routes/profile');
const fintechRoutes = require('./routes/fintech');
const creativeRoutes = require('./routes/creative');
const utilityRoutes = require('./routes/utility');
const govtechRoutes = require('./routes/govtech');
const tourismRoutes = require('./routes/tourism');
const eventsRoutes = require('./routes/events');
const wasacRoutes = require('./routes/wasac');
const nesaRoutes = require('./routes/nesa');
const legalRoutes = require('./routes/legal');
const adminRoutes = require('./routes/admin');
const schoolsRoutes = require('./routes/schools');
const traderRoutes = require('./routes/trader');
const announcementsRoutes = require('./routes/announcements');
const hospitalsRoutes = require('./routes/hospitals');
const policeRoutes = require('./routes/police');
const weatherRoutes = require('./routes/weather');
const chatRoutes = require('./routes/chat');
const historyRoutes = require('./routes/history');
const youthRoutes = require('./routes/youth');
const locationsRoutes = require('./routes/locations');
const aiRoutes = require('./routes/ai');
const pharmacyRoutes = require('./routes/pharmacy');
const rebRoutes = require('./routes/reb');
const schoolFeesRoutes = require('./routes/schoolFees');
const etaxRoutes = require('./routes/etax');
const schoolsGeoRoutes = require('./routes/schoolsGeo');
const roadSafetyRoutes = require('./routes/roadSafety');
const entertainmentRoutes = require('./routes/entertainment');
const socialRoutes = require('./routes/social');
const notificationRoutes = require('./routes/notifications');
const educationRoutes = require('./routes/education');
const { initSocket } = require('./socket');

const app = express();
const PORT = process.env.PORT || 5000;

const configuredOrigins = (process.env.CORS_ORIGINS || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const allowedOrigins = new Set([
  'http://localhost:3000',
  'http://localhost:5173',
  ...(process.env.CLIENT_URL ? [process.env.CLIENT_URL.replace(/\/$/, '')] : []),
  ...configuredOrigins,
]);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      if (allowedOrigins.has(origin) || allowedOrigins.has('*')) return callback(null, true);
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);
app.use(express.json({ limit: '10mb' }));
app.use(requestId);


const PUBLIC_DIR = path.resolve(__dirname, '..', 'client', 'public');
app.use(express.static(PUBLIC_DIR));

app.use('/api/auth', authRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/agriculture', agricultureRoutes);
app.use('/api/transport', transportRoutes);
app.use('/api/jobs', jobsRoutes);
app.use('/api/universities', universityRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/fintech', fintechRoutes);
app.use('/api/creative', creativeRoutes);
app.use('/api/utility', utilityRoutes);
app.use('/api/govtech', govtechRoutes);
app.use('/api/tourism', tourismRoutes);
app.use('/api/events', eventsRoutes);
app.use('/api/wasac', wasacRoutes);
app.use('/api/nesa', nesaRoutes);
app.use('/api/legal', legalRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/schools', schoolsRoutes);
app.use('/api/trader', traderRoutes);
app.use('/api/announcements', announcementsRoutes);
app.use('/api/hospitals', hospitalsRoutes);
app.use('/api/police', policeRoutes);
app.use('/api/weather', weatherRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/history', historyRoutes);
app.use('/api/youth', youthRoutes);
app.use('/api/locations', locationsRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/pharmacy', pharmacyRoutes);
app.use('/api/reb', rebRoutes);
app.use('/api/school-fees', schoolFeesRoutes);
app.use('/api/etax', etaxRoutes);
app.use('/api/road-safety', roadSafetyRoutes);
app.use('/api/entertainment', entertainmentRoutes);
app.use('/api/schools-geo', schoolsGeoRoutes);
app.use('/api/social', socialRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/education', educationRoutes);

app.get('/', (req, res) => {
  res.json({ message: 'One Rwanda API running on Supabase' });
});

app.use((req, res) => {
  res.status(404).json({ message: 'Not found' });
});

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  console.error('Unhandled API error:', err?.message || err);
  return res.status(err.status || 500).json({ message: err.message || 'Server error' });
});

const server = http.createServer(app);
initSocket(server);

server.listen(PORT, () => {
  console.log(`Server running on port ${PORT} with Supabase (Socket.io attached)`);
});
