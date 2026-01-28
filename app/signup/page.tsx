"use client"

import { useState } from 'react'
import { Mail, Lock, User, Building, ArrowRight } from 'lucide-react'
import Link from 'next/link'

export default function Signup() {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    company: ''
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    // Signup logic
    console.log('Signup:', form)
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 to-black">
      <div className="bg-white/10 backdrop-blur-xl p-10 rounded-3xl border border-white/20 shadow-2xl w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-r from-blue-500 to-purple-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <Mail className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-white">Start Your Free Trial</h1>
          <p className="text-gray-300 mt-2">7 days free • No credit card required</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="flex items-center text-gray-300 mb-2">
              <User className="w-4 h-4 mr-2" />
              Full Name
            </label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm({...form, name: e.target.value})}
              className="w-full p-4 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-blue-500"
              placeholder="John Doe"
              required
            />
          </div>

          <div>
            <label className="flex items-center text-gray-300 mb-2">
              <Mail className="w-4 h-4 mr-2" />
              Business Email
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({...form, email: e.target.value})}
              className="w-full p-4 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-blue-500"
              placeholder="ceo@company.com"
              required
            />
          </div>

          <div>
            <label className="flex items-center text-gray-300 mb-2">
              <Building className="w-4 h-4 mr-2" />
              Company Name
            </label>
            <input
              type="text"
              value={form.company}
              onChange={(e) => setForm({...form, company: e.target.value})}
              className="w-full p-4 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-blue-500"
              placeholder="My Business Pvt Ltd"
            />
          </div>

          <div>
            <label className="flex items-center text-gray-300 mb-2">
              <Lock className="w-4 h-4 mr-2" />
              Password
            </label>
            <input
              type="password"
              value={form.password}
              onChange={(e) => setForm({...form, password: e.target.value})}
              className="w-full p-4 bg-white/5 border border-white/10 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-blue-500"
              placeholder="Create secure password"
              required
            />
          </div>

          <button
            type="submit"
            className="w-full py-4 bg-gradient-to-r from-blue-600 to-purple-600 text-white font-bold rounded-xl hover:shadow-2xl flex items-center justify-center"
          >
            Start Free Trial <ArrowRight className="ml-2 w-5 h-5" />
          </button>
        </form>

        <div className="mt-8 pt-8 border-t border-white/10 text-center">
          <p className="text-gray-400">
            Already have an account?{' '}
            <Link href="/login" className="text-blue-400 hover:underline">Login</Link>
          </p>
          <p className="text-gray-500 text-sm mt-4">
            By signing up, you agree to our{' '}
            <Link href="/legal/terms" className="text-gray-400 hover:underline">Terms</Link> and{' '}
            <Link href="/legal/privacy" className="text-gray-400 hover:underline">Privacy Policy</Link>
          </p>
        </div>
      </div>
    </div>
  )
}