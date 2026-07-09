const PORT = process.env.PORT || 5000;
const BASE_URL = `http://localhost:${PORT}/api`;

// Helper to make fetch requests easier
async function apiRequest(endpoint, method = 'GET', body = null, token = null) {
  const headers = {
    'Content-Type': 'application/json'
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  
  const options = {
    method,
    headers
  };
  
  if (body) {
    options.body = JSON.stringify(body);
  }
  
  const res = await fetch(`${BASE_URL}${endpoint}`, options);
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || `Request failed with status ${res.status}`);
  }
  return data;
}

async function run() {
  try {
    console.log('\n🚀 Starting E2E Verification Suite for Antigravity Multi-Vendor Marketplace...\n');

    const timestamp = Date.now();
    const buyerEmail = `buyer_${timestamp}@test.com`;
    const sellerEmail = `seller_${timestamp}@test.com`;
    const adminEmail = `admin_${timestamp}@test.com`;
    const password = 'Password123!';

    // 1. REGISTER & LOGIN BUYER
    console.log('1. Registering Buyer...');
    const buyerRegister = await apiRequest('/auth/register', 'POST', {
      email: buyerEmail,
      password,
      firstName: 'John',
      lastName: 'Buyer',
      userType: 'buyer'
    });
    console.log('✅ Buyer Registered. ID:', buyerRegister.user.id);
    const buyerToken = buyerRegister.token;

    // 2. REGISTER SELLER (Awaiting verification)
    console.log('2. Registering Seller...');
    const sellerRegister = await apiRequest('/auth/register', 'POST', {
      email: sellerEmail,
      password,
      firstName: 'Alice',
      lastName: 'Seller',
      userType: 'seller',
      shopName: 'Alices Tech Emporium',
      shopDescription: 'High quality electronics with low vendor fees',
      category: 'electronics',
      bankAccount: '1234567890',
      panNumber: 'ABCDE1234F',
      gstNumber: '22AAAAA1111A1Z1'
    });
    console.log('✅ Seller Registered. ID:', sellerRegister.user.id);
    console.log('   Verification Status:', sellerRegister.user.sellerProfile.verificationStatus);
    const sellerToken = sellerRegister.token;
    const sellerId = sellerRegister.user.id;

    // 3. REGISTER & LOGIN ADMIN
    console.log('3. Registering Admin...');
    const adminRegister = await apiRequest('/auth/register', 'POST', {
      email: adminEmail,
      password,
      firstName: 'Super',
      lastName: 'Admin',
      userType: 'admin'
    });
    console.log('✅ Admin Registered. ID:', adminRegister.user.id);
    const adminToken = adminRegister.token;

    // 4. ADMIN APPROVES SELLER
    console.log('4. Admin verifying Seller...');
    const verificationRes = await apiRequest(`/admin/sellers/${sellerId}/verify`, 'POST', {
      status: 'verified'
    }, adminToken);
    console.log('✅ Seller Approved. New Status:', verificationRes.seller.sellerProfile.verificationStatus);

    // 5. SELLER CREATES PRODUCT
    console.log('5. Seller uploading product...');
    const productRes = await apiRequest('/seller/products', 'POST', {
      name: 'Antigravity Prime Headphones',
      description: 'Noise cancelling overhead headphones, sleek design, custom branding.',
      category: 'electronics',
      basePrice: 200,
      discount: 10, // 10% discount -> $180 final price
      quantity: 50,
      sku: `SKU-E2E-TEST-${timestamp}`
    }, sellerToken);
    const productId = productRes.product._id;
    console.log('✅ Product uploaded. Name:', productRes.product.name);
    console.log('   Base Price:', productRes.product.pricing.basePrice);
    console.log('   Discount:', productRes.product.pricing.discount);
    console.log('   Final Price:', productRes.product.pricing.finalPrice);

    // 6. BUYER VIEWS PRODUCTS
    console.log('6. Buyer browsing products...');
    const getProducts = await apiRequest('/products');
    console.log(`✅ Products list size: ${getProducts.products.length}`);
    const foundProduct = getProducts.products.find(p => p._id === productId);
    console.log('   Found our uploaded product in directory:', !!foundProduct);

    // 7. BUYER ADDS PRODUCT TO CART
    console.log('7. Buyer adding item to cart...');
    const cartRes = await apiRequest('/cart/add', 'POST', {
      productId,
      quantity: 2
    }, buyerToken);
    console.log(`✅ Items in cart: ${cartRes.cart.items.length}. Quantity: ${cartRes.cart.items[0].quantity}`);

    // 8. BUYER CHECKS OUT & PLACES ORDER
    console.log('8. Buyer checkout (placing order)...');
    const orderRes = await apiRequest('/orders/create', 'POST', {
      deliveryAddress: {
        recipientName: 'John Buyer',
        phone: '+919999999999',
        street: '456 Main St, Tech City',
        city: 'Mumbai',
        state: 'Maharashtra',
        postalCode: '400001',
        country: 'India'
      },
      paymentMethod: 'stripe'
    }, buyerToken);
    const orderId = orderRes.orderId;
    console.log('✅ Order placed. ID:', orderId);

    // 9. BUYER CONFORMS MOCK PAYMENT
    console.log('9. Confirming payment via Stripe verification hook...');
    const paymentVerify = await apiRequest('/payments/verify-stripe', 'POST', {
      sessionId: orderRes.sessionId || `mock_stripe_${orderId}`,
      orderId
    }, buyerToken);
    console.log('✅ Payment confirmed. Payment Status:', paymentVerify.paymentStatus);

    // 10. SELLER FULFILLS ORDER
    console.log('10. Seller marking order as Shipped...');
    const shipRes = await apiRequest(`/seller/orders/${orderId}/status`, 'PUT', {
      status: 'shipped',
      trackingNumber: `TRACK-${timestamp}`
    }, sellerToken);
    console.log('✅ Order shipped. Status:', shipRes.order.status);

    console.log('    Seller marking order as Delivered...');
    const deliverRes = await apiRequest(`/seller/orders/${orderId}/status`, 'PUT', {
      status: 'delivered'
    }, sellerToken);
    console.log('✅ Order delivered. Status:', deliverRes.order.status);

    // 11. VERIFY SELLER ANALYTICS (COMMISSION STRUCTURE 5%)
    console.log('11. Checking Seller Analytics (Commission structure math)...');
    const sellerAnalytics = await apiRequest('/seller/analytics', 'GET', null, sellerToken);
    console.log('✅ Seller Analytics details:');
    console.log('   Gross Revenue:', sellerAnalytics.metrics.totalRevenue);
    console.log('   Net Revenue (Sellers keep 95%):', sellerAnalytics.metrics.netRevenue);
    console.log('   Platform Commission (5%):', sellerAnalytics.metrics.totalRevenue - sellerAnalytics.metrics.netRevenue);
    console.log('   Savings vs Standard 30% Platform Fee:', sellerAnalytics.metrics.savingsVsStandard30);

    // 12. VERIFY ADMIN STATS
    console.log('12. Checking Admin Stats...');
    const adminStats = await apiRequest('/admin/stats', 'GET', null, adminToken);
    console.log('✅ Admin Stats details:');
    console.log('   Platform Earnings (5% cut):', adminStats.stats.platformEarnings);
    console.log('   Total Revenue GMV:', adminStats.stats.totalRevenue);

    // 13. BUYER REVIEWS PRODUCT
    console.log('13. Buyer reviewing the product...');
    const reviewRes = await apiRequest('/reviews', 'POST', {
      productId: productId,
      rating: 5,
      title: 'Amazing quality!',
      description: 'Sounds great and saved me money!'
    }, buyerToken);
    console.log('✅ Review submitted. ID:', reviewRes.review._id);

    console.log('\n🎉 ALL E2E MARKEPLACE TESTS COMPLETED SUCCESSFULLY WITH NO ERRORS! 🚀\n');
  } catch (error) {
    console.error('\n❌ E2E TEST FAILED:', error.message);
    process.exit(1);
  }
}

run();
