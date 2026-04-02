const mongoose = require('mongoose');

const inventorySchema = new mongoose.Schema({
  userId: { type: String, required: true },
  itemName: { type: String, required: true },
  itemCost: { type: Number, required: true }, 
  imageUrl: { type: String, required: true }, 
  purchasedAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Inventory', inventorySchema);