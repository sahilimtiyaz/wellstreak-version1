import Razorpay from 'razorpay';

export const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID!,
  key_secret: process.env.RAZORPAY_KEY_SECRET!
});

// Test credentials (remove in production)
export const testRazorpay = new Razorpay({
  key_id: 'rzp_test_xxxxxxxxxxxx',
  key_secret: 'xxxxxxxxxxxxxxxxxxxx'
});