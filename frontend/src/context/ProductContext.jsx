import React, { createContext, useState, useEffect, useContext, useMemo, useCallback } from 'react';
import { productApi } from '../api/productApi';

export const ProductContext = createContext();

export function ProductProvider({ children }) {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const response = await productApi.getAll({ view: 'card' });
      setProducts(Array.isArray(response) ? response : []);
    } catch (error) {
      console.warn('Failed to load products from API.', error);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const addProduct = useCallback(async (product) => {
    const created = await productApi.create(product);
    await loadProducts();
    return created;
  }, [loadProducts]);

  const updateProduct = useCallback(async (id, data) => {
    const updated = await productApi.update(id, data);
    setProducts((prev) => prev.map((product) => (product.id === id ? { ...product, ...updated } : product)));
    return updated;
  }, []);

  const deleteProduct = useCallback(async (id) => {
    try {
      await productApi.delete(id);
      setProducts((prev) => prev.filter((product) => product.id !== id));
      return { success: true };
    } catch (error) {
      if (error?.response?.status === 404) {
        setProducts((prev) => prev.filter((product) => product.id !== id));
        return { success: true };
      }
      console.error('Delete product failed:', error?.response?.data || error.message);
      throw error;
    }
  }, []);

  const value = useMemo(() => ({
    products,
    setProducts,
    loading,
    addProduct,
    updateProduct,
    deleteProduct,
    reloadProducts: loadProducts,
  }), [products, loading, addProduct, updateProduct, deleteProduct, loadProducts]);

  return (
    <ProductContext.Provider value={value}>
      {children}
    </ProductContext.Provider>
  );
}

export function useProductContext() {
  const context = useContext(ProductContext);
  if (!context) {
    throw new Error('useProductContext must be used within a ProductProvider');
  }
  return context;
}

export default ProductContext;
