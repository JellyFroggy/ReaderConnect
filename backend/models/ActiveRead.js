const mongoose = require('mongoose');

const activeReadSchema = new mongoose.Schema({
  userId: { type: String, required: true, unique: true }, 
  title: { type: String, default: '' },
  coverImageUrl: { type: String, default: '' },
  currentPage: { type: Number, default: 0 },
  totalPages: { type: Number, default: 1 } 
});

module.exports = mongoose.model('ActiveRead', activeReadSchema);