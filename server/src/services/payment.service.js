const crypto = require('crypto');
const env = require('../config/env');

/**
 * Payment provider abstraction. 'mock' simulates the gateway for development
 * and demos (clearly labeled in the UI); 'razorpay' is the real Indian
 * payment gateway. Card/banking credentials are NEVER stored — only order
 * ids, transaction references and status.
 */
function activeProvider() {
  return env.PAYMENT_PROVIDER === 'razorpay' && env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET
    ? 'razorpay'
    : 'mock';
}

let rzClient = null;
function razorpayClient() {
  if (!rzClient) {
    const Razorpay = require('razorpay');
    rzClient = new Razorpay({ key_id: env.RAZORPAY_KEY_ID, key_secret: env.RAZORPAY_KEY_SECRET });
  }
  return rzClient;
}

async function createOrder({ amount, receipt, notes = {} }) {
  const provider = activeProvider();
  if (provider === 'razorpay') {
    const order = await razorpayClient().orders.create({
      amount: Math.round(amount * 100), // paise
      currency: 'INR',
      receipt,
      notes,
    });
    return { provider, orderId: order.id, amount, keyId: env.RAZORPAY_KEY_ID };
  }
  return {
    provider: 'mock',
    orderId: `mock_${crypto.randomBytes(9).toString('hex')}`,
    amount,
    keyId: null,
  };
}

// Razorpay checkout signature verification: HMAC-SHA256(order_id|payment_id, secret)
function verifySignature({ orderId, paymentId, signature }) {
  const expected = crypto
    .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  return expected === signature;
}

module.exports = { activeProvider, createOrder, verifySignature };
