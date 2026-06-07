import React, { useState, useRef, useEffect } from 'react';
import { useUser } from '../auth';
import { useTranslation } from '../i18n';
import Modal from './common/Modal';
import { Button } from './common/Button';
import { Spinner } from './common/Spinner';
import { useMarketplace } from '../marketplaceManager';
import { Order, Product } from '../types';

type AuthView = 'login' | 'signup';
type DashboardTab = 'listings' | 'cart' | 'orders';


const Profile: React.FC = () => {
  const { user, login, signup, logout, updateUser } = useUser();
  const { t, language, setLanguage } = useTranslation();
  
  const { 
    products, cart, orders, 
    removeFromCart, placeOrderFromCart,
    updateOrderStatus, deleteProduct, toggleProductAvailability,
    updateSellerDetails,
  } = useMarketplace();

  // Auth Modals
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authView, setAuthView] = useState<AuthView>('login');
  
  // Profile Modals
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDashboardModalOpen, setIsDashboardModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<DashboardTab>('listings');

  // Menu state
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  
  // Form states
  const [loginForm, setLoginForm] = useState({ name: '', password: '' });
  const [signupForm, setSignupForm] = useState({ name: '', contact: '', password: '', confirmPassword: '' });
  const [editForm, setEditForm] = useState({ name: '', contact: '' });
  const [rememberMe, setRememberMe] = useState(true);
  
  // Error states
  const [loginErrors, setLoginErrors] = useState({ form: '' });
  const [signupErrors, setSignupErrors] = useState({ name: '', contact: '', password: '', confirmPassword: '', form: '' });
  const [editErrors, setEditErrors] = useState({ name: '', contact: '', form: '' });
  
  const [isLoading, setIsLoading] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  
  // Reset auth forms and errors when modal is closed or view is changed
  useEffect(() => {
    if (isAuthModalOpen) {
      setLoginForm({ name: '', password: '' });
      setSignupForm({ name: '', contact: '', password: '', confirmPassword: '' });
      setLoginErrors({ form: '' });
      setSignupErrors({ name: '', contact: '', password: '', confirmPassword: '', form: '' });
      setIsLoading(false);
    }
  }, [isAuthModalOpen, authView]);

  // Effect to populate edit form when edit modal opens
  useEffect(() => {
    if (user && isEditModalOpen) {
        setEditForm({ name: user.name, contact: user.contact });
        setEditErrors({ name: '', contact: '', form: '' });
        setIsLoading(false);
    }
  }, [user, isEditModalOpen]);

  // Signup form validation
  const validateSignup = () => {
    const newErrors = { name: '', contact: '', password: '', confirmPassword: '', form: '' };
    let isValid = true;

    if (signupForm.name.trim().length < 3) {
      newErrors.name = t('validation.nameRequired');
      isValid = false;
    }
    const contactRegex = /^\+?[0-9]{10,}$|^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!contactRegex.test(signupForm.contact.trim())) {
      newErrors.contact = t('validation.contactInvalid');
      isValid = false;
    }
    if (signupForm.password.length < 6) {
        newErrors.password = t('validation.passwordShort');
        isValid = false;
    }
    if (signupForm.password !== signupForm.confirmPassword) {
        newErrors.confirmPassword = t('validation.passwordMismatch');
        isValid = false;
    }

    setSignupErrors(newErrors);
    return isValid;
  };

  // Edit profile form validation
  const validateEditForm = () => {
    const newErrors = { name: '', contact: '', form: '' };
    let isValid = true;

    if (editForm.name.trim().length < 3) {
        newErrors.name = t('validation.nameRequired');
        isValid = false;
    }
    const contactRegex = /^\+?[0-9]{10,}$|^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!contactRegex.test(editForm.contact.trim())) {
        newErrors.contact = t('validation.contactInvalid');
        isValid = false;
    }
    setEditErrors(newErrors);
    return isValid;
  };
  
  // Event handlers
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setLoginErrors({ form: '' });
    try {
      await login({ name: loginForm.name, password: loginForm.password }, rememberMe);
      setIsAuthModalOpen(false);
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        if (message.includes("Invalid")) {
            setLoginErrors({ form: t('validation.loginFailed') });
        } else {
            setLoginErrors({ form: message });
        }
    } finally {
        setIsLoading(false);
    }
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (validateSignup()) {
        setIsLoading(true);
        setSignupErrors(prev => ({ ...prev, form: '' }));
      try {
        await signup({
          name: signupForm.name,
          contact: signupForm.contact,
          password: signupForm.password
        });
        setIsAuthModalOpen(false);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        if(message.includes("exists")) {
            setSignupErrors(prev => ({ ...prev, form: t('validation.userExists') }));
        } else if (message.includes("reserved")) {
            setSignupErrors(prev => ({ ...prev, form: t('validation.usernameReserved') }));
        } else {
            setSignupErrors(prev => ({ ...prev, form: message }));
        }
      } finally {
        setIsLoading(false);
      }
    }
  };
  
  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (user && validateEditForm()) {
        setIsLoading(true);
        setEditErrors(prev => ({ ...prev, form: '' }));
        try {
            const oldUserName = user.name;
            const updatedUser = await updateUser({ name: editForm.name, contact: editForm.contact });
            updateSellerDetails(oldUserName, updatedUser);
            setIsEditModalOpen(false);
        } catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            if(message.includes("in use")) {
                setEditErrors(prev => ({ ...prev, form: t('validation.nameInUse') }));
            } else {
                setEditErrors(prev => ({ ...prev, form: message }));
            }
        } finally {
            setIsLoading(false);
        }
    }
  };

  const handleLoginFormChange = (e: React.ChangeEvent<HTMLInputElement>) => setLoginForm({ ...loginForm, [e.target.name]: e.target.value });
  const handleSignupFormChange = (e: React.ChangeEvent<HTMLInputElement>) => setSignupForm({ ...signupForm, [e.target.name]: e.target.value });
  const handleEditFormChange = (e: React.ChangeEvent<HTMLInputElement>) => setEditForm({ ...editForm, [e.target.name]: e.target.value });

  const toggleLanguage = () => {
    setLanguage(language === 'en' ? 'mr' : 'en');
    setIsMenuOpen(false);
  };
  
  // Close menu on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [menuRef]);
  
  const openDashboard = (tab: DashboardTab) => {
      setActiveTab(tab);
      setIsDashboardModalOpen(true);
      setIsMenuOpen(false);
  }

  // --- Render logic --- //

  if (user) {
    return (
      <>
        <div className="relative" ref={menuRef}>
          <button onClick={() => setIsMenuOpen(!isMenuOpen)} className="w-10 h-10 bg-green-600 text-white rounded-full flex items-center justify-center font-bold text-lg focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500">
            {user.name.charAt(0).toUpperCase()}
          </button>
          {isMenuOpen && (
            <div className="absolute right-0 mt-2 w-64 bg-white rounded-lg shadow-xl z-50 border border-gray-200">
              <div className="p-4 border-b">
                <div className="flex items-center justify-between">
                    <p className="font-bold text-gray-800">{user.name}</p>
                    {user.role === 'admin' && (
                        <span className="px-2 py-0.5 text-xs font-semibold text-red-800 bg-red-100 rounded-full">Admin</span>
                    )}
                </div>
                <p className="text-sm text-gray-500">{user.contact}</p>
              </div>
              <div className="p-2">
                  <button onClick={() => openDashboard('listings')} className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-md">{t('profile.myListings')}</button>
                  <button onClick={() => openDashboard('cart')} className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-md">{t('profile.myCart')}</button>
                  <button onClick={() => openDashboard('orders')} className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-md">{t('profile.myOrders')}</button>
                  <div className="h-px bg-gray-200 my-1"></div>
                  <button onClick={() => { setIsEditModalOpen(true); setIsMenuOpen(false); }} className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-md disabled:text-gray-400 disabled:hover:bg-white disabled:cursor-not-allowed" disabled={user.role === 'admin'}>
                    {t('profile.editProfile')}
                  </button>
                  <button onClick={toggleLanguage} className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded-md">{t('header.changeLanguage')} ({language === 'en' ? 'मराठी' : 'English'})</button>
                  <div className="h-px bg-gray-200 my-1"></div>
                  <button onClick={() => { logout(); setIsMenuOpen(false); }} className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 rounded-md font-medium">
                  {t('profile.logout')}
                  </button>
              </div>
            </div>
          )}
        </div>
        
        {/* User Dashboard Modal */}
        <ProfileDashboardModal 
            isOpen={isDashboardModalOpen} 
            onClose={() => setIsDashboardModalOpen(false)}
            activeTab={activeTab}
            setActiveTab={setActiveTab}
        />

        {/* Edit Profile Modal */}
        <Modal isOpen={isEditModalOpen} onClose={() => setIsEditModalOpen(false)} title={t('profile.editProfileTitle')}>
            <form onSubmit={handleEditSubmit} noValidate>
                {editErrors.form && <p className="text-red-600 text-sm mb-4 text-center">{editErrors.form}</p>}
                <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('profile.name')}</label>
                    <input type="text" name="name" value={editForm.name} onChange={handleEditFormChange} className={`w-full px-3 py-2 border bg-white text-black rounded-lg focus:outline-none focus:ring-2 ${editErrors.name ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-green-500'}`} />
                    {editErrors.name && <p className="text-red-600 text-xs mt-1">{editErrors.name}</p>}
                </div>
                <div className="mb-6">
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('profile.contact')}</label>
                    <input type="text" name="contact" value={editForm.contact} onChange={handleEditFormChange} className={`w-full px-3 py-2 border bg-white text-black rounded-lg focus:outline-none focus:ring-2 ${editErrors.contact ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-green-500'}`} />
                    {editErrors.contact && <p className="text-red-600 text-xs mt-1">{editErrors.contact}</p>}
                </div>
                <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading && <Spinner className="mr-2 h-4 w-4" />}
                    {t('profile.saveChanges')}
                </Button>
            </form>
        </Modal>
      </>
    );
  }

  // --- Render logic for logged-out users --- //
  const modalTitle = authView === 'login' ? t('profile.loginTitle') : t('profile.signupTitle');

  return (
    <>
      <div className="flex items-center gap-2">
        <Button onClick={() => { setAuthView('login'); setIsAuthModalOpen(true); }}>{t('profile.login')}</Button>
        <button onClick={toggleLanguage} className="bg-green-100 text-green-800 text-sm font-semibold px-3 py-2 rounded-full hover:bg-green-200 transition-colors duration-200">
            {language === 'en' ? 'मराठी' : 'English'}
        </button>
      </div>
      <Modal isOpen={isAuthModalOpen} onClose={() => setIsAuthModalOpen(false)} title={modalTitle}>
        {authView === 'login' ? (
             <form onSubmit={handleLoginSubmit} noValidate>
                 {loginErrors.form && <p className="text-red-600 text-sm mb-4 text-center">{loginErrors.form}</p>}
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('profile.name')}</label>
                  <input type="text" name="name" value={loginForm.name} onChange={handleLoginFormChange} className="w-full px-3 py-2 border bg-white text-black border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500" required />
                </div>
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-1">{t('profile.password')}</label>
                  <input type="password" name="password" value={loginForm.password} onChange={handleLoginFormChange} className="w-full px-3 py-2 border bg-white text-black border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500" required />
                </div>
                <div className="flex items-center justify-between mb-6">
                    <div className="flex items-center">
                        <input
                            id="remember-me"
                            name="remember-me"
                            type="checkbox"
                            checked={rememberMe}
                            onChange={(e) => setRememberMe(e.target.checked)}
                            className="h-4 w-4 text-green-600 focus:ring-green-500 border-gray-300 rounded"
                        />
                        <label htmlFor="remember-me" className="ml-2 block text-sm text-gray-700">
                            {t('profile.rememberMe')}
                        </label>
                    </div>
                </div>
                <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading && <Spinner className="mr-2 h-4 w-4" />}
                    {t('profile.login')}
                </Button>
                <p className="text-sm text-center mt-4">
                    {t('profile.noAccount')}{' '}
                    <button type="button" onClick={() => setAuthView('signup')} className="font-medium text-green-600 hover:underline">{t('profile.signup')}</button>
                </p>
            </form>
        ) : (
            <form onSubmit={handleSignupSubmit} noValidate>
                {signupErrors.form && <p className="text-red-600 text-sm mb-4 text-center">{signupErrors.form}</p>}
                <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('profile.name')}</label>
                    <input type="text" name="name" value={signupForm.name} onChange={handleSignupFormChange} className={`w-full px-3 py-2 border bg-white text-black rounded-lg focus:outline-none focus:ring-2 ${signupErrors.name ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-green-500'}`} />
                    {signupErrors.name && <p className="text-red-600 text-xs mt-1">{signupErrors.name}</p>}
                </div>
                 <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('profile.contact')}</label>
                    <input type="text" name="contact" value={signupForm.contact} onChange={handleSignupFormChange} className={`w-full px-3 py-2 border bg-white text-black rounded-lg focus:outline-none focus:ring-2 ${signupErrors.contact ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-green-500'}`} />
                    {signupErrors.contact && <p className="text-red-600 text-xs mt-1">{signupErrors.contact}</p>}
                </div>
                <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('profile.password')}</label>
                    <input type="password" name="password" value={signupForm.password} onChange={handleSignupFormChange} className={`w-full px-3 py-2 border bg-white text-black rounded-lg focus:outline-none focus:ring-2 ${signupErrors.password ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-green-500'}`} />
                    {signupErrors.password && <p className="text-red-600 text-xs mt-1">{signupErrors.password}</p>}
                </div>
                <div className="mb-6">
                    <label className="block text-sm font-medium text-gray-700 mb-1">{t('profile.confirmPassword')}</label>
                    <input type="password" name="confirmPassword" value={signupForm.confirmPassword} onChange={handleSignupFormChange} className={`w-full px-3 py-2 border bg-white text-black rounded-lg focus:outline-none focus:ring-2 ${signupErrors.confirmPassword ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-green-500'}`} />
                    {signupErrors.confirmPassword && <p className="text-red-600 text-xs mt-1">{signupErrors.confirmPassword}</p>}
                </div>
                <Button type="submit" className="w-full" disabled={isLoading}>
                    {isLoading && <Spinner className="mr-2 h-4 w-4" />}
                    {t('profile.signup')}
                </Button>
                 <p className="text-sm text-center mt-4">
                    {t('profile.hasAccount')}{' '}
                    <button type="button" onClick={() => setAuthView('login')} className="font-medium text-green-600 hover:underline">{t('profile.login')}</button>
                </p>
            </form>
        )}
      </Modal>
    </>
  );
};


