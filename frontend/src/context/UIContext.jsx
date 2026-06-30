import React, { createContext, useState, useContext, useCallback, useMemo } from 'react';

const UIContext = createContext();

export function UIProvider({ children }) {
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isLoginOpen, setIsLoginOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const openCart = useCallback(() => setIsCartOpen(true), []);
  const closeCart = useCallback(() => setIsCartOpen(false), []);

  const value = useMemo(() => ({
    isCartOpen,
    setIsCartOpen,
    openCart,
    closeCart,
    isLoginOpen,
    setIsLoginOpen,
    isMobileMenuOpen,
    setIsMobileMenuOpen,
  }), [isCartOpen, isLoginOpen, isMobileMenuOpen, openCart, closeCart]);

  return (
    <UIContext.Provider value={value}>
      {children}
    </UIContext.Provider>
  );
}

export function useUI() {
  const context = useContext(UIContext);
  if (!context) {
    throw new Error('useUI must be used within a UIProvider');
  }
  return context;
}
export default UIContext;
