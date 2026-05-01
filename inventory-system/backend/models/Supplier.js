/**
 * Supplier Model
 */

const mongoose = require('mongoose');

const supplierSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Supplier name is required'],
    trim: true,
    maxlength: [150, 'Supplier name cannot exceed 150 characters']
  },
  code: {
    type: String,
    unique: true,
    uppercase: true,
    trim: true
  },
  email: {
    type: String,
    lowercase: true,
    trim: true,
    match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email']
  },
  phone: { type: String, trim: true },
  address: {
    street: String,
    city: String,
    state: String,
    country: String,
    zipCode: String
  },
  contactPerson: { type: String, trim: true },
  website: { type: String, trim: true },
  taxId: { type: String, trim: true },
  paymentTerms: {
    type: String,
    enum: ['immediate', 'net15', 'net30', 'net60', 'net90'],
    default: 'net30'
  },
  bankDetails: {
    bankName: String,
    accountNumber: String,
    routingNumber: String
  },
  rating: { type: Number, min: 1, max: 5, default: 3 },
  notes: { type: String },
  isActive: { type: Boolean, default: true },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, {
  timestamps: true,
  toJSON: { virtuals: true }
});

// Auto-generate supplier code
supplierSchema.pre('save', async function(next) {
  if (!this.code) {
    const count = await mongoose.model('Supplier').countDocuments();
    this.code = `SUP${String(count + 1).padStart(4, '0')}`;
  }
  next();
});

supplierSchema.virtual('totalPurchases', {
  ref: 'Purchase',
  localField: '_id',
  foreignField: 'supplier',
  count: true
});

module.exports = mongoose.model('Supplier', supplierSchema);
