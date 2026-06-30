import React, { useState } from 'react';
import { User, AlertCircle, Loader, Shield } from 'lucide-react';
import { useAuthContext } from '../../context/AuthContext';
import { PasswordInput } from './PasswordInput';

const STAFF_ROLES = ['ADMIN', 'SUPER_ADMIN', 'MANAGER'];

export function AdminAuthForm({ onSuccess, submitLabel = 'Admin Login' }) {
  const { login } = useAuthContext();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!username.trim() || !password) {
      setError('Please enter your username and password.');
      return;
    }

    setLoading(true);
    try {
      const response = await login({ username: username.trim(), password });

      if (!STAFF_ROLES.includes(response.user?.role)) {
        setError('This account does not have admin access.');
        return;
      }

      onSuccess?.(response);
    } catch (err) {
      const message = err?.response?.data?.message || err?.message;
      setError(
        message === 'Invalid credentials' || message === 'Invalid email or password'
          ? 'Invalid username or password'
          : message || 'Login failed. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Shield className="w-4 h-4 text-neutral-600" />
          <h4 className="font-display text-sm font-extrabold uppercase tracking-wider text-neutral-800">
            Admin Login
          </h4>
        </div>
        <p className="text-neutral-400 text-xs">
          Staff access only. Admin accounts are created by the store owner.
        </p>
      </div>

      {error && (
        <div className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2.5 flex items-center gap-2 font-medium">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <label className="flex flex-col gap-1.5">
        <span className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider">Username</span>
        <div className="flex items-center border border-neutral-200 rounded-lg px-3.5 gap-2 bg-neutral-50 focus-within:border-[#E31E24] focus-within:bg-white transition-all">
          <User className="w-4 h-4 text-neutral-400 shrink-0" />
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Enter username"
            className="w-full py-3 bg-transparent text-xs text-neutral-800 font-semibold focus:outline-none placeholder-neutral-400"
            disabled={loading}
            required
            autoComplete="username"
          />
        </div>
      </label>

      <PasswordInput
        id="admin-login-password"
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
        className="w-full bg-neutral-900 hover:bg-neutral-800 disabled:opacity-60 text-white text-xs font-bold uppercase tracking-wider py-3.5 rounded-lg shadow-md cursor-pointer transition-colors flex items-center justify-center gap-2"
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
    </form>
  );
}

export default AdminAuthForm;
