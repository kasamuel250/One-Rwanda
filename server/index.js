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

app.get('/', (req, res) => {
  res.json({ message: 'One Rwanda API running on Supabase' });
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT} with Supabase`);
});
