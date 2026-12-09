const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const routes = require('./routes/index');
const errorHandler = require('./middlewares/errorHandler');
const { port, frontendUrl } = require('./config/config');
const { connectDb } = require('./config/db');

const app = express();

app.use(helmet());

app.use(
  cors({
    origin: frontendUrl || 'http://localhost:3000',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(express.json({ limit: '1mb' }));

app.get('/', (req, res) => {
  res.send('Event Management & Registration Platform API');
});

app.use('/api/v1', routes);

app.use(errorHandler);

app.listen(port, () => {
  connectDb();
  console.log(`Server running at http://localhost:${port}`);
});