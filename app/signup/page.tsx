'use client';

import { useState } from 'react';
import { Mail, Lock, Building, User, Briefcase, CheckCircle, ArrowRight, ArrowLeft, Users, Target, Zap, Shield, Star, BarChart, MessageSquare, Globe, Facebook, Instagram, Search } from 'lucide-react';

export default function SignupPage() {
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    email: '',
    password: '',
    companyName: '',
    companyAge: '',
    companyType: '',
    personName: '',
    role: '',
    expectations: [] as string[],
    source: '',
  });

  const next = () => setStep((s) => s + 1);
  const back = () => setStep((s) => s - 1);

  const toggleExpectation = (value: string) => {
    setForm((prev) => ({
      ...prev,
      expectations: prev.expectations.includes(value)
        ? prev.expectations.filter((v) => v !== value)
        : [...prev.expectations, value],
    }));
  };

  // Progress percentage
  const progress = (step / 6) * 100;

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0A0F1C] via-[#0B3C5D] to-[#1EA7FF] flex items-center justify-center p-4">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-[#4FD1FF] rounded-full opacity-20 blur-3xl animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-[#1EA7FF] rounded-full opacity-20 blur-3xl animate-pulse delay-1000"></div>
      </div>

      <div className="w-full max-w-2xl relative">
        {/* Progress bar */}
        <div className="mb-8">
          <div className="flex justify-between text-sm text-white/60 mb-2">
            <span>Account</span>
            <span>Company</span>
            <span>You</span>
            <span>Goals</span>
            <span>Source</span>
            <span>Finish</span>
          </div>
          <div className="h-2 bg-white/10 rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-[#1EA7FF] to-[#4FD1FF] transition-all duration-500"
              style={{ width: `${progress}%` }}
            ></div>
          </div>
        </div>

        {/* Main Card */}
        <div className="bg-white/10 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/20 overflow-hidden">
          {/* Step indicators */}
          <div className="flex border-b border-white/10">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div
                key={i}
                className={`flex-1 h-1 transition-all duration-300 ${
                  i <= step ? 'bg-gradient-to-r from-[#1EA7FF] to-[#4FD1FF]' : 'bg-white/10'
                }`}
              ></div>
            ))}
          </div>

          <div className="p-8 md:p-10">
            {/* Header */}
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-[#1EA7FF] to-[#4FD1FF] rounded-2xl mb-4 shadow-lg">
                {step === 1 && <Mail className="w-8 h-8 text-white" />}
                {step === 2 && <Building className="w-8 h-8 text-white" />}
                {step === 3 && <User className="w-8 h-8 text-white" />}
                {step === 4 && <Target className="w-8 h-8 text-white" />}
                {step === 5 && <Search className="w-8 h-8 text-white" />}
                {step === 6 && <CheckCircle className="w-8 h-8 text-white" />}
              </div>
              <h2 className="text-2xl md:text-3xl font-bold text-white">
                {step === 1 && "Create your account"}
                {step === 2 && "Tell us about your company"}
                {step === 3 && "About you"}
                {step === 4 && "What are your goals?"}
                {step === 5 && "How did you find us?"}
                {step === 6 && "You're all set!"}
              </h2>
              <p className="text-white/70 mt-2">
                {step === 1 && "Start your 7-day free trial"}
                {step === 2 && "We'll customize AI for your business"}
                {step === 3 && "Help us understand your role"}
                {step === 4 && "Select what matters most to you"}
                {step === 5 && "Help us improve"}
                {step === 6 && "Your AI workforce is ready"}
              </p>
            </div>

            {/* Step 1: Account Info */}
            {step === 1 && (
              <div className="space-y-4 animate-fadeIn">
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-white/40" />
                  <input
                    type="email"
                    placeholder="Work email"
                    className="w-full pl-12 pr-4 py-4 bg-white/5 border border-white/10 rounded-xl text-white placeholder-white/40 focus:outline-none focus:border-[#1EA7FF] focus:ring-2 focus:ring-[#1EA7FF]/20 transition"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                </div>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-white/40" />
                  <input
                    type="password"
                    placeholder="Password"
                    className="w-full pl-12 pr-4 py-4 bg-white/5 border border-white/10 rounded-xl text-white placeholder-white/40 focus:outline-none focus:border-[#1EA7FF] focus:ring-2 focus:ring-[#1EA7FF]/20 transition"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                  />
                </div>
                <p className="text-sm text-white/40">Minimum 8 characters</p>
                
                <button 
                  onClick={next}
                  className="w-full mt-6 py-4 bg-gradient-to-r from-[#1EA7FF] to-[#4FD1FF] text-white font-bold rounded-xl hover:shadow-2xl transform hover:scale-[1.02] transition-all flex items-center justify-center gap-2"
                >
                  Continue <ArrowRight className="w-5 h-5" />
                </button>
              </div>
            )}

            {/* Step 2: Company Info */}
            {step === 2 && (
              <div className="space-y-4 animate-fadeIn">
                <div className="relative">
                  <Building className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-white/40" />
                  <input
                    placeholder="Company Name"
                    className="w-full pl-12 pr-4 py-4 bg-white/5 border border-white/10 rounded-xl text-white placeholder-white/40 focus:outline-none focus:border-[#1EA7FF]"
                    value={form.companyName}
                    onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                  />
                </div>
                
                <select
                  className="w-full px-4 py-4 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-[#1EA7FF] appearance-none"
                  onChange={(e) => setForm({ ...form, companyAge: e.target.value })}
                >
                  <option value="" className="bg-[#0B3C5D]">How old is your company?</option>
                  <option className="bg-[#0B3C5D]">0–1 years (Startup)</option>
                  <option className="bg-[#0B3C5D]">1–3 years (Growing)</option>
                  <option className="bg-[#0B3C5D]">3–5 years (Scaling)</option>
                  <option className="bg-[#0B3C5D]">5+ years (Established)</option>
                </select>

                <select
                  className="w-full px-4 py-4 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-[#1EA7FF] appearance-none"
                  onChange={(e) => setForm({ ...form, companyType: e.target.value })}
                >
                  <option value="" className="bg-[#0B3C5D]">Company Type</option>
                  <option className="bg-[#0B3C5D]">Service Business</option>
                  <option className="bg-[#0B3C5D]">E-commerce</option>
                  <option className="bg-[#0B3C5D]">Digital Agency</option>
                  <option className="bg-[#0B3C5D]">SaaS / Tech</option>
                  <option className="bg-[#0B3C5D]">Real Estate</option>
                  <option className="bg-[#0B3C5D]">Education</option>
                  <option className="bg-[#0B3C5D]">Healthcare</option>
                  <option className="bg-[#0B3C5D]">Local Business</option>
                </select>

                <div className="flex gap-4 mt-6">
                  <button onClick={back} className="flex-1 py-4 bg-white/10 text-white rounded-xl hover:bg-white/20 transition flex items-center justify-center gap-2">
                    <ArrowLeft className="w-5 h-5" /> Back
                  </button>
                  <button onClick={next} className="flex-1 py-4 bg-gradient-to-r from-[#1EA7FF] to-[#4FD1FF] text-white font-bold rounded-xl hover:shadow-2xl flex items-center justify-center gap-2">
                    Next <ArrowRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
            )}

            {/* Step 3: Personal Info */}
            {step === 3 && (
              <div className="space-y-4 animate-fadeIn">
                <div className="relative">
                  <User className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-white/40" />
                  <input
                    placeholder="Your Full Name"
                    className="w-full pl-12 pr-4 py-4 bg-white/5 border border-white/10 rounded-xl text-white placeholder-white/40 focus:outline-none focus:border-[#1EA7FF]"
                    value={form.personName}
                    onChange={(e) => setForm({ ...form, personName: e.target.value })}
                  />
                </div>
                
                <select
                  className="w-full px-4 py-4 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-[#1EA7FF] appearance-none"
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                >
                  <option value="" className="bg-[#0B3C5D]">Your Role</option>
                  <option className="bg-[#0B3C5D]">Founder / Owner</option>
                  <option className="bg-[#0B3C5D]">CEO / Director</option>
                  <option className="bg-[#0B3C5D]">Sales Manager</option>
                  <option className="bg-[#0B3C5D]">Marketing Head</option>
                  <option className="bg-[#0B3C5D]">HR Manager</option>
                  <option className="bg-[#0B3C5D]">Operations</option>
                  <option className="bg-[#0B3C5D]">Team Lead</option>
                </select>

                <div className="flex gap-4 mt-6">
                  <button onClick={back} className="flex-1 py-4 bg-white/10 text-white rounded-xl hover:bg-white/20 transition flex items-center justify-center gap-2">
                    <ArrowLeft className="w-5 h-5" /> Back
                  </button>
                  <button onClick={next} className="flex-1 py-4 bg-gradient-to-r from-[#1EA7FF] to-[#4FD1FF] text-white font-bold rounded-xl hover:shadow-2xl flex items-center justify-center gap-2">
                    Next <ArrowRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
            )}

            {/* Step 4: Expectations */}
            {step === 4 && (
              <div className="space-y-4 animate-fadeIn">
                <p className="text-white/80 mb-4">What do you expect from AI employees?</p>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {[
                    { value: 'Generate leads', icon: Target },
                    { value: 'Close sales', icon: BarChart },
                    { value: 'Handle support', icon: MessageSquare },
                    { value: 'Manage hiring', icon: Users },
                    { value: 'Social media', icon: Instagram },
                    { value: 'Customer outreach', icon: Globe },
                  ].map(({ value, icon: Icon }) => (
                    <label
                      key={value}
                      className={`flex items-center p-4 border rounded-xl cursor-pointer transition ${
                        form.expectations.includes(value)
                          ? 'border-[#1EA7FF] bg-[#1EA7FF]/10'
                          : 'border-white/10 bg-white/5 hover:bg-white/10'
                      }`}
                    >
                      <input
                        type="checkbox"
                        className="hidden"
                        checked={form.expectations.includes(value)}
                        onChange={() => toggleExpectation(value)}
                      />
                      <Icon className={`w-5 h-5 mr-3 ${
                        form.expectations.includes(value) ? 'text-[#1EA7FF]' : 'text-white/40'
                      }`} />
                      <span className="text-white flex-1">{value}</span>
                      <div className={`w-5 h-5 rounded border ${
                        form.expectations.includes(value)
                          ? 'bg-[#1EA7FF] border-[#1EA7FF]'
                          : 'border-white/30'
                      } flex items-center justify-center`}>
                        {form.expectations.includes(value) && (
                          <CheckCircle className="w-4 h-4 text-white" />
                        )}
                      </div>
                    </label>
                  ))}
                </div>

                <div className="flex gap-4 mt-6">
                  <button onClick={back} className="flex-1 py-4 bg-white/10 text-white rounded-xl hover:bg-white/20 transition flex items-center justify-center gap-2">
                    <ArrowLeft className="w-5 h-5" /> Back
                  </button>
                  <button onClick={next} className="flex-1 py-4 bg-gradient-to-r from-[#1EA7FF] to-[#4FD1FF] text-white font-bold rounded-xl hover:shadow-2xl flex items-center justify-center gap-2">
                    Next <ArrowRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
            )}

            {/* Step 5: Source */}
            {step === 5 && (
              <div className="space-y-4 animate-fadeIn">
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { value: 'Google', icon: Search },
                    { value: 'Instagram', icon: Instagram },
                    { value: 'Facebook', icon: Facebook },
                    { value: 'ChatGPT', icon: Zap },
                    { value: 'Referral', icon: Users },
                    { value: 'Friend', icon: User },
                  ].map(({ value, icon: Icon }) => (
                    <button
                      key={value}
                      onClick={() => setForm({ ...form, source: value })}
                      className={`p-4 border rounded-xl flex flex-col items-center gap-2 transition ${
                        form.source === value
                          ? 'border-[#1EA7FF] bg-[#1EA7FF]/10'
                          : 'border-white/10 bg-white/5 hover:bg-white/10'
                      }`}
                    >
                      <Icon className={`w-6 h-6 ${
                        form.source === value ? 'text-[#1EA7FF]' : 'text-white/60'
                      }`} />
                      <span className="text-white text-sm">{value}</span>
                    </button>
                  ))}
                </div>

                <div className="flex gap-4 mt-6">
                  <button onClick={back} className="flex-1 py-4 bg-white/10 text-white rounded-xl hover:bg-white/20 transition flex items-center justify-center gap-2">
                    <ArrowLeft className="w-5 h-5" /> Back
                  </button>
                  <button onClick={next} className="flex-1 py-4 bg-gradient-to-r from-[#1EA7FF] to-[#4FD1FF] text-white font-bold rounded-xl hover:shadow-2xl flex items-center justify-center gap-2">
                    Next <ArrowRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
            )}

            {/* Step 6: Success */}
            {step === 6 && (
              <div className="text-center animate-fadeIn">
                <div className="w-24 h-24 mx-auto bg-gradient-to-br from-green-400 to-emerald-500 rounded-full flex items-center justify-center mb-6">
                  <CheckCircle className="w-12 h-12 text-white" />
                </div>
                
                <h3 className="text-2xl font-bold text-white mb-4">
                  Welcome to WellStreak-io!
                </h3>
                
                <p className="text-white/80 mb-8">
                  Your 7-day free trial is active. Your AI workforce is ready.
                </p>

                <div className="bg-white/5 rounded-xl p-6 mb-8 border border-white/10">
                  <h4 className="font-semibold text-white mb-4">What's next?</h4>
                  <ul className="space-y-3 text-left">
                    <li className="flex items-center text-white/80">
                      <Zap className="w-5 h-5 text-[#1EA7FF] mr-3" />
                      Hire your first AI Employee
                    </li>
                    <li className="flex items-center text-white/80">
                      <MessageSquare className="w-5 h-5 text-[#1EA7FF] mr-3" />
                      Connect WhatsApp/Instagram
                    </li>
                    <li className="flex items-center text-white/80">
                      <Target className="w-5 h-5 text-[#1EA7FF] mr-3" />
                      Train AI with your business data
                    </li>
                  </ul>
                </div>

                <button 
                  onClick={() => window.location.href = '/dashboard'}
                  className="w-full py-4 bg-gradient-to-r from-[#1EA7FF] to-[#4FD1FF] text-white font-bold rounded-xl hover:shadow-2xl transform hover:scale-[1.02] transition-all"
                >
                  Go to Dashboard →
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Trust badges */}
        <div className="mt-6 flex justify-center gap-6 text-white/40 text-sm">
          <span className="flex items-center"><Shield className="w-4 h-4 mr-1" /> 256-bit SSL</span>
          <span className="flex items-center"><CheckCircle className="w-4 h-4 mr-1" /> GDPR ready</span>
          <span className="flex items-center"><Star className="w-4 h-4 mr-1" /> 4.9/5 rating</span>
        </div>
      </div>

      <style jsx>{`
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fadeIn {
          animation: fadeIn 0.5s ease-out;
        }
      `}</style>
    </div>
  );
}