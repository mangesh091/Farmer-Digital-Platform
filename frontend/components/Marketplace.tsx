import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Product, ProductCategory, User, ListingType } from '../types';
import { Card } from './common/Card';
import { Button } from './common/Button';
import { useTranslation } from '../i18n';
import { useUser } from '../auth';
import Modal from './common/Modal';
import { generateProductImage, getCityFromCoords } from '../services/geminiService';
import { Spinner } from './common/Spinner';
import { useMarketplace } from '../marketplaceManager';

const Marketplace: React.FC = () => {
    const { products, cart, addToCart } = useMarketplace();
    const [searchTerm, setSearchTerm] = useState('');
    const [locationFilter, setLocationFilter] = useState('');
    const [selectedCategory, setSelectedCategory] = useState<ProductCategory>('all');
    const [selectedListingType, setSelectedListingType] = useState<'all' | ListingType>('all');
    
    // State for modals
    const [isListModalOpen, setListModalOpen] = useState(false);
    const [isEditModalOpen, setEditModalOpen] = useState(false);
    const [isDeleteModalOpen, setDeleteModalOpen] = useState(false);
    const [isContactModalOpen, setContactModalOpen] = useState(false);
    const [viewingSeller, setViewingSeller] = useState<User | null>(null);

    const [editingItem, setEditingItem] = useState<Product | null>(null);
    const [itemToDelete, setItemToDelete] = useState<Product | null>(null);
    const [contactProduct, setContactProduct] = useState<Product | null>(null);
    const [newItem, setNewItem] = useState({ name: '', description: '', price: '', location: '', category: 'tools' as ProductCategory, listingType: 'sell' as ListingType, image: 'https://images.unsplash.com/photo-1542844324-526487e45447?q=80&w=1770&auto=format&fit=crop'});
    const [errors, setErrors] = useState({ name: '', description: '', price: '', location: '' });
    
    const [isGeneratingImage, setIsGeneratingImage] = useState(false);
    const [imageGenError, setImageGenError] = useState('');
    const [isFetchingLocation, setIsFetchingLocation] = useState(false);
    const [locationError, setLocationError] = useState('');
    const [isCopied, setIsCopied] = useState(false);

    const fileInputRef = useRef<HTMLInputElement>(null);


    const { t } = useTranslation();
    const { user } = useUser();
    const { addProduct, updateProduct, deleteProduct } = useMarketplace();


    useEffect(() => {
        if (isListModalOpen || isEditModalOpen) {
            setImageGenError('');
            setLocationError('');
        }
    }, [isListModalOpen, isEditModalOpen]);


    const filteredProducts = useMemo(() => {
        return products.filter(product => {
            const matchesCategory = selectedCategory === 'all' || product.category === selectedCategory;
            const matchesListingType = selectedListingType === 'all' || product.listingType === selectedListingType;
            const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase()) || product.description.toLowerCase().includes(searchTerm.toLowerCase());
            const matchesLocation = product.location.toLowerCase().includes(locationFilter.toLowerCase());
            return matchesCategory && matchesSearch && matchesListingType && matchesLocation;
        });
    }, [products, searchTerm, selectedCategory, selectedListingType, locationFilter]);
    
    const otherItemsFromSeller = useMemo(() => {
        if (!contactProduct) return [];
        return products.filter(p => p.seller.name === contactProduct.seller.name && p.id !== contactProduct.id);
    }, [contactProduct, products]);
    
    const sellerListings = useMemo(() => {
        if (!viewingSeller) return [];
        return products.filter(p => p.seller.name === viewingSeller.name);
    }, [viewingSeller, products]);


    const categories: { key: ProductCategory; label: string }[] = [
        { key: 'all', label: t('marketplace.all') },
        { key: 'tools', label: t('marketplace.tools') },
        { key: 'machinery', label: t('marketplace.machinery') },
        { key: 'supplies', label: t('marketplace.supplies') },
    ];

    const listingTypes: { key: 'all' | ListingType; label: string }[] = [
        { key: 'all', label: t('marketplace.all') },
        { key: 'sell', label: t('marketplace.forSale') },
        { key: 'rent', label: t('marketplace.forRent') },
    ];
    
    const validateItem = (item: typeof newItem | Product) => {
        const newErrors = { name: '', description: '', price: '', location: '' };
        let isValid = true;
        if (item.name.trim().length < 5) {
            newErrors.name = t('validation.productNameShort');
            isValid = false;
        }
        if (item.description.trim().length < 15) {
            newErrors.description = t('validation.productDescShort');
            isValid = false;
        }
        if (!item.price.trim()) {
            newErrors.price = t('validation.priceRequired');
            isValid = false;
        }
        if (!item.location.trim()) {
            newErrors.location = t('validation.locationRequired');
            isValid = false;
        }
        setErrors(newErrors);
        return isValid;
    }

    const handleNewItemSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (user && validateItem(newItem)) {
            addProduct(newItem);
            setListModalOpen(false);
            setNewItem({ name: '', description: '', price: '', location: '', category: 'tools', listingType: 'sell', image: 'https://images.unsplash.com/photo-1542844324-526487e45447?q=80&w=1770&auto=format&fit=crop'});
        }
    };
    
    const handleEditClick = (product: Product) => {
        setEditingItem(product);
        setErrors({ name: '', description: '', price: '', location: '' });
        setEditModalOpen(true);
    };

    const handleEditItemSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (user && editingItem && validateItem(editingItem)) {
            updateProduct(editingItem);
            setEditModalOpen(false);
            setEditingItem(null);
        }
    };
    
    const handleDeleteClick = (product: Product) => {
        setItemToDelete(product);
        setDeleteModalOpen(true);
    };

    const handleDeleteConfirm = () => {
        if (itemToDelete) {
            deleteProduct(itemToDelete.id);
            setDeleteModalOpen(false);
            setItemToDelete(null);
        }
    };
    
    const handleGenerateNewItemImage = async () => {
        setIsGeneratingImage(true);
        setImageGenError('');
        try {
            const imageData = await generateProductImage(newItem.name, newItem.description);
            setNewItem({ ...newItem, image: `data:image/png;base64,${imageData}` });
        } catch (error) {
            setImageGenError('Failed to generate image. Please try again.');
        } finally {
            setIsGeneratingImage(false);
        }
    };

    const handleGenerateEditItemImage = async () => {
        if (!editingItem) return;
        setIsGeneratingImage(true);
        setImageGenError('');
        try {
            const imageData = await generateProductImage(editingItem.name, editingItem.description);
            setEditingItem({ ...editingItem, image: `data:image/png;base64,${imageData}` });
        } catch (error) {
            setImageGenError('Failed to generate image. Please try again.');
        } finally {
            setIsGeneratingImage(false);
        }
    };

    const handleUseCurrentLocation = async (mode: 'new' | 'edit') => {
        setIsFetchingLocation(true);
        setLocationError('');
        navigator.geolocation.getCurrentPosition(
            async (position) => {
                try {
                    const city = await getCityFromCoords(position.coords);
                    if (mode === 'new') {
                        setNewItem(prev => ({ ...prev, location: city }));
                    } else if (editingItem) {
                        setEditingItem(prev => ({ ...prev!, location: city }));
                    }
                } catch (err) {
                    setLocationError(t('marketplace.form.locationPermissionDenied'));
                } finally {
                    setIsFetchingLocation(false);
                }
            },
            (error) => {
                console.error("Geolocation error:", error);
                setLocationError(t('marketplace.form.locationPermissionDenied'));
                setIsFetchingLocation(false);
            },
            { timeout: 10000, enableHighAccuracy: true }
        );
    };

    const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>, mode: 'new' | 'edit') => {
        const file = event.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                const base64String = reader.result as string;
                if (mode === 'new') {
                    setNewItem(prev => ({...prev, image: base64String}));
                } else if (editingItem) {
                    setEditingItem(prev => ({...prev!, image: base64String}));
                }
            };
            reader.readAsDataURL(file);
        }
    };

    const triggerFileSelect = () => fileInputRef.current?.click();
    
    const handleContactClick = (product: Product) => {
        setContactProduct(product);
        setContactModalOpen(true);
    };
    
    const handleCopyContact = (contact: string) => {
        navigator.clipboard.writeText(contact).then(() => {
            setIsCopied(true);
            setTimeout(() => setIsCopied(false), 2000);
        });
    };
    
    const handleViewProfile = (seller: User) => {
        setContactModalOpen(false);
        setViewingSeller(seller);
    };

    return (
        <div>
            <div className="text-center mb-8">
                <h1 className="text-4xl font-extrabold text-gray-800">{t('marketplace.title')}</h1>
                <p className="text-lg text-gray-600 mt-1">{t('marketplace.tagline')}</p>
            </div>

            {/* Filters and Actions */}
            <Card className="p-4 mb-8">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-center">
                    <input
                        type="text"
                        placeholder={t('marketplace.searchPlaceholder')}
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="w-full px-3 py-2 border bg-white text-black rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 lg:col-span-2"
                    />
                    <input
                        type="text"
                        placeholder={t('marketplace.filterByLocation')}
                        value={locationFilter}
                        onChange={(e) => setLocationFilter(e.target.value)}
                        className="w-full px-3 py-2 border bg-white text-black rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                     {user && <Button onClick={() => setListModalOpen(true)} className="w-full">{t('marketplace.listItem')}</Button>}
                </div>
                 <div className="flex flex-col md:flex-row gap-4 mt-4">
                    <div className="flex-1">
                        <label className="text-sm font-medium text-gray-600 mb-1 block">{t('marketplace.form.category')}</label>
                        <select
                            value={selectedCategory}
                            onChange={(e) => setSelectedCategory(e.target.value as ProductCategory)}
                            className="w-full px-3 py-2 border bg-white text-black rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                        >
                            {categories.map(c => <option key={c.key} value={c.key}>{c.label}</option>)}
                        </select>
                    </div>
                    <div className="flex-1">
                        <label className="text-sm font-medium text-gray-600 mb-1 block">{t('marketplace.form.listingType')}</label>
                        <select
                            value={selectedListingType}
                            onChange={(e) => setSelectedListingType(e.target.value as 'all' | ListingType)}
                            className="w-full px-3 py-2 border bg-white text-black rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                        >
                            {listingTypes.map(lt => <option key={lt.key} value={lt.key}>{lt.label}</option>)}
                        </select>
                    </div>
                </div>
            </Card>

            {/* Products Grid */}
            {filteredProducts.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                    {filteredProducts.map(product => (
                        <Card key={product.id} className="flex flex-col overflow-hidden group">
                            <div className="relative h-48 overflow-hidden">
                                <img src={product.image} alt={product.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300" />
                                {product.listingType === 'rent' && !product.isAvailable && (
                                    <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                                        <span className="text-white font-bold text-lg bg-black/70 px-4 py-2 rounded-lg">{t('marketplace.unavailable')}</span>
                                    </div>
                                )}
                                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all duration-300"></div>
                                <span className={`absolute top-2 right-2 px-2 py-1 text-xs font-semibold rounded-full text-white ${product.listingType === 'sell' ? 'bg-green-600' : 'bg-blue-500'}`}>
                                    {product.listingType === 'sell' ? t('marketplace.forSale') : t('marketplace.forRent')}
                                </span>
                            </div>
                            <div className="p-4 flex flex-col flex-grow">
                                <h3 className="text-lg font-extrabold text-gray-800 mb-1">{product.name}</h3>
                                <p className="text-sm text-gray-500 mb-2">{product.location}</p>
                                <p className="text-gray-600 text-sm mb-4 flex-grow">{product.description}</p>
                                <div className="mt-auto">
                                    <p className="text-xl font-bold text-green-700 mb-4">{product.price}</p>
                                     {user?.name === product.seller.name ? (
                                        <div className="flex gap-2">
                                            <Button onClick={() => handleEditClick(product)} className="w-full text-sm !bg-gradient-to-r !from-blue-600 !to-blue-700 hover:!from-blue-700 hover:!to-blue-800">{t('marketplace.edit')}</Button>
                                            <Button onClick={() => handleDeleteClick(product)} className="w-full text-sm !bg-gradient-to-r !from-red-600 !to-red-700 hover:!from-red-700 hover:!to-red-800">{t('marketplace.delete')}</Button>
                                        </div>
                                    ) : user?.role === 'admin' ? (
                                        <Button onClick={() => handleDeleteClick(product)} className="w-full text-sm !bg-gradient-to-r !from-red-600 !to-red-700 hover:!from-red-700 hover:!to-red-800">{t('marketplace.delete')}</Button>
                                    ) : (
                                        <div className="flex gap-2">
                                            <Button 
                                                onClick={() => user ? addToCart(product.id) : alert(t('marketplace.loginToContact'))}
                                                disabled={cart.includes(product.id) || (product.listingType === 'rent' && !product.isAvailable)}
                                                className="w-full text-sm"
                                            >
                                                {cart.includes(product.id) ? t('marketplace.inCart') : t('marketplace.addToCart')}
                                            </Button>
                                            <Button
                                                onClick={() => user ? handleContactClick(product) : alert(t('marketplace.loginToContact'))}
                                                className="w-full text-sm !bg-blue-600 hover:!bg-blue-700"
                                            >
                                                {t('marketplace.contactSeller')}
                                            </Button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </Card>
                    ))}
                </div>
            ) : (
                <Card className="p-10 text-center text-gray-500">
                    <p>{t('marketplace.noProducts')}</p>
                </Card>
            )}
            
            {/* List New Item Modal */}
            <Modal isOpen={isListModalOpen} onClose={() => setListModalOpen(false)} title={t('marketplace.listItem')}>
                 <form onSubmit={handleNewItemSubmit} noValidate>
                    <input type="file" accept="image/*" ref={fileInputRef} onChange={(e) => handleImageUpload(e, 'new')} className="hidden" />
                    <div className="space-y-4">
                        <div>
                           <label className="block text-sm font-medium text-gray-700 mb-1">{t('marketplace.form.name')}</label>
                           <input type="text" value={newItem.name} onChange={e => setNewItem({...newItem, name: e.target.value})} className={`w-full px-3 py-2 border bg-white text-black rounded-lg focus:outline-none focus:ring-2 ${errors.name ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-green-500'}`} />
                           {errors.name && <p className="text-red-600 text-xs mt-1">{errors.name}</p>}
                        </div>
                        <div>
                           <label className="block text-sm font-medium text-gray-700 mb-1">{t('marketplace.form.description')}</label>
                           <textarea value={newItem.description} onChange={e => setNewItem({...newItem, description: e.target.value})} rows={3} className={`w-full px-3 py-2 border bg-white text-black rounded-lg focus:outline-none focus:ring-2 ${errors.description ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-green-500'}`} />
                           {errors.description && <p className="text-red-600 text-xs mt-1">{errors.description}</p>}
                        </div>

                        <div className="p-4 bg-gray-50 rounded-lg border">
                            <label className="block text-sm font-medium text-gray-700 mb-2">{t('marketplace.form.image')}</label>
                            <div className="flex items-center gap-4">
                                <img src={newItem.image} alt={t('marketplace.form.imagePreview')} className="w-24 h-24 object-cover rounded-lg bg-gray-200 border" />
                                <div className="flex-grow space-y-2">
                                     <Button 
                                        type="button" 
                                        onClick={triggerFileSelect}
                                        className="w-full !bg-gray-600 hover:!bg-gray-700"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM6.293 6.707a1 1 0 010-1.414l3-3a1 1 0 011.414 0l3 3a1 1 0 01-1.414 1.414L11 5.414V13a1 1 0 11-2 0V5.414L7.707 6.707a1 1 0 01-1.414 0z" clipRule="evenodd" /></svg>
                                        {t('marketplace.uploadImage')}
                                    </Button>
                                    <Button 
                                        type="button" 
                                        onClick={handleGenerateNewItemImage}
                                        disabled={!newItem.name.trim() || !newItem.description.trim() || isGeneratingImage}
                                        className="w-full !bg-blue-600 hover:!bg-blue-700"
                                    >
                                        {isGeneratingImage ? <Spinner className="mr-2 h-4 w-4"/> : <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor"><path d="M9.663 2.228a.75.75 0 01.674 0 11.954 11.954 0 005.475 2.193.75.75 0 01.63 1.115 13.455 13.455 0 01-2.012 3.86.75.75 0 01-1.134.116 11.954 11.954 0 00-7.39-2.288.75.75 0 01-.116-1.134 13.455 13.455 0 013.86-2.012A.75.75 0 019.33 4.42a11.954 11.954 0 00.333-2.192zM15 10a5 5 0 11-10 0 5 5 0 0110 0z" /></svg>}
                                        {isGeneratingImage ? t('marketplace.generating') : t('marketplace.generateImage')}
                                    </Button>
                                </div>
                            </div>
                            {imageGenError && <p className="text-red-600 text-xs mt-2 text-center">{imageGenError}</p>}
                        </div>

                        <div>
                           <label className="block text-sm font-medium text-gray-700 mb-1">{t('marketplace.form.price')}</label>
                           <input type="text" value={newItem.price} placeholder={t('marketplace.form.priceHint')} onChange={e => setNewItem({...newItem, price: e.target.value})} className={`w-full px-3 py-2 border bg-white text-black rounded-lg focus:outline-none focus:ring-2 ${errors.price ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-green-500'}`} />
                           {errors.price && <p className="text-red-600 text-xs mt-1">{errors.price}</p>}
                        </div>
                        <div>
                            <label htmlFor="new-location" className="block text-sm font-medium text-gray-700 mb-1">{t('marketplace.form.location')}</label>
                            <div className="flex items-center gap-2">
                                <input
                                    id="new-location"
                                    type="text"
                                    value={newItem.location}
                                    onChange={e => {
                                        setNewItem({ ...newItem, location: e.target.value });
                                        if (locationError) setLocationError('');
                                    }}
                                    className={`w-full px-3 py-2 border bg-white text-black rounded-lg focus:outline-none focus:ring-2 ${errors.location ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-green-500'}`}
                                />
                                <button
                                    type="button"
                                    onClick={() => handleUseCurrentLocation('new')}
                                    disabled={isFetchingLocation}
                                    className="p-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 flex-shrink-0"
                                    title={t('marketplace.form.useCurrentLocation')}
                                >
                                    {isFetchingLocation
                                        ? <Spinner className="h-5 w-5" />
                                        : <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" /></svg>
                                    }
                                </button>
                            </div>
                            {errors.location && <p className="text-red-600 text-xs mt-1">{errors.location}</p>}
                            {locationError && <p className="text-red-600 text-xs mt-1">{locationError}</p>}
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                               <label className="block text-sm font-medium text-gray-700 mb-1">{t('marketplace.form.category')}</label>
                               <select value={newItem.category} onChange={e => setNewItem({...newItem, category: e.target.value as ProductCategory})} className="w-full px-3 py-2 border bg-white text-black rounded-lg focus:outline-none focus:ring-2 border-gray-300 focus:ring-green-500">
                                   {categories.filter(c => c.key !== 'all').map(c => <option key={c.key} value={c.key}>{c.label}</option>)}
                               </select>
                            </div>
                            <div>
                               <label className="block text-sm font-medium text-gray-700 mb-1">{t('marketplace.form.listingType')}</label>
                               <select value={newItem.listingType} onChange={e => setNewItem({...newItem, listingType: e.target.value as ListingType})} className="w-full px-3 py-2 border bg-white text-black rounded-lg focus:outline-none focus:ring-2 border-gray-300 focus:ring-green-500">
                                   {listingTypes.filter(lt => lt.key !== 'all').map(lt => <option key={lt.key} value={lt.key}>{lt.label}</option>)}
                               </select>
                            </div>
                        </div>
                    </div>
                    <Button type="submit" className="w-full mt-6">{t('marketplace.submitListing')}</Button>
                 </form>
            </Modal>

            {/* Edit Item Modal */}
            {editingItem && (
                <Modal isOpen={isEditModalOpen} onClose={() => setEditModalOpen(false)} title={t('marketplace.editListingTitle')}>
                    <form onSubmit={handleEditItemSubmit} noValidate>
                        <input type="file" accept="image/*" ref={fileInputRef} onChange={(e) => handleImageUpload(e, 'edit')} className="hidden" />
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">{t('marketplace.form.name')}</label>
                                <input type="text" value={editingItem.name} onChange={e => setEditingItem({...editingItem, name: e.target.value})} className={`w-full px-3 py-2 border bg-white text-black rounded-lg focus:outline-none focus:ring-2 ${errors.name ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-green-500'}`} />
                                {errors.name && <p className="text-red-600 text-xs mt-1">{errors.name}</p>}
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">{t('marketplace.form.description')}</label>
                                <textarea value={editingItem.description} onChange={e => setEditingItem({...editingItem, description: e.target.value})} rows={3} className={`w-full px-3 py-2 border bg-white text-black rounded-lg focus:outline-none focus:ring-2 ${errors.description ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-green-500'}`} />
                                {errors.description && <p className="text-red-600 text-xs mt-1">{errors.description}</p>}
                            </div>
                             <div className="p-4 bg-gray-50 rounded-lg border">
                                <label className="block text-sm font-medium text-gray-700 mb-2">{t('marketplace.form.image')}</label>
                                <div className="flex items-center gap-4">
                                    <img src={editingItem.image} alt={t('marketplace.form.imagePreview')} className="w-24 h-24 object-cover rounded-lg bg-gray-200 border" />
                                    <div className="flex-grow space-y-2">
                                        <Button 
                                            type="button" 
                                            onClick={triggerFileSelect}
                                            className="w-full !bg-gray-600 hover:!bg-gray-700"
                                        >
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM6.293 6.707a1 1 0 010-1.414l3-3a1 1 0 011.414 0l3 3a1 1 0 01-1.414 1.414L11 5.414V13a1 1 0 11-2 0V5.414L7.707 6.707a1 1 0 01-1.414 0z" clipRule="evenodd" /></svg>
                                            {t('marketplace.uploadImage')}
                                        </Button>
                                        <Button 
                                            type="button" 
                                            onClick={handleGenerateEditItemImage}
                                            disabled={!editingItem.name.trim() || !editingItem.description.trim() || isGeneratingImage}
                                            className="w-full !bg-blue-600 hover:!bg-blue-700"
                                        >
                                            {isGeneratingImage ? <Spinner className="mr-2 h-4 w-4"/> : <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2" viewBox="0 0 20 20" fill="currentColor"><path d="M9.663 2.228a.75.75 0 01.674 0 11.954 11.954 0 005.475 2.193.75.75 0 01.63 1.115 13.455 13.455 0 01-2.012 3.86.75.75 0 01-1.134.116 11.954 11.954 0 00-7.39-2.288.75.75 0 01-.116-1.134 13.455 13.455 0 013.86-2.012A.75.75 0 019.33 4.42a11.954 11.954 0 00.333-2.192zM15 10a5 5 0 11-10 0 5 5 0 0110 0z" /></svg>}
                                            {isGeneratingImage ? t('marketplace.generating') : t('marketplace.generateImage')}
                                        </Button>
                                    </div>
                                </div>
                                {imageGenError && <p className="text-red-600 text-xs mt-2 text-center">{imageGenError}</p>}
                            </div>
                            <div>
                               <label className="block text-sm font-medium text-gray-700 mb-1">{t('marketplace.form.price')}</label>
                               <input type="text" value={editingItem.price} placeholder={t('marketplace.form.priceHint')} onChange={e => setEditingItem({...editingItem, price: e.target.value})} className={`w-full px-3 py-2 border bg-white text-black rounded-lg focus:outline-none focus:ring-2 ${errors.price ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-green-500'}`} />
                               {errors.price && <p className="text-red-600 text-xs mt-1">{errors.price}</p>}
                            </div>
                            <div>
                                <label htmlFor="edit-location" className="block text-sm font-medium text-gray-700 mb-1">{t('marketplace.form.location')}</label>
                                <div className="flex items-center gap-2">
                                    <input
                                        id="edit-location"
                                        type="text"
                                        value={editingItem.location}
                                        onChange={e => {
                                            setEditingItem({ ...editingItem, location: e.target.value });
                                            if (locationError) setLocationError('');
                                        }}
                                        className={`w-full px-3 py-2 border bg-white text-black rounded-lg focus:outline-none focus:ring-2 ${errors.location ? 'border-red-500 focus:ring-red-500' : 'border-gray-300 focus:ring-green-500'}`}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => handleUseCurrentLocation('edit')}
                                        disabled={isFetchingLocation}
                                        className="p-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 flex-shrink-0"
                                        title={t('marketplace.form.useCurrentLocation')}
                                    >
                                        {isFetchingLocation
                                            ? <Spinner className="h-5 w-5" />
                                            : <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M5.05 4.05a7 7 0 119.9 9.9L10 18.9l-4.95-4.95a7 7 0 010-9.9zM10 11a2 2 0 100-4 2 2 0 000 4z" clipRule="evenodd" /></svg>
                                        }
                                    </button>
                                </div>
                                {errors.location && <p className="text-red-600 text-xs mt-1">{errors.location}</p>}
                                {locationError && <p className="text-red-600 text-xs mt-1">{locationError}</p>}
                            </div>
                             <div className="grid grid-cols-2 gap-4">
                                <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">{t('marketplace.form.category')}</label>
                                <select value={editingItem.category} onChange={e => setEditingItem({...editingItem, category: e.target.value as ProductCategory})} className="w-full px-3 py-2 border bg-white text-black rounded-lg focus:outline-none focus:ring-2 border-gray-300 focus:ring-green-500">
                                    {categories.filter(c => c.key !== 'all').map(c => <option key={c.key} value={c.key}>{c.label}</option>)}
                                </select>
                                </div>
                                <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">{t('marketplace.form.listingType')}</label>
                                <select value={editingItem.listingType} onChange={e => setEditingItem({...editingItem, listingType: e.target.value as ListingType})} className="w-full px-3 py-2 border bg-white text-black rounded-lg focus:outline-none focus:ring-2 border-gray-300 focus:ring-green-500">
                                    {listingTypes.filter(lt => lt.key !== 'all').map(lt => <option key={lt.key} value={lt.key}>{lt.label}</option>)}
                                </select>
                                </div>
                            </div>
                        </div>
                        <Button type="submit" className="w-full mt-6">{t('profile.saveChanges')}</Button>
                    </form>
                </Modal>
            )}

            {/* Delete Confirmation Modal */}
            <Modal isOpen={isDeleteModalOpen} onClose={() => setDeleteModalOpen(false)} title={t('marketplace.deleteConfirmTitle')}>
                <div>
                    <p className="text-gray-600 mb-6">{t('marketplace.deleteConfirmMessage')}</p>
                    <div className="flex justify-end gap-4">
                        <Button onClick={() => setDeleteModalOpen(false)} className="!bg-gray-200 hover:!bg-gray-300 !text-gray-800">{t('marketplace.cancel')}</Button>
                        <Button onClick={handleDeleteConfirm} className="!bg-gradient-to-r !from-red-600 !to-red-700 hover:!from-red-700 hover:!to-red-800">{t('marketplace.confirm')}</Button>
                    </div>
                </div>
            </Modal>
            
            {/* Contact Seller Modal */}
            <Modal isOpen={isContactModalOpen} onClose={() => { setContactModalOpen(false); setContactProduct(null); }} title={t('marketplace.sellerDetails')}>
                {contactProduct && (
                    <div className="space-y-4">
                        <div>
                            <p className="text-xl font-bold text-gray-900">{contactProduct.seller.name}</p>
                            <p className="text-sm text-gray-500">{t('marketplace.form.location')}: {contactProduct.location}</p>
                        </div>
                        <div className="p-3 bg-gray-100 rounded-lg flex items-center justify-between">
                            <p className="text-gray-800 truncate pr-2">
                                <span className="font-semibold">{t('marketplace.contactInfo')}:</span> {contactProduct.seller.contact}
                            </p>
                             <button
                                onClick={() => handleCopyContact(contactProduct.seller.contact)}
                                className={`text-sm font-semibold py-1 px-3 rounded-md transition-colors duration-200 flex items-center gap-1 ${isCopied ? 'bg-green-600 text-white' : 'bg-gray-200 hover:bg-gray-300 text-gray-700'}`}
                            >
                                {isCopied ? (
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>
                                ) : (
                                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path d="M7 9a2 2 0 012-2h6a2 2 0 012 2v6a2 2 0 01-2 2H9a2 2 0 01-2-2V9z" /><path d="M5 3a2 2 0 00-2 2v6a2 2 0 002 2V5h6a2 2 0 00-2-2H5z" /></svg>
                                )}
                                {isCopied ? t('marketplace.copied') : t('marketplace.copyContact')}
                            </button>
                        </div>
            
                        <div>
                            <h4 className="font-semibold text-gray-800 mb-2">{t('marketplace.otherItemsFromSeller')}</h4>
                            {otherItemsFromSeller.length > 0 ? (
                                <ul className="space-y-2 max-h-40 overflow-y-auto p-2 bg-gray-50 rounded border">
                                    {otherItemsFromSeller.map(item => (
                                        <li key={item.id} className="flex justify-between items-center text-sm p-2 bg-white rounded border">
                                            <span>{item.name}</span>
                                            <span className="font-semibold text-gray-700">{item.price}</span>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="text-sm text-gray-500">{t('marketplace.noOtherItems')}</p>
                            )}
                        </div>
                        <Button onClick={() => handleViewProfile(contactProduct.seller)} className="w-full mt-2 !bg-blue-600 hover:!bg-blue-700">
                           {t('marketplace.viewSellerProfile')}
                        </Button>
                    </div>
                )}
            </Modal>
            
            {/* Seller Profile Modal */}
            <Modal isOpen={!!viewingSeller} onClose={() => setViewingSeller(null)} title={`${t('marketplace.sellerProfileTitle')}: ${viewingSeller?.name}`}>
                 <div className="max-h-[60vh] overflow-y-auto -m-4 p-4">
                    {sellerListings.length > 0 ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {sellerListings.map(product => (
                                <Card key={product.id} className="flex flex-col overflow-hidden">
                                    <img src={product.image} alt={product.name} className="w-full h-32 object-cover" />
                                    <div className="p-3 flex flex-col flex-grow">
                                        <h3 className="font-bold text-gray-800 text-base">{product.name}</h3>
                                        <p className="text-sm text-gray-500 mb-2">{product.location}</p>
                                        <p className="text-green-700 font-semibold mt-auto">{product.price}</p>
                                    </div>
                                </Card>
                            ))}
                        </div>
                    ) : (
                        <p className="text-center text-gray-500 py-8">{t('marketplace.noOtherItems')}</p>
                    )}
                 </div>
            </Modal>
        </div>
    );
};

export default Marketplace;