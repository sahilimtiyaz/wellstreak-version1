"use client";

import { Check, Shield, Zap, Globe, Users, BarChart } from "lucide-react";
import { useState } from "react";

const plans = [
  {
    name: "Starter",
    price: "₹1,999",
    period: "per month",
    description: "Perfect for small teams",
    features: [
      "1 AI Staff (Sales/Support)",
      "1000 messages/month",
      "Basic training",
      "Email support",
      "7-day data retention"
    ],
    buttonText: "Start 7-Day Trial",
    popular: false,
    color: "blue"
  },
  {
    name: "Growth",
    price: "₹12,999",
    period: "per month",
    description: "Most popular for scaling",
    features: [
      "5 AI Staff",
      "Unlimited messages",
      "Advanced training",
      "Priority support",
      "CRM integrations",
      "30-day data retention",
      "Basic analytics"
    ],
    buttonText: "Get Started",
    popular: true,
    color: "purple"
  },
  {
    name: "Enterprise",
    price: "₹29,990",
    period: "per month",
    description: "Maximum power & control",
    features: [
      "Unlimited AI Staff",
      "Unlimited messages",
      "Custom AI training",
      "24/7 phone support",
      "All integrations",
      "1-year data retention",
      "Advanced analytics",
      "SLA guarantee",
      "Custom development"
    ],
    buttonText: "Contact Sales",
    popular: false,
    color: "orange"
  }
];

