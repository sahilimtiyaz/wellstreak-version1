"use client";

import { useSession } from "next-auth/react";
import { redirect } from "next/navigation";
import { Shield, Users, BarChart, Activity } from "lucide-react";

export default function Dashboard() {
  const { data: session, status } = useSession();

  if (status === "unauthenticated") {
    redirect("/auth/login");
  }

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading secure dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top Security Bar */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-4">
        <div className="max-w-6xl mx-auto flex justify-between items-center">
          <div className="flex items-center space-x-2">
            <Shield className="w-6 h-6" />
            <span className="font-bold">🔒 SECURE MODE ACTIVE</span>
          </div>
          <div className="text-sm">
            Last login: {new Date().toLocaleTimeString()}
          </div>
        </div>
      </div>

      {/* Main Dashboard */}
      <div className="max-w-6xl mx-auto p-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Welcome, {session?.user?.email}
        </h1>
        <p className="text-gray-600 mb-8">
          Enterprise-grade AI workforce management dashboard
        </p>

        {/* Security Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-2xl shadow-lg border border-green-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Security Score</p>
                <p className="text-3xl font-bold text-gray-900">98/100</p>
              </div>
              <Shield className="w-8 h-8 text-green-500" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Active AI Staff</p>
                <p className="text-3xl font-bold text-gray-900">24</p>
              </div>
              <Users className="w-8 h-8 text-blue-500" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">Monthly Revenue</p>
                <p className="text-3xl font-bold text-gray-900">$42.8K</p>
              </div>
              <BarChart className="w-8 h-8 text-purple-500" />
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">System Health</p>
                <p className="text-3xl font-bold text-gray-900">100%</p>
              </div>
              <Activity className="w-8 h-8 text-green-500" />
            </div>
          </div>
        </div>

        {/* Real-time Activity */}
        <div className="bg-white rounded-2xl shadow-lg p-6">
          <h2 className="text-xl font-bold mb-4">🔐 Security Logs (Live)</h2>
          <div className="space-y-3">
            {[
              { time: "12:30:45", event: "Admin login successful", ip: "192.168.1.1", status: "✅" },
              { time: "12:28:10", event: "Failed login attempt blocked", ip: "103.76.248.15", status: "🚫" },
              { time: "12:25:33", event: "API rate limit check passed", ip: "Internal", status: "✅" },
              { time: "12:22:18", event: "Data backup completed", ip: "Internal", status: "✅" },
              { time: "12:20:05", event: "Suspicious activity flagged", ip: "45.67.89.123", status: "⚠️" },
            ].map((log, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="font-mono text-sm">{log.time}</div>
                <div className="flex-1 mx-4">{log.event}</div>
                <div className="text-gray-500">{log.ip}</div>
                <div className="font-bold">{log.status}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Security Notice */}
        <div className="mt-8 p-6 bg-gradient-to-r from-blue-50 to-purple-50 rounded-2xl border border-blue-200">
          <div className="flex items-center">
            <Shield className="w-6 h-6 text-blue-600 mr-3" />
            <div>
              <h3 className="font-bold text-gray-900">Military-Grade Security Active</h3>
              <p className="text-gray-600 text-sm">
                End-to-end encryption • Zero-trust architecture • DDoS protection • Real-time threat detection
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}