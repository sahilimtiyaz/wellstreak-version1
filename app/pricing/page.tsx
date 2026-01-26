"use client";

import { Check, Shield } from "lucide-react";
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

  const handlePayment = (planName: string) => {
    setLoading(planName);
    
    // For now, just simulate payment success
    setTimeout(() => {
      alert(`✅ ${planName} plan selected!\nRedirecting to dashboard...`);
      window.location.href = '/dashboard?payment=success';
      setLoading(null);
    }, 1000);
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
          <span className="text-sm">💡 Payment simulation - Real integration ready</span>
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
                onClick={() => handlePayment(plan.name)}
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
                    Processing...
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

        {/* Payment Note */}
        <div className="mt-12 bg-gradient-to-r from-blue-50 to-purple-50 rounded-3xl p-8 border border-blue-200 text-center">
          <Shield className="w-16 h-16 text-blue-500 mx-auto mb-4" />
          <h3 className="text-2xl font-bold text-gray-900 mb-2">Payment Integration Ready</h3>
          <p className="text-gray-700 mb-4">
            This demo simulates payment. Real Razorpay integration can be activated by:
          </p>
          <ol className="text-left max-w-md mx-auto text-gray-700 space-y-2">
            <li>1. Sign up at <strong>razorpay.com</strong></li>
            <li>2. Get API keys from dashboard</li>
            <li>3. Add to Vercel environment variables</li>
            <li>4. Uncomment payment code in page.tsx</li>
          </ol>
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