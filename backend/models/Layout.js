const mongoose = require('mongoose');

const layoutSchema = new mongoose.Schema({
  userId: { type: String, required: true },
  order: { type: [String], default: [] }
});

module.exports = mongoose.model('Layout', layoutSchema);