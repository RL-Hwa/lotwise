// LotWise Express API entry point (placeholder).
// Database connection and routes will be added in later parts.

const express = require('express');

const app = express();
const PORT = process.env.PORT || 5000;

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'LotWise API placeholder is running.' });
});

app.listen(PORT, () => {
  console.log(`LotWise API listening on http://localhost:${PORT}`);
});

module.exports = app;