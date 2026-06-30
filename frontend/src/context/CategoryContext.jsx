import React, { createContext, useContext, useState, useEffect, useMemo, useCallback } from 'react';
import { categoryApi } from '../api/categoryApi';

const CategoryContext = createContext(null);

export function CategoryProvider({ children }) {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await categoryApi.getAll();
      setCategories(Array.isArray(response) ? response : []);
    } catch (err) {
      console.warn('Failed to load categories.', err);
      setError('Failed to load categories');
      setCategories([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  const createCategory = useCallback(async (data) => {
    const created = await categoryApi.create(data);
    setCategories((prev) => [...prev, created]);
    return created;
  }, []);

  const updateCategory = useCallback(async (id, data) => {
    const updated = await categoryApi.update(id, data);
    setCategories((prev) => prev.map((category) => (category.id === id ? updated : category)));
    return updated;
  }, []);

  const deleteCategory = useCallback(async (id) => {
    await categoryApi.delete(id);
    setCategories((prev) => prev.filter((category) => category.id !== id));
    return id;
  }, []);

  const value = useMemo(() => ({
    categories,
    loading,
    error,
    getCategories: loadCategories,
    createCategory,
    updateCategory,
    deleteCategory,
  }), [categories, loading, error, loadCategories, createCategory, updateCategory, deleteCategory]);

  return (
    <CategoryContext.Provider value={value}>
      {children}
    </CategoryContext.Provider>
  );
}

export function useCategoryContext() {
  const context = useContext(CategoryContext);
  if (!context) {
    throw new Error('useCategoryContext must be used within a CategoryProvider');
  }
  return context;
}

export default CategoryContext;
