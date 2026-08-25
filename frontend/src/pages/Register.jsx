import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import client from '../api/client.js';

export default function Register() {
  const [form, setForm] = useState({ email: '', password: '', name: '', phoneNumber: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  function update(field) {
    return (e) => setForm((f) => ({ ...f, [field]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await client.post('/auth/register', form);
      localStorage.setItem('token', data.token);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Registration failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <form onSubmit={handleSubmit} className="w-full max-w-sm bg-slate-50 p-8 rounded-2xl border border-slate-200 shadow-sm">
        <h1 className="text-2xl font-semibold mb-6">Create account</h1>
        {error && <p className="text-red-600 text-sm mb-4">{error}</p>}
        {[
          ['name', 'Name', 'text', false],
          ['email', 'Email', 'email', true],
          ['password', 'Password (min 8 chars)', 'password', true],
          ['phoneNumber', 'Phone (E.164, e.g. +14155551234)', 'text', false],
        ].map(([field, label, type, required]) => (
          <div key={field} className="mb-4">
            <label className="block text-sm mb-1 text-slate-500">{label}</label>
            <input
              className="w-full px-3 py-2 rounded-lg bg-white border border-slate-300 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-slate-900"
              type={type}
              value={form[field]}
              onChange={update(field)}
              required={required}
            />
          </div>
        ))}
        <button
          disabled={loading}
          className="w-full py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-indigo-500 disabled:opacity-50 font-medium mt-2"
        >
          {loading ? 'Creating...' : 'Create account'}
        </button>
        <p className="text-slate-500 mt-4">
          Already have an account? <Link to="/login" className="text-indigo-600">Sign in</Link>
        </p>
      </form>
    </div>
  );
}