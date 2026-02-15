"use client";
// @ts-nocheck

import { Shield, Users, BarChart, Activity, Lock, Globe, MessageSquare, Zap, Plus, Settings, Bell, Headphones, Wifi, Smartphone, Mail, ExternalLink, Download, Filter, Calendar, TrendingUp, CreditCard, CheckCircle, AlertCircle, Play, Pause, Edit, Trash2, Upload, DownloadCloud } from "lucide-react";
import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";
import Link from "next/link";


interface AIStaff {
  id: string;
  name: string;
  role: string;
  status: 'active' | 'inactive' | 'training';
  messages_today: number;
  platform: string;
  avatar: string;
}

interface SecurityLog {
  id: string;
  event: string;
  ip_address: string;
  status: 'success' | 'warning' | 'error';
  created_at: string;
}

interface Conversation {
  id: string;
  user: string;
  message: string;
  time: string;
  platform: string;
  sentiment: 'positive' | 'neutral' | 'negative';
}

export default function Dashboard() {
  const [securityScore, setSecurityScore] = useState(98);
  const [activeStaff, setActiveStaff] = useState(0);
  const [totalMessages, setTotalMessages] = useState(0);
  const [revenue, setRevenue] = useState("$0");
  const [aiStaff, setAiStaff] = useState<AIStaff[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [securityLogs, setSecurityLogs] = useState<SecurityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [chatMessage, setChatMessage] = useState('');
  const [aiResponse, setAiResponse] = useState('');

  // Platform integrations
  const platforms = [
    { name: 'WhatsApp', icon: '💬', connected: true, color: 'bg-green-100 text-green-800' },
    { name: 'Instagram', icon: '📷', connected: true, color: 'bg-pink-100 text-pink-800' },
    { name: 'Facebook', icon: '👥', connected: true, color: 'bg-blue-100 text-blue-800' },
    { name: 'Telegram', icon: '📱', connected: false, color: 'bg-cyan-100 text-cyan-800' },
    { name: 'Website', icon: '🌐', connected: true, color: 'bg-purple-100 text-purple-800' },
    { name: 'Email', icon: '📧', connected: false, color: 'bg-yellow-100 text-yellow-800' },
  ];

  // Demo data for now
  useEffect(() => {
    const loadDemoData = () => {
      setIsDemoMode(true);
      
      const demoStaff: AIStaff[] = [
        { id: "1", name: "Sales Bot", role: "Sales AI", status: "active", messages_today: 210, platform: "WhatsApp", avatar: "🤖" },
        { id: "2", name: "Support AI", role: "Customer Support", status: "active", messages_today: 122, platform: "Instagram", avatar: "👨‍💼" },
        { id: "3", name: "HR Assistant", role: "HR AI", status: "training", messages_today: 45, platform: "Website", avatar: "👩‍💼" },
        { id: "4", name: "Marketing AI", role: "Marketing", status: "active", messages_today: 89, platform: "Facebook", avatar: "📈" },
        { id: "5", name: "Lead Gen", role: "Lead Generation", status: "inactive", messages_today: 67, platform: "Telegram", avatar: "🎯" },
      ];
      
      const demoConversations: Conversation[] = [
        { id: "1", user: "Rajesh Gupta", message: "Looking for 3BHK in South Delhi", time: "2 min ago", platform: "WhatsApp", sentiment: "positive" },
        { id: "2", user: "Priya Sharma", message: "Product delivery status?", time: "5 min ago", platform: "Instagram", sentiment: "neutral" },
        { id: "3", user: "Amit Patel", message: "Need support with billing issue", time: "10 min ago", platform: "Website", sentiment: "negative" },
        { id: "4", user: "Neha Singh", message: "Interested in your premium plan", time: "15 min ago", platform: "Facebook", sentiment: "positive" },
        { id: "5", user: "Customer Support", message: "All systems operational", time: "20 min ago", platform: "Internal", sentiment: "neutral" },
      ];
      
      const demoLogs: SecurityLog[] = [
        { id: "1", event: "User login successful", ip_address: "192.168.1.93", status: "success", created_at: new Date().toISOString() },
        { id: "2", event: "Failed login attempt blocked", ip_address: "103.76.248.15", status: "warning", created_at: new Date(Date.now() - 300000).toISOString() },
        { id: "3", event: "Data backup completed", ip_address: "Internal", status: "success", created_at: new Date(Date.now() - 600000).toISOString() },
        { id: "4", event: "API rate limit normal", ip_address: "Internal", status: "success", created_at: new Date(Date.now() - 900000).toISOString() },
        { id: "5", event: "Security scan passed", ip_address: "Internal", status: "success", created_at: new Date(Date.now() - 1200000).toISOString() },
      ];
      
      setAiStaff(demoStaff);
      setActiveStaff(demoStaff.filter(s => s.status === 'active').length);
      const total = demoStaff.reduce((sum, staff) => sum + staff.messages_today, 0);
      setTotalMessages(total);
      setRevenue(`$${(total * 0.8).toFixed(1)}K`);
      setConversations(demoConversations);
      setSecurityLogs(demoLogs);
      setLoading(false);
    };
    
    // Simulate API call
    setTimeout(loadDemoData, 1000);
  }, []);

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatMessage.trim()) return;
    
    // Simulate AI response
    setAiResponse(`Thank you for your message: "${chatMessage}". I'm your AI assistant. How can I help you further?`);
    setChatMessage('');
  };

  const handleTrainAI = (staffId: string) => {
    alert(`Training AI Staff ${staffId}. Upload training documents or enter instructions.`);
  };

  const handleToggleStatus = (staffId: string) => {
    setAiStaff(prev => prev.map(staff => 
      staff.id === staffId 
        ? { ...staff, status: staff.status === 'active' ? 'inactive' : 'active' }
        : staff
    ));
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-blue-50">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading AI Command Center...</p>
          <p className="text-sm text-gray-500 mt-2">Initializing your AI workforce</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
      {/* Top Banner */}
      <div className={`p-3 text-center font-bold ${isDemoMode ? 'bg-gradient-to-r from-amber-500 to-orange-500' : 'bg-gradient-to-r from-emerald-600 to-green-600'} text-white`}>
        {isDemoMode ? '🟡 DEMO MODE - Real data with Supabase integration available' : '🔒 SECURE CONNECTION • ENCRYPTED • 99.9% UPTIME'}
      </div>

      {/* Navigation */}
      <nav className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl flex items-center justify-center">
                <Zap className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">WellStreak AI</h1>
                <p className="text-sm text-gray-600">AI Workforce Command Center</p>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <button className="p-2 text-gray-600 hover:text-gray-900 relative">
                <Bell className="w-5 h-5" />
                <span className="absolute -top-1 -right-1 w-2 h-2 bg-red-500 rounded-full"></span>
              </button>
              <button className="p-2 text-gray-600 hover:text-gray-900">
                <Settings className="w-5 h-5" />
              </button>
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full"></div>
                <div className="text-right">
                  <p className="text-sm font-medium text-gray-900">Admin User</p>
                  <p className="text-xs text-gray-500">Pro Plan • ₹2,999/mo</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </nav>

      {/* Tabs */}
      <div className="max-w-7xl mx-auto px-6 pt-6">
        <div className="flex space-x-1 bg-gray-100 p-1 rounded-lg">
          {['overview', 'agents', 'analytics', 'integrations', 'training', 'billing'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-3 px-4 rounded-md text-sm font-medium transition ${activeTab === tab ? 'bg-white shadow text-blue-600' : 'text-gray-600 hover:text-gray-900'}`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Main Dashboard */}
      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 font-medium">Active AI Staff</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{activeStaff}</p>
                <p className="text-sm text-green-600 mt-1 flex items-center">
                  <TrendingUp className="w-4 h-4 mr-1" /> +2 this week
                </p>
              </div>
              <div className="p-3 bg-blue-100 rounded-xl">
                <Users className="w-8 h-8 text-blue-600" />
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 font-medium">Total Messages</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{totalMessages.toLocaleString()}</p>
                <p className="text-sm text-green-600 mt-1 flex items-center">
                  <TrendingUp className="w-4 h-4 mr-1" /> +12% today
                </p>
              </div>
              <div className="p-3 bg-green-100 rounded-xl">
                <MessageSquare className="w-8 h-8 text-green-600" />
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 font-medium">Monthly Revenue</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">{revenue}</p>
                <p className="text-sm text-green-600 mt-1 flex items-center">
                  <TrendingUp className="w-4 h-4 mr-1" /> +8.5% growth
                </p>
              </div>
              <div className="p-3 bg-purple-100 rounded-xl">
                <CreditCard className="w-8 h-8 text-purple-600" />
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-lg border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500 font-medium">Response Time</p>
                <p className="text-3xl font-bold text-gray-900 mt-2">1.2s</p>
                <p className="text-sm text-green-600 mt-1 flex items-center">
                  <TrendingUp className="w-4 h-4 mr-1" /> -0.3s faster
                </p>
              </div>
              <div className="p-3 bg-amber-100 rounded-xl">
                <Zap className="w-8 h-8 text-amber-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - AI Staff & Chat */}
          <div className="lg:col-span-2 space-y-8">
            {/* AI Staff Management */}
            <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-200">
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">🤖 Your AI Workforce</h2>
                  <p className="text-gray-600">{activeStaff} active • {aiStaff.length} total</p>
                </div>
                <Link href="/agents/new" className="flex items-center px-4 py-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg font-medium">
                  <Plus className="w-4 h-4 mr-2" /> New AI Staff
                </Link>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {aiStaff.map((staff) => (
                  <div key={staff.id} className="border border-gray-200 rounded-xl p-4 hover:shadow-md transition">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center space-x-3">
                        <div className="text-2xl">{staff.avatar}</div>
                        <div>
                          <h3 className="font-bold text-gray-900">{staff.name}</h3>
                          <p className="text-sm text-gray-600">{staff.role}</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <button 
                          onClick={() => handleToggleStatus(staff.id)}
                          className={`px-3 py-1 text-xs rounded-full ${staff.status === 'active' ? 'bg-green-100 text-green-800' : staff.status === 'training' ? 'bg-yellow-100 text-yellow-800' : 'bg-gray-100 text-gray-800'}`}
                        >
                          {staff.status}
                        </button>
                        <div className={`w-2 h-2 rounded-full ${staff.status === 'active' ? 'bg-green-500' : staff.status === 'training' ? 'bg-yellow-500' : 'bg-gray-500'}`}></div>
                      </div>
                    </div>
                    
                    <div className="flex justify-between items-center mb-3">
                      <div className="flex items-center text-sm text-gray-600">
                        <Smartphone className="w-4 h-4 mr-1" />
                        {staff.platform}
                      </div>
                      <div className="text-sm font-medium text-blue-600">
                        {staff.messages_today.toLocaleString()} messages
                      </div>
                    </div>
                    
                    <div className="flex space-x-2">
                      <button 
                        onClick={() => handleTrainAI(staff.id)}
                        className="flex-1 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200"
                      >
                        <Edit className="w-4 h-4 inline mr-1" /> Train
                      </button>
                      <button className="flex-1 py-2 bg-blue-100 text-blue-700 rounded-lg text-sm font-medium hover:bg-blue-200">
                        <ExternalLink className="w-4 h-4 inline mr-1" /> Manage
                      </button>
                      <button className="px-3 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Live Chat Interface */}
            <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-200">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">💬 Live AI Chat Interface</h2>
              
              <div className="mb-6">
                <div className="bg-gray-50 rounded-xl p-4 mb-4 max-h-60 overflow-y-auto">
                  {aiResponse ? (
                    <div className="space-y-4">
                      <div className="flex justify-end">
                        <div className="bg-blue-100 text-gray-800 p-3 rounded-xl max-w-xs">
                          <p>Test message to AI</p>
                          <p className="text-xs text-gray-500 mt-1 text-right">Just now</p>
                        </div>
                      </div>
                      <div className="flex">
                        <div className="bg-green-100 text-gray-800 p-3 rounded-xl max-w-xs">
                          <p>{aiResponse}</p>
                          <p className="text-xs text-gray-500 mt-1">AI Response</p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-gray-500 text-center py-8">Start a conversation with your AI employee</p>
                  )}
                </div>
                
                <form onSubmit={handleChatSubmit} className="flex space-x-2">
                  <input
                    type="text"
                    value={chatMessage}
                    onChange={(e) => setChatMessage(e.target.value)}
                    placeholder="Type your message to AI..."
                    className="flex-1 p-4 border border-gray-300 rounded-xl focus:outline-none focus:border-blue-500"
                  />
                  <button type="submit" className="px-6 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-medium">
                    Send
                  </button>
                </form>
              </div>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <button className="p-3 bg-gray-100 rounded-lg text-sm hover:bg-gray-200">
                  Test Sales Pitch
                </button>
                <button className="p-3 bg-gray-100 rounded-lg text-sm hover:bg-gray-200">
                  Support Query
                </button>
                <button className="p-3 bg-gray-100 rounded-lg text-sm hover:bg-gray-200">
                  Lead Qualification
                </button>
                <button className="p-3 bg-gray-100 rounded-lg text-sm hover:bg-gray-200">
                  Product Info
                </button>
              </div>
            </div>
          </div>

          {/* Right Column - Platforms & Analytics */}
          <div className="space-y-8">
            {/* Platform Integrations */}
            <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-200">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">🌐 Platform Integrations</h2>
              
              <div className="space-y-4">
                {platforms.map((platform) => (
                  <div key={platform.name} className="flex items-center justify-between p-3 border border-gray-200 rounded-lg">
                    <div className="flex items-center space-x-3">
                      <span className="text-xl">{platform.icon}</span>
                      <div>
                        <p className="font-medium text-gray-900">{platform.name}</p>
                        <p className="text-sm text-gray-600">
                          {platform.connected ? 'Connected • Live' : 'Not connected'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className={`w-2 h-2 rounded-full ${platform.connected ? 'bg-green-500' : 'bg-gray-400'}`}></div>
                      <button className={`px-3 py-1 text-sm rounded ${platform.connected ? 'bg-gray-100 text-gray-700' : 'bg-blue-100 text-blue-700'}`}>
                        {platform.connected ? 'Manage' : 'Connect'}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
              
              <div className="mt-6 p-4 bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl border border-blue-200">
                <div className="flex items-center">
                  <Wifi className="w-5 h-5 text-blue-600 mr-2" />
                  <div>
                    <p className="font-medium text-gray-900">All systems connected</p>
                    <p className="text-sm text-gray-600">Real-time synchronization active</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Analytics */}
            <div className="bg-white rounded-2xl shadow-lg p-6 border border-gray-200">
              <h2 className="text-2xl font-bold text-gray-900 mb-6">📊 Quick Analytics</h2>
              
              <div className="space-y-6">
                <div>
                  <div className="flex justify-between mb-2">
                    <span className="text-gray-600">Customer Satisfaction</span>
                    <span className="font-bold text-gray-900">94%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div className="bg-green-500 h-2 rounded-full" style={{ width: '94%' }}></div>
                  </div>
                </div>
                
                <div>
                  <div className="flex justify-between mb-2">
                    <span className="text-gray-600">Conversation Success</span>
                    <span className="font-bold text-gray-900">87%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div className="bg-blue-500 h-2 rounded-full" style={{ width: '87%' }}></div>
                  </div>
                </div>
                
                <div>
                  <div className="flex justify-between mb-2">
                    <span className="text-gray-600">AI Accuracy</span>
                    <span className="font-bold text-gray-900">92%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div className="bg-purple-500 h-2 rounded-full" style={{ width: '92%' }}></div>
                  </div>
                </div>
              </div>
              
              <div className="mt-6 flex space-x-3">
                <button className="flex-1 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50">
                  <Download className="w-4 h-4 inline mr-2" /> Export
                </button>
                <button className="flex-1 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
                  <BarChart className="w-4 h-4 inline mr-2" /> Full Report
                </button>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-2xl p-6">
              <h2 className="text-2xl font-bold mb-6">⚡ Quick Actions</h2>
              
              <div className="space-y-3">
                <button className="w-full py-3 bg-white/20 rounded-xl hover:bg-white/30 flex items-center justify-center">
                  <Upload className="w-5 h-5 mr-2" /> Upload Training Data
                </button>
                <button className="w-full py-3 bg-white/20 rounded-xl hover:bg-white/30 flex items-center justify-center">
                  <DownloadCloud className="w-5 h-5 mr-2" /> Backup AI Models
                </button>
                <button className="w-full py-3 bg-white/20 rounded-xl hover:bg-white/30 flex items-center justify-center">
                  <Headphones className="w-5 h-5 mr-2" /> Contact Support
                </button>
                <Link href="/pricing" className="block w-full py-3 bg-white text-blue-600 rounded-xl font-bold text-center hover:bg-gray-100">
                  Upgrade Plan
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-12 py-8 border-t bg-white">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="flex items-center space-x-2 mb-4 md:mb-0">
              <div className="w-8 h-8 bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg flex items-center justify-center">
                <Zap className="w-5 h-5 text-white" />
              </div>
              <span className="text-xl font-bold text-gray-900">WellStreak AI</span>
            </div>
            
            <div className="flex space-x-6 text-gray-600">
              <a href="/support" className="hover:text-gray-900">Support</a>
              <a href="/docs" className="hover:text-gray-900">Documentation</a>
              <a href="/legal/privacy" className="hover:text-gray-900">Privacy</a>
              <a href="/legal/terms" className="hover:text-gray-900">Terms</a>
            </div>
            
            <div className="mt-4 md:mt-0 text-gray-600 text-sm">
              © 2024 WellStreak AI • Wellstreaktravel.com • Saket, Delhi
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}