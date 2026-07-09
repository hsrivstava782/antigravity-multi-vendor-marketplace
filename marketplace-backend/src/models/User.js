const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { USER_TYPES, SELLER_VERIFICATION_STATUS } = require('../config/constants');

const UserSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true
    },
    password: {
      type: String,
      required: true,
      minlength: 6
    },
    firstName: {
      type: String,
      required: true,
      trim: true
    },
    lastName: {
      type: String,
      required: true,
      trim: true
    },
    phone: {
      type: String,
      trim: true
    },
    profileImage: {
      type: String,
      default: ''
    },
    userType: {
      type: String,
      enum: Object.values(USER_TYPES),
      default: USER_TYPES.BUYER,
      index: true
    },
    sellerProfile: {
      shopName: { type: String, trim: true },
      shopDescription: { type: String, trim: true },
      shopImage: { type: String, default: '' },
      category: { type: String },
      
      verificationStatus: {
        type: String,
        enum: Object.values(SELLER_VERIFICATION_STATUS),
        default: SELLER_VERIFICATION_STATUS.PENDING
      },
      bankAccount: { type: String },
      panNumber: { type: String },
      gstNumber: { type: String },
      
      rating: { type: Number, default: 0, min: 0, max: 5 },
      totalSales: { type: Number, default: 0 },
      reviewCount: { type: Number, default: 0 },
      totalRevenue: { type: Number, default: 0 },
      
      verifiedAt: { type: Date },
      rejectionReason: { type: String }
    },
    addresses: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Address'
      }
    ],
    isActive: {
      type: Boolean,
      default: true
    },
    isEmailVerified: {
      type: Boolean,
      default: false
    },
    lastLogin: {
      type: Date
    },
    passwordResetToken: {
      type: String
    },
    passwordResetExpires: {
      type: Date
    }
  },
  {
    timestamps: true
  }
);

// Hash password before saving
UserSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
  } catch (error) {
    throw error;
  }
});

// Compare password method
UserSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', UserSchema);
