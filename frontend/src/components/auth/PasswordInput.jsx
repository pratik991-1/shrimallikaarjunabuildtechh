import React, { useState } from 'react';
import { Lock, Eye, EyeOff } from 'lucide-react';

export function PasswordInput({
  label,
  value,
  onChange,
  placeholder = 'Enter password',
  disabled = false,
  required = false,
  minLength,
  autoComplete = 'current-password',
  id,
}) {
  const [visible, setVisible] = useState(false);

  return (
    <label className="flex flex-col gap-1.5" htmlFor={id}>
      {label && (
        <span className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider">{label}</span>
      )}
      <div className="flex items-center border border-neutral-200 rounded-lg px-3.5 gap-2 bg-neutral-50 focus-within:border-[#E31E24] focus-within:bg-white transition-all">
        <Lock className="w-4 h-4 text-neutral-400 shrink-0" />
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          className="w-full py-3 bg-transparent text-xs text-neutral-800 font-semibold focus:outline-none placeholder-neutral-400"
          disabled={disabled}
          required={required}
          minLength={minLength}
          autoComplete={autoComplete}
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          className="text-neutral-400 hover:text-neutral-600 p-0.5 cursor-pointer shrink-0"
          tabIndex={-1}
          aria-label={visible ? 'Hide password' : 'Show password'}
          disabled={disabled}
        >
          {visible ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
    </label>
  );
}

export default PasswordInput;
