import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { X } from 'lucide-react';
import { useUI } from '../../context/UIContext';
import { APP_NAME } from '../../constants/brand';
import { EmailAuthForm } from '../auth/EmailAuthForm';
import { AdminAuthForm } from '../auth/AdminAuthForm';

const STAFF_ROLES = ['ADMIN', 'SUPER_ADMIN', 'MANAGER'];

function LoginModal() {
  const { isLoginOpen, setIsLoginOpen } = useUI();
  const navigate = useNavigate();
  const [loginMethod, setLoginMethod] = useState('email');

  const handleClose = () => setIsLoginOpen(false);

  const handleCustomerSuccess = () => {
    handleClose();
  };

  const handleAdminSuccess = () => {
    handleClose();
    navigate('/admin/dashboard');
  };

  const handleEmailSuccess = (response) => {
    handleClose();
    if (STAFF_ROLES.includes(response?.user?.role)) {
      navigate('/admin/dashboard');
      return;
    }
  };

  return (
    <AnimatePresence>
      {isLoginOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.6 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="fixed inset-0 bg-black z-50 pointer-events-auto flex items-center justify-center p-4 sm:p-6"
          />

          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none select-none">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="bg-white rounded-2xl shadow-2xl overflow-hidden w-full max-w-[640px] flex flex-col sm:flex-row h-fit pointer-events-auto relative min-h-[360px]"
            >
              <button
                type="button"
                onClick={handleClose}
                className="absolute top-4 right-4 text-neutral-400 hover:text-brand-red p-1 rounded-full hover:bg-neutral-50 transition-colors z-10 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="w-full sm:w-[42%] bg-brand-red text-white p-8 flex flex-col justify-center select-none">
                <h3 className="font-display text-2xl font-black uppercase tracking-wider mb-3 leading-tight">
                  Login /<br />Sign Up
                </h3>
                <p className="text-white/80 text-xs leading-relaxed max-w-[200px]">
                  Customers sign in with email. Staff use the Admin tab.
                </p>
                <div className="mt-8 flex items-center gap-2 text-white/50 text-[10px] font-bold uppercase tracking-widest">
                  <span>{APP_NAME}</span>
                </div>
              </div>

              <div className="w-full sm:w-[58%] p-8 flex flex-col justify-center bg-white select-text">
                <div className="flex border-b border-neutral-100 mb-5 select-none">
                  <button
                    type="button"
                    onClick={() => setLoginMethod('email')}
                    className={`flex-1 pb-2.5 text-xs font-bold uppercase tracking-wider text-center border-b-2 cursor-pointer transition-colors ${
                      loginMethod === 'email'
                        ? 'border-[#E31E24] text-[#E31E24]'
                        : 'border-transparent text-neutral-400 hover:text-neutral-600'
                    }`}
                  >
                    Email
                  </button>
                  <button
                    type="button"
                    onClick={() => setLoginMethod('admin')}
                    className={`flex-1 pb-2.5 text-xs font-bold uppercase tracking-wider text-center border-b-2 cursor-pointer transition-colors ${
                      loginMethod === 'admin'
                        ? 'border-[#E31E24] text-[#E31E24]'
                        : 'border-transparent text-neutral-400 hover:text-neutral-600'
                    }`}
                  >
                    Admin
                  </button>
                </div>

                {loginMethod === 'email' ? (
                  <>
                    <EmailAuthForm
                      onSuccess={handleEmailSuccess}
                      showRegisterLink={false}
                    />
                    <p className="text-center text-xs text-neutral-400 mt-5">
                      New here?{' '}
                      <Link
                        to="/register"
                        onClick={handleClose}
                        className="text-[#E31E24] font-bold hover:underline"
                      >
                        Create an account
                      </Link>
                    </p>
                  </>
                ) : (
                  <AdminAuthForm onSuccess={handleAdminSuccess} />
                )}
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}

export default LoginModal;
