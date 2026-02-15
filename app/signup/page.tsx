'use client';

import { useState } from 'react';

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

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#0A0F1C] text-white px-4">
      <div className="w-full max-w-xl bg-[#0B3C5D] rounded-2xl p-8 shadow-xl">
        <h1 className="text-2xl font-bold mb-6 text-center">
          Create your WellStreak AI account
        </h1>

        {step === 1 && (
          <>
            <input
              placeholder="Email"
              className="input"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            <input
              placeholder="Password"
              type="password"
              className="input mt-4"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />
            <button onClick={next} className="btn mt-6 w-full">
              Continue
            </button>
          </>
        )}

        {step === 2 && (
          <>
            <input
              placeholder="Company Name"
              className="input"
              value={form.companyName}
              onChange={(e) => setForm({ ...form, companyName: e.target.value })}
            />
            <select
              className="input mt-4"
              onChange={(e) => setForm({ ...form, companyAge: e.target.value })}
            >
              <option value="">Company Age</option>
              <option>0–1 years</option>
              <option>1–3 years</option>
              <option>3–5 years</option>
              <option>5+ years</option>
            </select>
            <select
              className="input mt-4"
              onChange={(e) => setForm({ ...form, companyType: e.target.value })}
            >
              <option value="">Company Type</option>
              <option>Service</option>
              <option>Ecommerce</option>
              <option>Agency</option>
              <option>SaaS</option>
              <option>Local Business</option>
              <option>Other</option>
            </select>
            <div className="flex justify-between mt-6">
              <button onClick={back} className="btn-secondary">Back</button>
              <button onClick={next} className="btn">Next</button>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <input
              placeholder="Your Name"
              className="input"
              value={form.personName}
              onChange={(e) => setForm({ ...form, personName: e.target.value })}
            />
            <select
              className="input mt-4"
              onChange={(e) => setForm({ ...form, role: e.target.value })}
            >
              <option value="">Your Role</option>
              <option>Founder</option>
              <option>Manager</option>
              <option>Sales Head</option>
              <option>HR</option>
              <option>Other</option>
            </select>
            <div className="flex justify-between mt-6">
              <button onClick={back} className="btn-secondary">Back</button>
              <button onClick={next} className="btn">Next</button>
            </div>
          </>
        )}

        {step === 4 && (
          <>
            <p className="mb-4">What do you expect from AI employees?</p>
            {['Generate leads', 'Close sales', 'Handle support', 'Manage hiring', 'All of the above'].map((item) => (
              <label key={item} className="block">
                <input
                  type="checkbox"
                  checked={form.expectations.includes(item)}
                  onChange={() => toggleExpectation(item)}
                />{' '}
                {item}
              </label>
            ))}
            <div className="flex justify-between mt-6">
              <button onClick={back} className="btn-secondary">Back</button>
              <button onClick={next} className="btn">Next</button>
            </div>
          </>
        )}

        {step === 5 && (
          <>
            <select
              className="input"
              onChange={(e) => setForm({ ...form, source: e.target.value })}
            >
              <option value="">How did you find us?</option>
              <option>Google</option>
              <option>Instagram</option>
              <option>Facebook</option>
              <option>ChatGPT</option>
              <option>Referral</option>
              <option>Friend</option>
            </select>
            <button className="btn w-full mt-6">
              Finish & Enter Dashboard
            </button>
          </>
        )}
      </div>
    </div>
  );
}
