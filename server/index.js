require('dotenv').config();
const express = require('express');
const cors = require('cors');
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

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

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

app.get('/', (req, res) => {
  res.json({ message: 'One Rwanda API running on Supabase' });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT} with Supabase`);
});