export default function Pricing() {
  const [loading, setLoading] = useState<string | null>(null);

  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => {
        console.error('Failed to load Razorpay script');
        resolve(false);
      };
      document.body.appendChild(script);
    });
  };

  const handlePayment = async (planName: string, amount: number) => {
    setLoading(planName);
    
    try {
      // Load Razorpay script
      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded) {
        alert('Payment system loading failed. Please refresh and try again.');
        setLoading(null);
        return;
      }

      // Razorpay TEST credentials (public test key)
      const razorpayKey = 'rzp_test_nK5dLbSq9u7QjO'; // Razorpay's public test key
      
      const options = {
        key: razorpayKey,
        amount: amount * 100, // Convert to paise
        currency: 'INR',
        name: 'WellStreak AI',
        description: `${planName} Plan - Test Payment`,
        image: 'https://wellstreak-version1.vercel.app/icon.png', // Your logo
        handler: function(response: any) {
          alert(`✅ Payment Successful!\nPayment ID: ${response.razorpay_payment_id}\nRedirecting to dashboard...`);
          window.location.href = '/dashboard?payment=success';
        },
        prefill: {
          name: 'Test Customer',
          email: 'test@wellstreak.ai',
          contact: '9999999999'
        },
        notes: {
          plan: planName,
          note: 'This is a test payment'
        },
        theme: {
          color: '#4F46E5'
        },
        modal: {
          ondismiss: function() {
            setLoading(null);
            console.log('Payment modal closed');
          }
        }
      };

      // @ts-ignore - Razorpay is loaded globally
      const rzp = new window.Razorpay(options);
      rzp.open();
      
    } catch (error) {
      console.error('Payment error:', error);
      alert('❌ Payment failed. Error: ' + error);
      setLoading(null);
    }
  };

  const getPlanAmount = (planName: string) => {
    switch(planName) {
      case 'Starter': return 1999;
      case 'Growth': return 12999;
      case 'Enterprise': return 29990;
      default: return 0;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-gray-50 to-white">
      {/* Hero */}
      <div className="text-center py-16 px-6 bg-gradient-to-r from-blue-600 to-purple-600 text-white">
        <h1 className="text-5xl font-bold mb-4">Simple, Transparent Pricing</h1>
        <p className="text-xl opacity-90">Start free. Upgrade as you grow. No hidden fees.</p>
        <div className="mt-6 inline-flex items-center space-x-2 bg-white/20 px-4 py-2 rounded-full">
          <Zap className="w-4 h-4" />
          <span className="text-sm">💳 Use Test Card: 4111 1111 1111 1111 | CVV: Any | OTP: 1111</span>
        </div>
      </div>

      {/* Pricing Cards */}
      <div className="max-w-7xl mx-auto px-6 py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {plans.map((plan, index) => (
            <div 
              key={index} 
              className={`relative rounded-3xl p-8 border-2 ${plan.popular ? 'border-purple-500 shadow-2xl transform md:scale-105' : 'border-gray-200'}`}
            >
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                  <span className="bg-gradient-to-r from-purple-500 to-pink-500 text-white px-6 py-2 rounded-full text-sm font-bold">
                    MOST POPULAR
                  </span>
                </div>
              )}

              <div className="text-center mb-8">
                <h3 className="text-2xl font-bold text-gray-900 mb-2">{plan.name}</h3>
                <div className="flex items-end justify-center mb-2">
                  <span className="text-5xl font-bold text-gray-900">{plan.price}</span>
                  <span className="text-gray-600 ml-2">{plan.period}</span>
                </div>
                <p className="text-gray-600">{plan.description}</p>
              </div>

              <div className="mb-8">
                <ul className="space-y-4">
                  {plan.features.map((feature, idx) => (
                    <li key={idx} className="flex items-center">
                      <Check className="w-5 h-5 text-green-500 mr-3 flex-shrink-0" />
                      <span className="text-gray-700">{feature}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                onClick={() => handlePayment(plan.name, getPlanAmount(plan.name))}
                disabled={loading === plan.name}
                className={`w-full py-4 rounded-xl font-bold text-lg transition-all ${
                  plan.popular 
                    ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white hover:shadow-2xl' 
                    : plan.color === 'blue'
                    ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white hover:shadow-xl'
                    : 'bg-gradient-to-r from-orange-600 to-red-600 text-white hover:shadow-xl'
                } disabled:opacity-50`}
              >
                {loading === plan.name ? (
                  <div className="flex items-center justify-center">
                    <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin mr-3"></div>
                    Opening Payment...
                  </div>
                ) : (
                  plan.buttonText
                )}
              </button>

              {plan.popular && (
                <div className="mt-4 text-center">
                  <p className="text-sm text-gray-600">✅ 14-day money-back guarantee</p>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Test Payment Instructions */}
        <div className="mt-12 bg-gradient-to-r from-blue-50 to-purple-50 rounded-3xl p-8 border border-blue-200">
          <h3 className="text-2xl font-bold text-gray-900 mb-4 text-center">💳 Test Payment Instructions</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center p-4">
              <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <span className="text-2xl">💳</span>
              </div>
              <h4 className="font-bold mb-1">Test Card Number</h4>
              <p className="text-gray-700 font-mono">4111 1111 1111 1111</p>
            </div>
            <div className="text-center p-4">
              <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <span className="text-2xl">🔢</span>
              </div>
              <h4 className="font-bold mb-1">CVV & Expiry</h4>
              <p className="text-gray-700">Any 3-digit CVV<br />Any future date</p>
            </div>
            <div className="text-center p-4">
              <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-3">
                <span className="text-2xl">✅</span>
              </div>
              <h4 className="font-bold mb-1">OTP for Success</h4>
              <p className="text-gray-700 font-mono">1111</p>
            </div>
          </div>
          <p className="text-center text-gray-600 mt-4 text-sm">
            This uses Razorpay's <strong>Test Mode</strong>. No real money is charged.
          </p>
        </div>

        {/* Enterprise Contact */}
        <div className="mt-16 text-center">
          <div className="bg-gradient-to-r from-gray-900 to-black text-white rounded-3xl p-12">
            <Shield className="w-16 h-16 mx-auto mb-6 text-blue-400" />
            <h2 className="text-3xl font-bold mb-4">Need Custom Enterprise Solution?</h2>
            <p className="text-gray-300 text-xl mb-8 max-w-3xl mx-auto">
              We offer fully customized AI workforce solutions with dedicated support, 
              custom integrations, and enterprise-grade security.
            </p>
            <a 
              href="mailto:wellstreakcare@gmail.com" 
              className="inline-block px-8 py-4 bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-xl font-bold text-lg hover:shadow-2xl transition"
            >
              Contact Enterprise Sales
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}