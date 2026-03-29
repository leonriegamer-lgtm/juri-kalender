const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'data.json');

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Initialize data file if it doesn't exist
if (!fs.existsSync(DATA_FILE)) {
  fs.writeFileSync(DATA_FILE, JSON.stringify({ entries: [] }, null, 2));
}

function readData() {
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}

function writeData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// Get all entries
app.get('/api/entries', (req, res) => {
  const data = readData();
  res.json(data.entries);
});

// Create a new entry
app.post('/api/entries', (req, res) => {
  const { person, date, timeStart, timeEnd, activity, notes } = req.body;
  if (!person || !date || !activity) {
    return res.status(400).json({ error: 'Person, Datum und Aktivität sind Pflichtfelder.' });
  }
  const data = readData();
  const entry = {
    id: Date.now().toString(),
    person,
    date,
    timeStart: timeStart || '',
    timeEnd: timeEnd || '',
    activity,
    notes: notes || '',
    createdAt: new Date().toISOString()
  };
  data.entries.push(entry);
  writeData(data);
  res.status(201).json(entry);
});

// Delete an entry
app.delete('/api/entries/:id', (req, res) => {
  const data = readData();
  data.entries = data.entries.filter(e => e.id !== req.params.id);
  writeData(data);
  res.json({ success: true });
});

// Update an entry
app.put('/api/entries/:id', (req, res) => {
  const data = readData();
  const index = data.entries.findIndex(e => e.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Eintrag nicht gefunden.' });
  data.entries[index] = { ...data.entries[index], ...req.body };
  writeData(data);
  res.json(data.entries[index]);
});

app.listen(PORT, () => {
  console.log(`Juri-Kalender läuft auf http://localhost:${PORT}`);
});