// --- Profile Dashboard Modal Component --- //
interface ProfileDashboardModalProps {
    isOpen: boolean;
    onClose: () => void;
    activeTab: DashboardTab;
    setActiveTab: (tab: DashboardTab) => void;
}

const ProfileDashboardModal: React.FC<ProfileDashboardModalProps> = ({ isOpen, onClose, activeTab, setActiveTab }) => {
    const { t } = useTranslation();
    const { user } = useUser();
    const { products, cart, orders, removeFromCart, placeOrderFromCart, updateOrderStatus, deleteProduct, toggleProductAvailability } = useMarketplace();

    if (!isOpen || !user) return null;

    const tabs: { id: DashboardTab; label: string }[] = [
        { id: 'listings', label: t('profile.myListings') },
        { id: 'cart', label: t('profile.myCart') },
        { id: 'orders', label: t('profile.myOrders') },
    ];
    
    // Data for tabs
    const myListings = products.filter(p => p.seller.name === user.name);
    const cartItems = products.filter(p => cart.includes(p.id));
    const myPurchases = orders.filter(o => o.buyer.name === user.name).sort((a, b) => b.timestamp - a.timestamp);
    const incomingRequests = orders.filter(o => o.seller.name === user.name).sort((a, b) => b.timestamp - a.timestamp);

    const handlePlaceOrder = () => {
        placeOrderFromCart();
        alert(t('profile.orderPlaced'));
    }

    const StatusBadge: React.FC<{ status: Order['status'] }> = ({ status }) => {
        const styles = {
            pending: 'bg-yellow-100 text-yellow-800',
            accepted: 'bg-green-100 text-green-800',
            declined: 'bg-red-100 text-red-800',
            completed: 'bg-blue-100 text-blue-800',
        };
        return <span className={`px-2 py-1 text-xs font-medium rounded-full ${styles[status]}`}>{t(`profile.${status}`)}</span>
    }
    
    const AvailabilityToggle: React.FC<{ product: Product }> = ({ product }) => {
        if (product.listingType !== 'rent') return null;
        
        const isAvailable = product.isAvailable ?? true;

        return (
            <div className="mt-3 flex items-center justify-between">
                <span className={`text-sm font-medium ${isAvailable ? 'text-green-700' : 'text-gray-500'}`}>
                    {isAvailable ? t('profile.available') : t('profile.unavailable')}
                </span>
                <button
                    onClick={() => toggleProductAvailability(product.id)}
                    className={`relative inline-flex items-center h-6 rounded-full w-11 transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-green-500 ${isAvailable ? 'bg-green-600' : 'bg-gray-300'}`}
                >
                    <span className={`inline-block w-4 h-4 transform bg-white rounded-full transition-transform duration-300 ${isAvailable ? 'translate-x-6' : 'translate-x-1'}`} />
                </button>
            </div>
        )
    }

    return (
        <div 
            className="fixed inset-0 bg-black bg-opacity-60 z-50 flex justify-center items-center p-4 transition-opacity duration-300"
            onClick={onClose}
        >
            <div 
                className="bg-gray-50 rounded-xl shadow-2xl w-full max-w-4xl h-[90vh] flex flex-col"
                onClick={e => e.stopPropagation()}
            >
                <div className="flex justify-between items-center p-4 border-b">
                    <h2 className="text-xl font-bold text-gray-800">{t('profile.myDashboard')}</h2>
                    <button onClick={onClose} className="text-gray-400 hover:text-gray-800 text-3xl">&times;</button>
                </div>
                <div className="flex border-b">
                    {tabs.map(tab => (
                        <button 
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id)}
                            className={`px-6 py-3 font-semibold text-sm transition-colors duration-200 ${activeTab === tab.id ? 'text-green-600 border-b-2 border-green-600' : 'text-gray-500 hover:bg-gray-100'}`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
                <div className="flex-grow p-6 overflow-y-auto">
                    {/* My Listings */}
                    {activeTab === 'listings' && (
                        myListings.length > 0 ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {myListings.map(p => (
                                    <div key={p.id} className="bg-white rounded-lg shadow border p-4 flex flex-col">
                                        <img src={p.image} alt={p.name} className="w-full h-32 object-cover rounded mb-2"/>
                                        <div className="flex-grow">
                                            <h3 className="font-bold">{p.name}</h3>
                                            <p className="text-sm text-gray-500">{p.price}</p>
                                        </div>
                                        <div className="mt-2">
                                            <AvailabilityToggle product={p} />
                                            <div className="flex gap-2 mt-3 pt-3 border-t">
                                                <Button className="w-full text-xs !py-1 !px-2 !bg-blue-600 hover:!bg-blue-700">Edit</Button>
                                                <Button onClick={() => deleteProduct(p.id)} className="w-full text-xs !py-1 !px-2 !bg-red-600 hover:!bg-red-700">Delete</Button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : <p className="text-center text-gray-500">{t('profile.emptyListings')}</p>
                    )}

                    {/* My Cart */}
                    {activeTab === 'cart' && (
                        cartItems.length > 0 ? (
                            <div>
                                <ul className="space-y-4">
                                    {cartItems.map(item => (
                                        <li key={item.id} className="flex items-center justify-between bg-white p-3 rounded-lg shadow border">
                                            <div className="flex items-center gap-4">
                                                <img src={item.image} alt={item.name} className="w-16 h-16 object-cover rounded"/>
                                                <div>
                                                    <h4 className="font-semibold">{item.name}</h4>
                                                    <p className="text-sm text-gray-600">{item.price}</p>
                                                </div>
                                            </div>
                                            <Button onClick={() => removeFromCart(item.id)} className="!bg-red-100 hover:!bg-red-200 !text-red-700 text-sm">{t('marketplace.removeFromCart')}</Button>
                                        </li>
                                    ))}
                                </ul>
                                <Button onClick={handlePlaceOrder} className="w-full mt-6">{t('profile.requestToBuy')}</Button>
                            </div>
                        ) : <p className="text-center text-gray-500">{t('profile.emptyCart')}</p>
                    )}
                    
                    {/* My Orders */}
                    {activeTab === 'orders' && (
                        <div className="space-y-8">
                            <div>
                                <h3 className="text-lg font-bold mb-4">{t('profile.purchases')}</h3>
                                {myPurchases.length > 0 ? (
                                    <div className="space-y-3">
                                        {myPurchases.map(o => (
                                            <div key={o.id} className="bg-white p-3 rounded-lg shadow border flex justify-between items-center">
                                                <div>
                                                    <p className="font-semibold">{o.product.name}</p>
                                                    <p className="text-sm text-gray-500">{t('profile.seller')}: {o.seller.name}</p>
                                                </div>
                                                <StatusBadge status={o.status}/>
                                            </div>
                                        ))}
                                    </div>
                                ) : <p className="text-gray-500">{t('profile.emptyOrders')}</p>}
                            </div>
                             <div>
                                <h3 className="text-lg font-bold mb-4">{t('profile.requests')}</h3>
                                {incomingRequests.length > 0 ? (
                                    <div className="space-y-3">
                                        {incomingRequests.map(o => (
                                            <div key={o.id} className="bg-white p-3 rounded-lg shadow border">
                                                <div className="flex justify-between items-center">
                                                    <div>
                                                        <p className="font-semibold">{o.product.name}</p>
                                                        <p className="text-sm text-gray-500">{t('profile.buyer')}: {o.buyer.name} ({o.buyer.contact})</p>
                                                    </div>
                                                    <StatusBadge status={o.status}/>
                                                </div>
                                                {o.status === 'pending' && (
                                                    <div className="flex gap-2 mt-3 pt-3 border-t">
                                                        <Button onClick={() => updateOrderStatus(o.id, 'accepted')} className="text-sm w-full">{t('profile.accept')}</Button>
                                                        <Button onClick={() => updateOrderStatus(o.id, 'declined')} className="text-sm w-full !bg-gray-200 hover:!bg-gray-300 !text-gray-800">{t('profile.decline')}</Button>
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                ) : <p className="text-gray-500">{t('profile.emptyOrders')}</p>}
                            </div>
                        </div>
                    )}

                </div>
            </div>
        </div>
    )
}

export default Profile;