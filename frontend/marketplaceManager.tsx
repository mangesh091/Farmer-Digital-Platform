import React, { createContext, useState, useContext, ReactNode, useEffect } from 'react';
import { Product, Order, User } from './types';
import { useUser } from './auth';

interface MarketplaceContextType {
  products: Product[];
  cart: number[];
  orders: Order[];
  addToCart: (productId: number) => void;
  removeFromCart: (productId: number) => void;
  placeOrderFromCart: () => void;
  updateOrderStatus: (orderId: number, status: Order['status']) => void;
  addProduct: (productData: Omit<Product, 'id' | 'seller'>) => void;
  updateProduct: (productData: Product) => void;
  deleteProduct: (productId: number) => void;
  toggleProductAvailability: (productId: number) => void;
  updateSellerDetails: (oldName: string, newUser: User) => void;
}

const MarketplaceContext = createContext<MarketplaceContextType | undefined>(undefined);

// Mock Users
const user1: User = { name: 'Anil Kadam', contact: '9876543210' };
const user2: User = { name: 'Sunita Agro', contact: 'sunitagro@example.com' };
const user3: User = { name: 'Kisan Tools', contact: 'contact@kisantools.com' };
const user4: User = { name: 'Rajesh Pawar', contact: '9123456789' };

// Mock data for marketplace products - used as a fallback
const initialProducts: Product[] = [
    { id: 1, name: 'Power Tiller', description: '5 HP power tiller, 2 years old, good condition.', price: '₹35,000', category: 'machinery', seller: user1, location: 'Satara', image: 'https://images.unsplash.com/photo-1621370500146-a678248679b3?q=80&w=1770&auto=format=fit=crop', listingType: 'sell', isAvailable: true },
    { id: 2, name: 'Organic Manure', description: 'High-quality vermicompost, rich in nutrients.', price: '₹500 / 50kg bag', category: 'supplies', seller: user2, location: 'Pune', image: 'https://images.unsplash.com/photo-1591800233912-299242d5a71b?q=80&w=1770&auto=format=fit=crop', listingType: 'sell', isAvailable: true },
    { id: 3, name: 'Hand Sickle', description: 'Durable and sharp sickle for harvesting.', price: '₹250', category: 'tools', seller: user3, location: 'Nashik', image: 'https://images.unsplash.com/photo-1523348837708-15d4a09cfac2?q=80&w=1770&auto=format=fit=crop', listingType: 'sell', isAvailable: true },
    { id: 4, name: 'Tractor', description: 'John Deere 5050D, 4 years old, available for daily rental.', price: '₹2,000 / day', category: 'machinery', seller: user4, location: 'Baramati', image: 'https://images.unsplash.com/photo-1563729934270-b1d830b91653?q=80&w=1827&auto=format=fit=crop', listingType: 'rent', isAvailable: true },
    { id: 5, name: 'Water Pump', description: '5HP water pump, ideal for small farms.', price: '₹8,000', category: 'machinery', seller: user1, location: 'Pune', image: 'https://images.unsplash.com/photo-1627389803373-3561b8b28315?q=80&w=1770&auto=format=fit=crop', listingType: 'sell', isAvailable: true },
    { id: 6, name: 'Knapsack Sprayer', description: '16L manual sprayer for pesticides and fertilizers.', price: '₹1,200', category: 'tools', seller: user2, location: 'Kolhapur', image: 'https://images.unsplash.com/photo-1622329383486-112341398c8c?q=80&w=1770&auto=format=fit=crop', listingType: 'sell', isAvailable: true },
    { id: 7, name: 'Soybean Seeds', description: 'Certified high-yield soybean seeds for Kharif season.', price: '₹2,500 / 20kg bag', category: 'supplies', seller: user3, location: 'Latur', image: 'https://images.unsplash.com/photo-1615154050239-58674a97fac4?q=80&w=1770&auto=format=fit=crop', listingType: 'sell', isAvailable: true },
];


