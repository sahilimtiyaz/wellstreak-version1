"use client";

import { Send, Bot, User, Clock, Zap, Shield } from "lucide-react";
import { useState, useRef, useEffect } from "react";

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'ai';
  timestamp: Date;
  aiName?: string;
  aiRole?: string;
}

const aiStaff = [
  { id: 'alice', name: 'Alice', role: 'Sales AI', description: 'Helps with customer acquisition and sales' },
  { id: 'priya', name: 'Priya', role: 'Support AI', description: 'Handles customer support and queries' },
  { id: 'rahul', name: 'Rahul', role: 'HR AI', description: 'Assists with recruitment and HR tasks' },
  { id: 'nisha', name: 'Nisha', role: 'Marketing AI', description: 'Creates marketing content and campaigns' },
];

export default function Chat() {
  const [messages, setMessages] = useState<Message[]>([
    { id: '1', text: 'Hello! I\'m Alice, your Sales AI. How can I help you today?', sender: 'ai', timestamp: new Date(), aiName: 'Alice', aiRole: 'Sales AI' },
    { id: '2', text: 'Hi Alice, I need help with lead generation for my real estate business.', sender: 'user', timestamp: new Date(Date.now() + 1000) },
    { id: '3', text: 'Great! I can help with that. For real estate, I recommend focusing on Facebook ads targeting home buyers in specific locations. Would you like me to create a sample campaign?', sender: 'ai', timestamp: new Date(Date.now() + 2000), aiName: 'Alice', aiRole: 'Sales AI' },
  ]);
  const [input, setInput] = useState('');
  const [selectedAI, setSelectedAI] = useState(aiStaff[0]);
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      text: input,
      sender: 'user',
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    // Simulate AI response (in real app, call OpenAI API)
    setTimeout(() => {
      const responses = [
        `I understand you're asking about "${input}". As your ${selectedAI.role}, I recommend focusing on targeted outreach and automated follow-ups.`,
        `Based on your query about "${input}", I suggest implementing a CRM integration to track leads more effectively.`,
        `For "${input}", the best approach would be to analyze your current sales funnel and identify bottlenecks.`,
        `Regarding "${input}", I can help set up automated email sequences and lead scoring systems.`,
      ];
      
      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: responses[Math.floor(Math.random() * responses.length)],
        sender: 'ai',
        timestamp: new Date(),
        aiName: selectedAI.name,
        aiRole: selectedAI.role,
      };

      setMessages(prev => [...prev, aiMessage]);
      setLoading(false);
    }, 1500);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-6">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-3xl font-bold mb-2">🤖 AI Workforce Chat</h1>
          <p className="opacity-90">Talk directly to your AI staff. They work 24/7.</p>
        </div>
      </div>

      <div className="max-w-6xl mx-auto p-6">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* AI Staff Sidebar */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl shadow-lg p-6 mb-6">
              <h2 className="text-xl font-bold mb-4 flex items-center">
                <Bot className="w-5 h-5 mr-2" />
                Available AI Staff
              </h2>
              <div className="space-y-3">
                {aiStaff.map((ai) => (
                  <button
                    key={ai.id}
                    onClick={() => setSelectedAI(ai)}
                    className={`w-full text-left p-4 rounded-xl transition-all ${selectedAI.id === ai.id 
                      ? 'bg-gradient-to-r from-blue-50 to-purple-50 border-2 border-blue-200' 
                      : 'bg-gray-50 hover:bg-gray-100'
                    }`}
                  >
                    <div className="flex items-center">
                      <div className={`w-3 h-3 rounded-full mr-3 ${selectedAI.id === ai.id ? 'bg-green-500' : 'bg-gray-300'}`}></div>
                      <div>
                        <h3 className="font-bold text-gray-900">{ai.name}</h3>
                        <p className="text-sm text-gray-600">{ai.role}</p>
                      </div>
                    </div>
                    <p className="text-xs text-gray-500 mt-2">{ai.description}</p>
                  </button>
                ))}
              </div>
            </div>

            {/* Stats */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <h3 className="font-bold mb-4 flex items-center">
                <Zap className="w-4 h-4 mr-2" />
                Chat Statistics
              </h3>
              <div className="space-y-4">
                <div>
                  <p className="text-sm text-gray-500">Total Messages Today</p>
                  <p className="text-2xl font-bold">247</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">Average Response Time</p>
                  <p className="text-2xl font-bold">1.2s</p>
                </div>
                <div>
                  <p className="text-sm text-gray-500">AI Staff Online</p>
                  <p className="text-2xl font-bold">4/4</p>
                </div>
              </div>
            </div>
          </div>

          {/* Chat Container */}
          <div className="lg:col-span-3">
            <div className="bg-white rounded-2xl shadow-lg h-[calc(100vh-200px)] flex flex-col">
              {/* Chat Header */}
              <div className="p-6 border-b">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <div className="w-12 h-12 bg-gradient-to-r from-blue-500 to-purple-500 rounded-xl flex items-center justify-center mr-4">
                      <Bot className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h2 className="text-xl font-bold">{selectedAI.name} - {selectedAI.role}</h2>
                      <div className="flex items-center text-sm text-gray-600">
                        <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                        <span>Online • Responds in seconds</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 text-sm text-gray-600">
                    <Shield className="w-4 h-4" />
                    <span>End-to-end encrypted</span>
                  </div>
                </div>
              </div>

              {/* Messages Container */}
              <div className="flex-1 overflow-y-auto p-6">
                <div className="space-y-6">
                  {messages.map((message) => (
                    <div
                      key={message.id}
                      className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div className={`max-w-[80%] ${message.sender === 'user' ? 'order-2' : 'order-1'}`}>
                        {message.sender === 'ai' && (
                          <div className="flex items-center mb-1">
                            <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center mr-2">
                              <Bot className="w-4 h-4 text-white" />
                            </div>
                            <span className="font-bold text-gray-900">{message.aiName}</span>
                            <span className="text-xs text-gray-500 ml-2">{message.aiRole}</span>
                          </div>
                        )}
                        
                        <div className={`rounded-2xl p-4 ${message.sender === 'user' 
                          ? 'bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-br-none' 
                          : 'bg-gray-100 text-gray-900 rounded-bl-none'
                        }`}>
                          <p>{message.text}</p>
                        </div>
                        
                        <div className={`flex items-center text-xs mt-1 ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                          <Clock className="w-3 h-3 mr-1" />
                          <span className="text-gray-500">{formatTime(message.timestamp)}</span>
                        </div>
                      </div>
                      
                      {message.sender === 'user' && (
                        <div className="order-1 ml-3">
                          <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">
                            <User className="w-4 h-4 text-gray-600" />
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                  
                  {loading && (
                    <div className="flex justify-start">
                      <div className="max-w-[80%]">
                        <div className="flex items-center mb-1">
                          <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center mr-2">
                            <Bot className="w-4 h-4 text-white" />
                          </div>
                          <span className="font-bold text-gray-900">{selectedAI.name}</span>
                          <span className="text-xs text-gray-500 ml-2">{selectedAI.role}</span>
                        </div>
                        <div className="bg-gray-100 rounded-2xl rounded-bl-none p-4">
                          <div className="flex space-x-2">
                            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce"></div>
                            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                            <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>
              </div>

              {/* Input Area */}
              <div className="p-6 border-t">
                <div className="flex space-x-4">
                  <div className="flex-1 relative">
                    <textarea
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={handleKeyPress}
                      placeholder={`Message ${selectedAI.name} (${selectedAI.role})...`}
                      className="w-full p-4 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 resize-none"
                      rows={2}
                    />
                    <div className="absolute bottom-3 right-3 text-xs text-gray-500">
                      Press Enter to send • Shift+Enter for new line
                    </div>
                  </div>
                  <button
                    onClick={handleSend}
                    disabled={!input.trim() || loading}
                    className="px-8 bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-xl font-bold hover:shadow-xl transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center"
                  >
                    <Send className="w-5 h-5" />
                  </button>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    onClick={() => setInput("How can I generate more leads?")}
                    className="px-3 py-1.5 bg-gray-100 text-gray-700 rounded-lg text-sm hover:bg-gray-200 transition"
                  >
                    Generate leads
                  </button>
                  <button
                    onClick={() => setInput("Create a sales email template")}
                    className="px-3 py-1.5 bg-gray-100 text-gray-700 rounded-lg text-sm hover:bg-gray-200 transition"
                  >
                    Email template
                  </button>
                  <button
                    onClick={() => setInput("Analyze my sales funnel")}
                    className="px-3 py-1.5 bg-gray-100 text-gray-700 rounded-lg text-sm hover:bg-gray-200 transition"
                  >
                    Analyze funnel
                  </button>
                  <button
                    onClick={() => setInput("Setup CRM integration")}
                    className="px-3 py-1.5 bg-gray-100 text-gray-700 rounded-lg text-sm hover:bg-gray-200 transition"
                  >
                    CRM setup
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Features */}
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-2xl shadow-lg">
            <h3 className="font-bold mb-2 flex items-center">
              <Zap className="w-4 h-4 mr-2 text-blue-500" />
              Instant Responses
            </h3>
            <p className="text-gray-600">AI responds within seconds, 24/7. No waiting for human availability.</p>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-lg">
            <h3 className="font-bold mb-2 flex items-center">
              <Shield className="w-4 h-4 mr-2 text-green-500" />
              Secure & Private
            </h3>
            <p className="text-gray-600">All conversations are encrypted. Your data never leaves your account.</p>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-lg">
            <h3 className="font-bold mb-2 flex items-center">
              <Bot className="w-4 h-4 mr-2 text-purple-500" />
              Multi-AI Specialists
            </h3>
            <p className="text-gray-600">Switch between specialized AI staff for different business needs.</p>
          </div>
        </div>
      </div>
    </div>
  );
}