require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const Day = require('./models/Day');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI)
.then(() => console.log('MongoDB connected'))
.catch(err => console.error(err));

// Routes

// Get all days
app.get('/api/days', async (req, res) => {
  try {
    const days = await Day.find().sort({ date: 1 });
    res.json(days);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Create or Update a day
app.post('/api/days', async (req, res) => {
  const { date, milkTaken, price } = req.body;

  // Normalize date to start of day to avoid time issues
  const d = new Date(date);
  d.setUTCHours(0, 0, 0, 0);

  try {
    let day = await Day.findOne({ date: d });
    if (day) {
      day.milkTaken = milkTaken !== undefined ? milkTaken : day.milkTaken;
      day.price = price !== undefined ? price : day.price;
      await day.save();
    } else {
      day = new Day({
        date: d,
        milkTaken,
        price
      });
      await day.save();
    }
    res.json(day);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
