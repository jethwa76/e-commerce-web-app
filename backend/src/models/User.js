const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const addressSchema = new mongoose.Schema({ label: String, line1: String, city: String, state: String, postalCode: String, country: { type: String, default: 'India' }, isDefault: Boolean }, { _id: true });
const userSchema = new mongoose.Schema({ name: { type: String, required: true, trim: true }, email: { type: String, required: true, unique: true, lowercase: true, index: true }, password: { type: String, required: true, select: false }, role: { type: String, enum: ['USER', 'ADMIN'], default: 'USER' }, phone: String, addresses: [addressSchema], wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Product' }], isActive: { type: Boolean, default: true } }, { timestamps: true });
userSchema.pre('save', async function save(next) { if (!this.isModified('password')) return next(); this.password = await bcrypt.hash(this.password, 12); next(); });
userSchema.methods.matchesPassword = function matchesPassword(value) { return bcrypt.compare(value, this.password); };
module.exports = mongoose.model('User', userSchema);
