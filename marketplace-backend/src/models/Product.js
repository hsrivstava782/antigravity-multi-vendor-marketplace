const mongoose = require('mongoose');
const { PRODUCT_STATUS } = require('../config/constants');

const ProductSchema = new mongoose.Schema(
  {
    seller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true
    },
    name: {
      type: String,
      required: true,
      trim: true,
      index: true
    },
    description: {
      type: String,
      trim: true
    },
    category: {
      type: String,
      required: true,
      index: true
    },
    subcategory: {
      type: String
    },
    brand: {
      type: String,
      trim: true
    },
    pricing: {
      basePrice: {
        type: Number,
        required: true,
        min: 0
      },
      discount: {
        type: Number,
        default: 0,
        min: 0,
        max: 100
      },
      finalPrice: {
        type: Number,
        required: true
      }
    },
    inventory: {
      quantity: {
        type: Number,
        required: true,
        min: 0
      },
      sku: {
        type: String,
        required: true,
        unique: true,
        index: true
      },
      reorderLevel: {
        type: Number,
        default: 10
      }
    },
    images: [
      {
        type: String // Cloudinary URLs
      }
    ],
    videos: [
      {
        type: String
      }
    ],
    specifications: {
      type: mongoose.Schema.Types.Mixed, // Dynamic category-specific fields
      default: {}
    },
    weight: {
      type: String
    },
    dimensions: {
      type: String
    },
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    reviewCount: {
      type: Number,
      default: 0
    },
    reviews: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Review'
      }
    ],
    status: {
      type: String,
      enum: Object.values(PRODUCT_STATUS),
      default: PRODUCT_STATUS.ACTIVE,
      index: true
    },
    keywords: [
      {
        type: String
      }
    ],
    slug: {
      type: String,
      unique: true,
      index: true
    },
    viewCount: {
      type: Number,
      default: 0
    },
    clickCount: {
      type: Number,
      default: 0
    }
  },
  {
    timestamps: true
  }
);

// Indexes for text search
ProductSchema.index({ name: 'text', description: 'text', brand: 'text' });

// Pre-save hook to calculate finalPrice and create slug
ProductSchema.pre('validate', function () {
  // Calculate final price
  if (this.pricing && this.pricing.basePrice !== undefined) {
    const discount = this.pricing.discount || 0;
    this.pricing.finalPrice = Math.round(this.pricing.basePrice * (1 - discount / 100) * 100) / 100;
  }
  
  // Create slug from name
  if (this.isModified('name') || !this.slug) {
    this.slug = this.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') + '-' + Math.floor(1000 + Math.random() * 9000);
  }
});

module.exports = mongoose.model('Product', ProductSchema);
