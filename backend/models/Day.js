const mongoose = require('mongoose');

const daySchema = new mongoose.Schema({
  date: {
    type: Date,
    required: true,
    unique: true
  },
  milkTaken: {
    type: Boolean,
    default: false
  },
  price: {
    type: Number,
    default: 0
  }
});

module.exports = mongoose.model('Day', daySchema);
