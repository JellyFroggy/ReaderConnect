const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, unique: true },
  schoolEmail: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  points: { type: Number, default: 0 },
  unlockedDecor: [{ type: String }] 
}, { timestamps: true });

module.exports = mongoose.model('User', userSchema);