export const MarketplaceProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { user } = useUser();

  const [products, setProducts] = useState<Product[]>(() => {
    try {
        const stored = localStorage.getItem('krushiSetuProducts');
        return stored ? JSON.parse(stored) : initialProducts;
    } catch (e) { return initialProducts; }
  });
  
  const [cart, setCart] = useState<number[]>(() => {
    try {
        const stored = localStorage.getItem('krushiSetuCart');
        return stored ? JSON.parse(stored) : [];
    } catch (e) { return []; }
  });

  const [orders, setOrders] = useState<Order[]>(() => {
    try {
        const stored = localStorage.getItem('krushiSetuOrders');
        return stored ? JSON.parse(stored) : [];
    } catch (e) { return []; }
  });

  useEffect(() => {
    localStorage.setItem('krushiSetuProducts', JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem('krushiSetuCart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem('krushiSetuOrders', JSON.stringify(orders));
  }, [orders]);

  const addToCart = (productId: number) => {
    if (!cart.includes(productId)) {
        setCart(prevCart => [...prevCart, productId]);
    }
  };
  
  const removeFromCart = (productId: number) => {
    setCart(prevCart => prevCart.filter(id => id !== productId));
  };

  const placeOrderFromCart = () => {
    if (!user) {
        alert("Please log in to place an order.");
        return;
    }

    const newOrders: Order[] = cart.map(productId => {
        const product = products.find(p => p.id === productId);
        if (!product) return null;
        return {
            id: Date.now() + Math.random(),
            buyer: user,
            seller: product.seller,
            product,
            status: 'pending',
            timestamp: Date.now()
        };
    }).filter((order): order is Order => order !== null);

    setOrders(prevOrders => [...prevOrders, ...newOrders]);
    setCart([]); // Clear the cart
  };

  const updateOrderStatus = (orderId: number, status: Order['status']) => {
    setOrders(prevOrders => prevOrders.map(o => o.id === orderId ? { ...o, status } : o));
  };
  
  const addProduct = (productData: Omit<Product, 'id' | 'seller'>) => {
    if (!user) {
      alert("Please log in to list an item.");
      return;
    }
    const newProduct: Product = {
        ...productData,
        id: Date.now(),
        seller: user,
        isAvailable: true, // Default to available
    };
    setProducts(prev => [newProduct, ...prev]);
  };
  
  const updateProduct = (updatedProductData: Product) => {
    setProducts(prev => prev.map(p => p.id === updatedProductData.id ? updatedProductData : p));
  };
  
  const deleteProduct = (productId: number) => {
    setProducts(prev => prev.filter(p => p.id !== productId));
  };
  
  const toggleProductAvailability = (productId: number) => {
    setProducts(prev => prev.map(p => {
        if (p.id === productId && p.listingType === 'rent') {
            return { ...p, isAvailable: !(p.isAvailable ?? true) };
        }
        return p;
    }));
  };

  const updateSellerDetails = (oldName: string, newUser: User) => {
    setProducts(prev => prev.map(p => {
        if (p.seller.name.toLowerCase() === oldName.toLowerCase()) {
            return { ...p, seller: { ...p.seller, name: newUser.name, contact: newUser.contact } };
        }
        return p;
    }));

    setOrders(prevOrders => prevOrders.map(o => {
        const updatedOrder = { ...o };
        if (o.buyer.name.toLowerCase() === oldName.toLowerCase()) {
            updatedOrder.buyer = { ...updatedOrder.buyer, name: newUser.name, contact: newUser.contact };
        }
        if (o.seller.name.toLowerCase() === oldName.toLowerCase()) {
            updatedOrder.seller = { ...updatedOrder.seller, name: newUser.name, contact: newUser.contact };
        }
        return updatedOrder;
    }));
  };
  
  return (
    <MarketplaceContext.Provider value={{ products, cart, orders, addToCart, removeFromCart, placeOrderFromCart, updateOrderStatus, addProduct, updateProduct, deleteProduct, toggleProductAvailability, updateSellerDetails }}>
      {children}
    </MarketplaceContext.Provider>
  );
};

export const useMarketplace = (): MarketplaceContextType => {
  const context = useContext(MarketplaceContext);
  if (!context) {
    throw new Error('useMarketplace must be used within a MarketplaceProvider');
  }
  return context;
};