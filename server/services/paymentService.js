import crypto from 'crypto';
import Razorpay from 'razorpay';
import { env, hasRazorpayConfig } from '../config/env.js';

let razorpayClient = null;
if (hasRazorpayConfig) {
  razorpayClient = new Razorpay({
    key_id: env.razorpayKeyId,
    key_secret: env.razorpayKeySecret,
  });
}

export const createGatewayOrder = async ({ amountInINR, receipt, notes = {} }) => {
  const amountPaise = Math.round(Number(amountInINR) * 100);

  if (razorpayClient) {
    const order = await razorpayClient.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt,
      notes,
    });
    return {
      provider: 'razorpay_test',
      isSimulated: false,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: env.razorpayKeyId,
    };
  }

  // Clearly labeled local development fallback when Razorpay TEST credentials are unavailable
  const simulatedOrderId = `sim_order_${Date.now()}_${Math.random()
    .toString(36)
    .slice(2, 8)}`;

  return {
    provider: 'local_simulation',
    isSimulated: true,
    orderId: simulatedOrderId,
    amount: amountPaise,
    currency: 'INR',
    keyId: 'rzp_test_local_simulation',
  };
};

export const verifyGatewaySignature = ({
  provider,
  orderId,
  paymentId,
  signature,
}) => {
  if (provider === 'local_simulation') {
    // Simulated payments require explicit orderId & paymentId token and are marked isSimulated=true
    return Boolean(
      orderId &&
        orderId.startsWith('sim_order_') &&
        paymentId &&
        paymentId.startsWith('sim_pay_')
    );
  }

  if (!hasRazorpayConfig || !orderId || !paymentId || !signature) {
    return false;
  }

  const expectedSignature = crypto
    .createHmac('sha256', env.razorpayKeySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  return expectedSignature === signature;
};
