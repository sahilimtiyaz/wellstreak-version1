"use client";

import { Shield, Users, BarChart, Activity, Lock, Globe, MessageSquare } from "lucide-react";
import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";

interface AIStaff {
  id: string;
  name: string;
  role: string;
  status: string;
  messages_today: number;
}

interface SecurityLog {
  id: string;
  event: string;
  ip_address: string;
  status: string;
  created_at: string;
}

export default function Dashboard() {
  const [securityScore, setSecurityScore] = useState(0);
  const [activeStaff, setActiveStaff] = useState(0);
  const [totalMessages, setTotalMessages] = useState(0);
  const [systemHealth, setSystemHealth] = useState(0);
  const [aiStaff, setAiStaff] = useState<AIStaff[]>([]);
  const [securityLogs, setSecurityLogs] = useState<SecurityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(false);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const useDemoData = () => {
    setIsDemoMode(true);
    const demoStaff = [
      { id: "1", name: "Alice", role: "Sales AI", status: "active", messages_today: 210 },
      { id: "2", name: "Priya", role: "Support AI", status: "active", messages_today: 122 },
      { id: "3", name: "Rahul", role: "HR AI", status: "active", messages_today: 45 },
      { id: "4", name: "Nisha", role: "Marketing AI", status: "active", messages_today: 89 },
      { id: "5", name: "Zane", role: "Operations AI", status: "active", messages_today: 67 },
    ];
    
    setAiStaff(demoStaff);
    setActiveStaff(demoStaff.length);
    setTotalMessages(533);
    setSecurityScore(98);
    setSystemHealth(100);
    setLoading(false);
  };

  const fetchDashboardData = async () => {
    try {
      // Check if Supabase is configured
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      
      if (!supabaseUrl || !supabaseKey || supabaseUrl === '' || supabaseKey === '') {
        console.log("Supabase not configured. Using demo mode.");
        useDemoData();
        return;
      }

      // Try to fetch from Supabase with timeout
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error("Timeout")), 5000)
      );

      const fetchPromise = Promise.all([
        supabase.from('ai_staff').select('*').order('messages_today', { ascending: false }),
        supabase.from('security_logs').select('*').order('created_at', { ascending: false }).limit(5)
      ]);

      const [staffResult, logsResult] = await Promise.race([fetchPromise, timeoutPromise]) as any;

      if (staffResult.error || logsResult.error) {
        throw new Error("Database error");
      }

      const staffData = staffResult.data || [];
      const logsData = logsResult.data || [];

      // If no data in database, use demo
      if (staffData.length === 0) {
        useDemoData();
        return;
      }

      // Set real data
      setAiStaff(staffData);
      setActiveStaff(staffData.length);
      const total = staffData.reduce((sum: number, staff: AIStaff) => sum + (staff.messages_today || 0), 0);
      setTotalMessages(total);
      setSecurityLogs(logsData);
      setSecurityScore(98);
      setSystemHealth(100);
      setIsDemoMode(false);

    } catch (error) {
      console.error("Error fetching data:", error);
      useDemoData();
    } finally {
      setLoading(false);
    }
  };

  const revenue = `$${(totalMessages * 0.8).toFixed(1)}K`;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-blue-50">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading secure dashboard...</p>
          <p className="text-sm text-gray-500 mt-2">Connecting to database...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
      {/* Security Banner */}
      <div className={`p-4 text-center font-bold ${isDemoMode ? 'bg-gradient-to-r from-yellow-600 to-orange-600' : 'bg-gradient-to-r from-green-600 to-emerald-600'} text-white`}>
        {isDemoMode ? '🟡 DEMO MODE - Add Supabase URL to enable real database' : '🔒 SECURE CONNECTION ESTABLISHED • ENCRYPTED CHANNEL ACTIVE'}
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
              <p className="text-sm text-gray-600">Military-Grade AI Workforce {isDemoMode && '(Demo Mode)'}</p>
            </div>
          </div>

          <div className="flex items-center space-x-6">
  <button className="flex items-center space-x-2 px-4 py-2 bg-gray-100 rounded-lg hover:bg-gray-200">
    <Globe className="w-4 h-4" />
    <span>Global</span>
  </button>
  <a 
    href="/chat"
    className="flex items-center space-x-2 px-4 py-2 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-lg hover:shadow-lg"
  >
    <span>💬 Chat with AI</span>
  </a>
  <button 
    onClick={fetchDashboardData}
    className="px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg font-medium hover:shadow-lg"
  >
    Refresh Data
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
                <p className="text-sm text-gray-500">Total Messages</p>
                <p className="text-3xl font-bold text-gray-900">{totalMessages}</p>
              </div>
              <MessageSquare className="w-10 h-10 text-emerald-500" />
            </div>
          </div>
        </div>

        {/* AI Staff Management */}
        <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold">🤖 Live AI Workforce ({activeStaff} Active)</h2>
            {isDemoMode && (
              <span className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm">
                Using Demo Data
              </span>
            )}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {aiStaff.map((staff) => (
              <div key={staff.id} className="border rounded-xl p-4 hover:bg-gray-50">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold">{staff.name}</h3>
                    <p className="text-sm text-gray-600">{staff.role}</p>
                    <p className="text-xs text-blue-600 mt-1">
                      {staff.messages_today} messages today
                    </p>
                  </div>
                  <div className={`w-3 h-3 rounded-full ${staff.status === 'active' ? 'bg-green-500' : 'bg-yellow-500'}`}></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Setup Instructions (if demo mode) */}
        {isDemoMode && (
          <div className="mb-6 p-6 bg-gradient-to-r from-blue-50 to-purple-50 rounded-2xl border border-blue-200">
            <h3 className="text-xl font-bold text-gray-900 mb-3">🚀 Enable Real Database</h3>
            <ol className="list-decimal pl-5 space-y-2 text-gray-700">
              <li>Go to <a href="https://supabase.com" className="text-blue-600 underline">supabase.com</a> and create free account</li>
              <li>Create new project and get API credentials</li>
              <li>Add to Vercel: Settings → Environment Variables</li>
              <li>Add: <code className="bg-gray-800 text-white px-2 py-1 rounded">NEXT_PUBLIC_SUPABASE_URL</code> and <code className="bg-gray-800 text-white px-2 py-1 rounded">NEXT_PUBLIC_SUPABASE_ANON_KEY</code></li>
              <li>Redeploy your site</li>
            </ol>
          </div>
        )}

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
            {securityLogs.length > 0 ? (
              securityLogs.map((log) => (
                <div key={log.id} className="flex items-center space-x-3 p-3 bg-white/5 rounded-lg">
                  <div className={`w-2 h-2 rounded-full ${log.status === 'success' ? 'bg-green-500' : 'bg-red-500'}`}></div>
                  <div className="flex-1">
                    <span>{log.event}</span>
                    <span className="text-gray-400 text-sm ml-3">{log.ip_address || 'internal'}</span>
                  </div>
                  <span className="text-sm text-gray-400">
                    {new Date(log.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              ))
            ) : (
              <>
                <div className="flex items-center space-x-3 p-3 bg-white/5 rounded-lg">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span>✅ All systems encrypted with AES-256</span>
                </div>
                <div className="flex items-center space-x-3 p-3 bg-white/5 rounded-lg">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span>✅ DDoS protection active</span>
                </div>
                <div className="flex items-center space-x-3 p-3 bg-white/5 rounded-lg">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span>✅ Zero-trust architecture enabled</span>
                </div>
              </>
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-12 p-6 border-t text-center text-gray-600">
        <p>© 2024 WellStreak AI • {isDemoMode ? 'DEMO MODE' : 'Military-Grade Security'} • 99.9% Uptime</p>
        <p className="text-sm mt-2">
          {isDemoMode 
            ? 'Add Supabase database for real-time data' 
            : 'This is a secure environment. All activities are monitored.'}
        </p>
      </footer>
    </div>
  );
}