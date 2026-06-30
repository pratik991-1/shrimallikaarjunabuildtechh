import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { EmailAuthForm } from '../components/auth/EmailAuthForm';
import { AdminAuthForm } from '../components/auth/AdminAuthForm';
import { APP_NAME } from '../constants/brand';

const STAFF_ROLES = ['ADMIN', 'SUPER_ADMIN', 'MANAGER'];

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const [method, setMethod] = useState('email');

  const from = location.state?.from?.pathname || '/';

  const handleCustomerSuccess = () => {
    navigate(from, { replace: true });
  };

  const handleAdminSuccess = () => {
    navigate('/admin/dashboard', { replace: true });
  };

  const handleEmailSuccess = (response) => {
    if (STAFF_ROLES.includes(response?.user?.role)) {
      navigate('/admin/dashboard', { replace: true });
      return;
    }
    handleCustomerSuccess();
  };

  return (
    <div className="w-full min-h-screen bg-neutral-50 flex items-center justify-center font-sans py-16 px-6 select-none">
      <div className="bg-white rounded-2xl shadow-xl overflow-hidden w-full max-w-[640px] flex flex-col sm:flex-row min-h-[420px]">
        <div className="w-full sm:w-[42%] bg-[#E31E24] text-white p-8 flex flex-col justify-center">
          <h3 className="font-display text-2xl font-black uppercase tracking-wider mb-3 leading-tight">
            Login /<br />Sign Up
          </h3>
          <p className="text-white/85 text-xs leading-relaxed max-w-[200px]">
            Customers sign in with email. Staff can use the Admin tab to access the dashboard.
          </p>
          <div className="mt-8 text-white/50 text-[10px] font-bold uppercase tracking-widest">
            {APP_NAME}
          </div>
        </div>

        <div className="w-full sm:w-[58%] p-8 flex flex-col justify-center bg-white">
          <div className="flex border-b border-neutral-100 mb-5">
            <button
              type="button"
              onClick={() => setMethod('email')}
              className={`flex-1 pb-2.5 text-xs font-bold uppercase tracking-wider text-center border-b-2 cursor-pointer transition-colors ${
                method === 'email'
                  ? 'border-[#E31E24] text-[#E31E24]'
                  : 'border-transparent text-neutral-400 hover:text-neutral-600'
              }`}
            >
              Email
            </button>
            <button
              type="button"
              onClick={() => setMethod('admin')}
              className={`flex-1 pb-2.5 text-xs font-bold uppercase tracking-wider text-center border-b-2 cursor-pointer transition-colors ${
                method === 'admin'
                  ? 'border-[#E31E24] text-[#E31E24]'
                  : 'border-transparent text-neutral-400 hover:text-neutral-600'
              }`}
            >
              Admin
            </button>
          </div>

          {method === 'email' ? (
            <EmailAuthForm onSuccess={handleEmailSuccess} />
          ) : (
            <AdminAuthForm onSuccess={handleAdminSuccess} />
          )}
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
