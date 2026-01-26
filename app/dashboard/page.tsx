"use client";

import { Shield, Users, BarChart, Activity, Lock, Globe } from "lucide-react";
import { useState } from "react";

export default function Dashboard() {
  const [securityScore] = useState(98);
  const [activeStaff] = useState(24);
  const [revenue] = useState("$42.8K");
  const [systemHealth] = useState(100);

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
      {/* Security Banner */}
      <div className="bg-gradient-to-r from-green-600 to-emerald-600 text-white p-4 text-center font-bold">
        🔒 SECURE CONNECTION ESTABLISHED • ENCRYPTED CHANNEL ACTIVE
      </div>

      {/* Navigation */}
      <nav className="bg-white/80 backdrop-blur-lg border-b p-6">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl flex items-center justify-center">
              <Shield className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">WellStreak AI</h1>
              <p className="text-sm text-gray-600">Military-Grade AI Workforce</p>
            </div>
          </div>

          <div className="flex items-center space-x-6">
            <button className="flex items-center space-x-2 px-4 py-2 bg-gray-100 rounded-lg hover:bg-gray-200">
              <Globe className="w-4 h-4" />
              <span>Global</span>
            </button>
            <button className="px-6 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg font-medium hover:shadow-lg">
              Deploy AI Staff
            </button>
          </div>
        </div>
      </nav>

      {/* Main Dashboard */}
      <main className="max-w-7xl mx-auto p-6">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-2xl shadow-lg border-l-4 border-green-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Security Score</p>
                <p className="text-3xl font-bold text-gray-900">{securityScore}/100</p>
              </div>
              <Shield className="w-10 h-10 text-green-500" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-lg border-l-4 border-blue-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Active AI Staff</p>
                <p className="text-3xl font-bold text-gray-900">{activeStaff}</p>
              </div>
              <Users className="w-10 h-10 text-blue-500" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-lg border-l-4 border-purple-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Monthly Revenue</p>
                <p className="text-3xl font-bold text-gray-900">{revenue}</p>
              </div>
              <BarChart className="w-10 h-10 text-purple-500" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-lg border-l-4 border-emerald-500">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">System Health</p>
                <p className="text-3xl font-bold text-gray-900">{systemHealth}%</p>
              </div>
              <Activity className="w-10 h-10 text-emerald-500" />
            </div>
          </div>
        </div>

        {/* AI Staff Management */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <h2 className="text-2xl font-bold mb-6">🤖 AI Workforce Management</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {["Sales AI", "Support AI", "HR AI", "Marketing AI", "Operations AI", "Custom AI"].map((role, index) => (
              <div key={index} className="border rounded-xl p-4 hover:bg-gray-50 cursor-pointer">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold">{role}</h3>
                    <p className="text-sm text-gray-600">Active • 24/7</p>
                  </div>
                  <div className={`w-3 h-3 rounded-full ${index < 2 ? "bg-green-500" : "bg-yellow-500"}`}></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Security Panel */}
        <div className="bg-gradient-to-r from-gray-900 to-black text-white rounded-2xl p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold">🛡️ Security Command Center</h2>
            <div className="flex items-center space-x-2">
              <Lock className="w-5 h-5" />
              <span className="font-bold">LIVE MONITORING</span>
            </div>
          </div>
          
          <div className="space-y-3">
            {[
              "✅ All systems encrypted with AES-256",
              "✅ DDoS protection active",
              "✅ Zero-trust architecture enabled",
              "✅ Real-time threat detection running",
              "✅ Automated security patches applied",
              "✅ Multi-factor authentication ready"
            ].map((item, index) => (
              <div key={index} className="flex items-center space-x-3 p-3 bg-white/5 rounded-lg">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span>{item}</span>
              </div>
            ))}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-12 p-6 border-t text-center text-gray-600">
        <p>© 2024 WellStreak AI • Military-Grade Security • 99.9% Uptime</p>
        <p className="text-sm mt-2">This is a secure environment. All activities are monitored.</p>
      </footer>
    </div>
  );
}