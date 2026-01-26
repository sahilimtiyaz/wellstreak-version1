import Image from 'next/image';

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-purple-50">
      {/* Navigation */}
      <nav className="flex items-center justify-between p-6">
        <div className="flex items-center space-x-2">
          <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
            <span className="text-white font-bold text-xl">⚡</span>
          </div>
          <a href="/pricing" className="text-gray-700 hover:text-blue-600 font-medium">Pricing</a>
          <span className="text-2xl font-bold text-gray-900">WellStreak</span>
        </div>
        
        <div className="flex space-x-6">
          <a href="#" className="text-gray-700 hover:text-blue-600 font-medium">Home</a>
          <a href="#" className="text-gray-700 hover:text-blue-600 font-medium">Features</a>
          <a href="#" className="text-gray-700 hover:text-blue-600 font-medium">Pricing</a>
          <a href="#" className="text-gray-700 hover:text-blue-600 font-medium">About</a>
        </div>
        
        <button className="px-6 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition">
          Get Started
        </button>
      </nav>

      {/* Hero Section */}
      <main className="max-w-6xl mx-auto px-6 py-20 text-center">
        <h1 className="text-5xl md:text-7xl font-bold text-gray-900 mb-6">
          AI Workforce That
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-purple-600"> Works 24/7</span>
        </h1>
        
        <p className="text-xl text-gray-600 mb-10 max-w-3xl mx-auto">
          Deploy AI employees for sales, support, and operations. 
          No hiring. No training. Just results.
        </p>
        
        <div className="flex flex-col md:flex-row justify-center space-y-4 md:space-y-0 md:space-x-6">
          <button className="px-8 py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-bold text-lg hover:shadow-xl transition shadow-lg">
            Start Free Trial
          </button>
          <a href="/dashboard" className="px-8 py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-bold text-lg hover:shadow-xl transition shadow-lg inline-block text-center">
  Enter Dashboard
</a>
        </div>

        {/* Logo Showcase */}
        <div className="mt-20">
          <h2 className="text-2xl font-semibold text-gray-700 mb-8">Trusted by forward-thinking businesses</h2>
          <div className="flex flex-wrap justify-center gap-8">
            {['Tech', 'Real Estate', 'E-commerce', 'Healthcare', 'Education'].map((industry) => (
              <div key={industry} className="bg-white p-6 rounded-2xl shadow-lg hover:shadow-xl transition">
                <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-blue-100 to-purple-100 rounded-full flex items-center justify-center">
                  <span className="text-2xl">🚀</span>
                </div>
                <p className="font-semibold text-gray-800">{industry}</p>
              </div>
            ))}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-20 p-8 border-t border-gray-200 text-center text-gray-600">
        <p>© 2024 WellStreak AI. All rights reserved.</p>
        <p className="mt-2 text-sm">AI-powered workforce automation platform</p>
      </footer>
    </div>
  );
}