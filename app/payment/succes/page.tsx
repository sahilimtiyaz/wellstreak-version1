export default function PaymentSuccess() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 to-emerald-50">
      <div className="text-center bg-white p-12 rounded-3xl shadow-2xl max-w-md">
        <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center mx-auto mb-6">
          <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        
        <h1 className="text-4xl font-bold text-gray-900 mb-4">Demo Payment Successful! 🎉</h1>
        <p className="text-gray-600 mb-6">
          In a real scenario, your AI workforce would now be activated.
        </p>
        
        <div className="bg-blue-50 p-6 rounded-xl mb-8">
          <h3 className="font-bold text-gray-900 mb-2">Real integration would:</h3>
          <ul className="text-left text-gray-700 space-y-2">
            <li className="flex items-center">
              <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
              Charge your card via Razorpay
            </li>
            <li className="flex items-center">
              <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
              Activate your subscription
            </li>
            <li className="flex items-center">
              <div className="w-2 h-2 bg-green-500 rounded-full mr-3"></div>
              Send receipt to your email
            </li>
          </ul>
        </div>
        
        <div className="space-y-4">
          <a 
            href="/dashboard" 
            className="block w-full py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-bold text-lg hover:shadow-xl transition"
          >
            Go to Dashboard
          </a>
          <a 
            href="/pricing" 
            className="block w-full py-4 border-2 border-gray-300 text-gray-700 rounded-xl font-bold text-lg hover:bg-gray-50 transition"
          >
            Back to Pricing
          </a>
        </div>
        
        <div className="mt-8 pt-8 border-t">
          <p className="text-gray-500 text-sm">
            Contact wellstreakcare@gmail.com to setup real payments.
          </p>
        </div>
      </div>
    </div>
  );
}