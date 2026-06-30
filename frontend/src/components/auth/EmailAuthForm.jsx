import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, AlertCircle, Loader } from 'lucide-react';
import { useAuthContext } from '../../context/AuthContext';
import { PasswordInput } from './PasswordInput';

export function EmailAuthForm({
  onSuccess,
  showRegisterLink = true,
  submitLabel = 'Login',
}) {
  const { login } = useAuthContext();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password) {
      setError('Please enter your email and password.');
      return;
    }

    setLoading(true);
    try {
      const response = await login({ email: normalizedEmail, password });
      onSuccess?.(response);
    } catch (err) {
      setError(err?.response?.data?.message || 'Invalid email or password');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div>
        <h4 className="font-display text-sm font-extrabold uppercase tracking-wider text-neutral-800 mb-1">
          Email Login
        </h4>
        <p className="text-neutral-400 text-xs">Sign in with your email and password.</p>
      </div>

      {error && (
        <div className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2.5 flex items-center gap-2 font-medium">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <label className="flex flex-col gap-1.5">
        <span className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider">Email</span>
        <div className="flex items-center border border-neutral-200 rounded-lg px-3.5 gap-2 bg-neutral-50 focus-within:border-[#E31E24] focus-within:bg-white transition-all">
          <Mail className="w-4 h-4 text-neutral-400 shrink-0" />
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@email.com"
            className="w-full py-3 bg-transparent text-xs text-neutral-800 font-semibold focus:outline-none placeholder-neutral-400"
            disabled={loading}
            required
            autoComplete="email"
          />
        </div>
      </label>

      <PasswordInput
        id="email-login-password"
        label="Password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Enter password"
        disabled={loading}
        required
        autoComplete="current-password"
      />

      <button
        type="submit"
        disabled={loading}
        className="w-full bg-[#E31E24] hover:bg-red-700 disabled:opacity-60 text-white text-xs font-bold uppercase tracking-wider py-3.5 rounded-lg shadow-md cursor-pointer transition-colors flex items-center justify-center gap-2"
      >
        {loading ? (
          <>
            <Loader className="w-4 h-4 animate-spin" />
            <span>Logging in...</span>
          </>
        ) : (
          <span>{submitLabel}</span>
        )}
      </button>

      {showRegisterLink && (
        <p className="text-center text-xs text-neutral-400">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="text-[#E31E24] font-bold hover:underline">
            Sign up with email
          </Link>
        </p>
      )}
    </form>
  );
}

export default EmailAuthForm;
