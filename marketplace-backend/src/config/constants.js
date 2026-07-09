module.exports = {
  USER_TYPES: {
    BUYER: 'buyer',
    SELLER: 'seller',
    ADMIN: 'admin'
  },
  SELLER_VERIFICATION_STATUS: {
    PENDING: 'pending',
    VERIFIED: 'verified',
    REJECTED: 'rejected'
  },
  PRODUCT_STATUS: {
    ACTIVE: 'active',
    INACTIVE: 'inactive',
    ARCHIVED: 'archived'
  },
  PRODUCT_CATEGORIES: [
    'electronics',
    'fashion',
    'home',
    'beauty',
    'sports',
    'books',
    'other'
  ],
  ORDER_STATUS: {
    PENDING: 'pending',
    CONFIRMED: 'confirmed',
    SHIPPED: 'shipped',
    DELIVERED: 'delivered',
    CANCELLED: 'cancelled'
  },
  PAYMENT_STATUS: {
    PENDING: 'pending',
    COMPLETED: 'completed',
    FAILED: 'failed',
    REFUNDED: 'refunded'
  },
  PAYMENT_METHODS: {
    STRIPE: 'stripe',
    RAZORPAY: 'razorpay'
  },
  ADDRESS_LABELS: {
    HOME: 'home',
    WORK: 'work',
    OTHER: 'other'
  },
  NOTIFICATION_TYPES: {
    ORDER: 'order',
    PRODUCT: 'product',
    PROMOTION: 'promotion',
    SYSTEM: 'system'
  },
  SELLER_COMMISSION_PERCENT: 5 // Target 5% commission structure
};
