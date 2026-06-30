import React, { createContext, useState, useContext, useMemo, useEffect, useRef, useCallback } from 'react';

import { ProductContext } from './ProductContext';

import { useAuthContext } from './AuthContext';

import { cartApi } from '../api/cartApi';



const CartContext = createContext();



function mapApiItems(items = []) {

  return items.map((item) => ({

    productId: item.productId,

    quantity: item.quantity,

  }));

}



function buildNextCartItems(prev, productId, quantity, mode = 'add') {

  const existing = prev.find((item) => item.productId === productId);



  if (mode === 'set') {

    if (existing) {

      return prev.map((item) =>

        item.productId === productId ? { ...item, quantity } : item

      );

    }

    return [...prev, { productId, quantity }];

  }



  if (existing) {

    return prev.map((item) =>

      item.productId === productId

        ? { ...item, quantity: item.quantity + quantity }

        : item

    );

  }



  return [...prev, { productId, quantity }];

}



export function CartProvider({ children }) {

  const [cartItems, setCartItems] = useState([]);

  const [loading, setLoading] = useState(false);

  const [addingProductId, setAddingProductId] = useState(null);

  const { isAuthenticated } = useAuthContext();

  const { products } = useContext(ProductContext) || { products: [] };

  const wasAuthenticated = useRef(false);

  const cartItemsRef = useRef(cartItems);

  const cartRequestId = useRef(0);

  const inFlightCartOps = useRef(new Set());



  cartItemsRef.current = cartItems;



  const applyCartItems = useCallback((items) => {

    cartRequestId.current += 1;

    setCartItems(items);

  }, []);



  const loadCart = useCallback(async () => {

    if (!isAuthenticated) return;



    const requestId = cartRequestId.current;

    setLoading(true);



    try {

      const data = await cartApi.get();

      if (requestId !== cartRequestId.current) return;

      setCartItems(mapApiItems(data.items));

    } catch (error) {

      console.warn('Failed to load cart from API', error);

    } finally {

      if (requestId === cartRequestId.current) {

        setLoading(false);

      }

    }

  }, [isAuthenticated]);



  const mergeGuestCart = useCallback(async (guestItems) => {

    const serverCart = await cartApi.get();

    const serverMap = Object.fromEntries(

      serverCart.items.map((item) => [item.productId, item.quantity])

    );



    for (const item of guestItems) {

      const mergedQty = (serverMap[item.productId] || 0) + item.quantity;

      if (serverMap[item.productId]) {

        await cartApi.updateItem(item.productId, mergedQty);

      } else {

        await cartApi.addItem(item.productId, item.quantity);

      }

      serverMap[item.productId] = mergedQty;

    }

  }, []);



  useEffect(() => {

    const syncCart = async () => {

      if (isAuthenticated) {

        const justLoggedIn = !wasAuthenticated.current;



        if (justLoggedIn) {

          const guestItems = cartItemsRef.current;

          if (guestItems.length > 0) {

            try {

              await mergeGuestCart(guestItems);

            } catch (error) {

              console.warn('Failed to merge guest cart', error);

            }

          }

        }



        await loadCart();

      } else if (wasAuthenticated.current) {

        cartRequestId.current += 1;

        setCartItems([]);

      }



      wasAuthenticated.current = isAuthenticated;

    };



    syncCart();

  }, [isAuthenticated, loadCart, mergeGuestCart]);



  const mutateCart = useCallback((productId, quantity, mode = 'add') => {

    cartRequestId.current += 1;

    const nextItems = buildNextCartItems(cartItemsRef.current, productId, quantity, mode);

    setCartItems(nextItems);

    return nextItems;

  }, []);



  const addToCart = useCallback(async (product, quantity = 1) => {

    const productId = product && typeof product === 'object' ? product.id : product;

    if (!productId || quantity < 1) return false;



    const opKey = `add:${productId}`;

    if (inFlightCartOps.current.has(opKey)) return false;



    inFlightCartOps.current.add(opKey);

    setAddingProductId(productId);

    mutateCart(productId, quantity, 'add');



    if (!isAuthenticated) {

      inFlightCartOps.current.delete(opKey);

      setAddingProductId(null);

      return true;

    }



    try {

      const data = await cartApi.addItem(productId, quantity);

      applyCartItems(mapApiItems(data.items));

      return true;

    } catch (error) {

      console.error('Failed to add to cart', error);

      await loadCart();

      return false;

    } finally {

      inFlightCartOps.current.delete(opKey);

      setAddingProductId(null);

    }

  }, [isAuthenticated, mutateCart, applyCartItems, loadCart]);



  const setCartQuantity = useCallback(async (product, quantity = 1) => {

    const productId = product && typeof product === 'object' ? product.id : product;

    if (!productId || quantity < 1) return false;



    const opKey = `set:${productId}`;

    if (inFlightCartOps.current.has(opKey)) return false;



    inFlightCartOps.current.add(opKey);

    setAddingProductId(productId);

    mutateCart(productId, quantity, 'set');



    if (!isAuthenticated) {

      inFlightCartOps.current.delete(opKey);

      setAddingProductId(null);

      return true;

    }



    try {

      const data = await cartApi.setItem(productId, quantity);

      applyCartItems(mapApiItems(data.items));

      return true;

    } catch (error) {

      console.error('Failed to set cart quantity', error);

      await loadCart();

      return false;

    } finally {

      inFlightCartOps.current.delete(opKey);

      setAddingProductId(null);

    }

  }, [isAuthenticated, mutateCart, applyCartItems, loadCart]);



  const removeFromCart = useCallback(async (productId) => {

    if (isAuthenticated) {

      cartRequestId.current += 1;

      setCartItems((prev) => prev.filter((item) => item.productId !== productId));



      try {

        const data = await cartApi.removeItem(productId);

        applyCartItems(mapApiItems(data.items));

      } catch (error) {

        console.error('Failed to remove cart item', error);

        await loadCart();

      }

      return;

    }



    setCartItems((prev) => prev.filter((item) => item.productId !== productId));

  }, [isAuthenticated, applyCartItems, loadCart]);



  const getMaxQuantity = useCallback((productId) => {

    const product = products.find((p) => p.id === productId);

    return Math.max(1, product?.stock ?? 99);

  }, [products]);



  const updateQuantity = useCallback(async (productId, quantity) => {

    if (quantity < 1) {

      await removeFromCart(productId);

      return;

    }



    const cappedQty = Math.min(quantity, getMaxQuantity(productId));



    cartRequestId.current += 1;

    setCartItems((prev) =>

      prev.map((item) => (item.productId === productId ? { ...item, quantity: cappedQty } : item))

    );



    if (!isAuthenticated) return;



    try {

      const data = await cartApi.updateItem(productId, cappedQty);

      applyCartItems(mapApiItems(data.items));

    } catch (error) {

      console.error('Failed to update cart item', error);

      await loadCart();

    }

  }, [isAuthenticated, getMaxQuantity, applyCartItems, loadCart, removeFromCart]);



  const clearCart = useCallback(async () => {
    applyCartItems([]);
    if (!isAuthenticated) return;
    try {
      await cartApi.clear();
    } catch (error) {
      console.error('Failed to clear cart', error);
    }
  }, [isAuthenticated, applyCartItems]);



  const detailedCartItems = useMemo(() => {

    return cartItems.map((item) => {

      const product = products.find((p) => p.id === item.productId);

      const price = Number(product?.price) || 0;

      return {

        ...item,

        product,

        id: item.productId,

        title: product?.title || 'Unknown Product',

        image: product?.image || '',

        price,

        lineTotal: price * item.quantity,

        category: product?.category || '',

      };

    });

  }, [cartItems, products]);



  const cartCount = useMemo(

    () => cartItems.reduce((acc, item) => acc + item.quantity, 0),

    [cartItems]

  );



  const cartTotal = useMemo(

    () => detailedCartItems.reduce((acc, item) => acc + item.lineTotal, 0),

    [detailedCartItems]

  );



  const value = useMemo(() => ({

    cartItems: detailedCartItems,

    rawCartItems: cartItems,

    addToCart,

    setCartQuantity,

    removeFromCart,

    updateQuantity,

    clearCart,

    reloadCart: loadCart,

    cartCount,

    cartTotal,

    loading,

    addingProductId,

  }), [

    detailedCartItems,

    cartItems,

    addToCart,

    setCartQuantity,

    removeFromCart,

    updateQuantity,

    clearCart,

    loadCart,

    cartCount,

    cartTotal,

    loading,

    addingProductId,

  ]);



  return (

    <CartContext.Provider value={value}>

      {children}

    </CartContext.Provider>

  );

}



export function useCart() {

  const context = useContext(CartContext);

  if (!context) {

    throw new Error('useCart must be used within a CartProvider');

  }

  return context;

}



export default CartContext;

