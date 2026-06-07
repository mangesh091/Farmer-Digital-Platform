import React, { useState, useEffect } from 'react';
import { CropPrice } from '../types';
import { fetchMarketPrices, getCityFromCoords } from '../services/geminiService';
import { Card } from './common/Card';
import { Spinner } from './common/Spinner';
import { useTranslation } from '../i18n';
import { Button } from './common/Button';

const MarketWatch: React.FC = () => {
    const [prices, setPrices] = useState<CropPrice[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const { t, language } = useTranslation();

    const [location, setLocation] = useState<string>('');
    const [searchLocation, setSearchLocation] = useState<string>(''); // This triggers the fetch
    const [isFetchingLocation, setIsFetchingLocation] = useState(false);
    const [locationError, setLocationError] = useState('');

    useEffect(() => {
        const getPrices = async () => {
            try {
                setLoading(true);
                setError(null);
                setLocationError('');
                const fetchedPrices = await fetchMarketPrices(language, searchLocation);
                setPrices(fetchedPrices);
            } catch (err) {
                setError(t('marketWatch.error'));
                console.error(err);
            } finally {
                setLoading(false);
            }
        };

        getPrices();
    }, [language, searchLocation, t]);

    const handleFetchPrices = () => {
        setSearchLocation(location);
    };

    const handleUseCurrentLocation = () => {
        setIsFetchingLocation(true);
        setLocationError('');
        navigator.geolocation.getCurrentPosition(
            async (position) => {
                try {
                    const city = await getCityFromCoords(position.coords);
                    setLocation(city);
                    setSearchLocation(city); // Directly trigger fetch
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


    const getTrendIcon = (trend: 'up' | 'down' | 'stable') => {
        switch (trend) {
            case 'up':
                return <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-green-500" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M5.293 9.707a1 1 0 010-1.414l4-4a1 1 0 011.414 0l4 4a1 1 0 01-1.414 1.414L11 7.414V15a1 1 0 11-2 0V7.414L6.707 9.707a1 1 0 01-1.414 0z" clipRule="evenodd" /></svg>;
            case 'down':
                return <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-red-500" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M14.707 10.293a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 111.414-1.414L9 12.586V5a1 1 0 012 0v7.586l2.293-2.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>;
            case 'stable':
                return <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-500" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM7 9a1 1 0 000 2h6a1 1 0 100-2H7z" clipRule="evenodd" /></svg>;
            default:
                return null;
        }
    };
    
    const getTrendColor = (trend: 'up' | 'down' | 'stable') => {
        switch (trend) {
            case 'up': return 'text-green-600';
            case 'down': return 'text-red-600';
            case 'stable': return 'text-gray-600';
        }
    };


    return (
        <div>
            <div className="text-center mb-8">
                <h1 className="text-4xl font-extrabold text-gray-800">{t('marketWatch.title')}</h1>
                <p className="text-lg text-gray-600 mt-1">{t('marketWatch.tagline')}</p>
            </div>

            <Card className="p-4 mb-8">
                <div className="flex flex-col md:flex-row gap-4 items-end">
                    <div className="flex-grow w-full">
                    <label htmlFor="location-filter" className="block text-sm font-medium text-gray-700 mb-1">{t('marketWatch.filterByLocation')}</label>
                    <input
                        id="location-filter"
                        type="text"
                        value={location}
                        onChange={e => setLocation(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && handleFetchPrices()}
                        placeholder={t('marketWatch.filterByLocation')}
                        className="w-full px-3 py-2 border bg-white text-black rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                    />
                    </div>
                    <div className="flex gap-2 w-full md:w-auto flex-shrink-0">
                    <Button onClick={handleUseCurrentLocation} disabled={isFetchingLocation} className="!bg-blue-600 hover:!bg-blue-700 w-full md:w-auto">
                        {isFetchingLocation ? <Spinner className="mr-2 h-4 w-4" /> : null}
                        {t('marketWatch.useCurrentLocation')}
                    </Button>
                    <Button onClick={handleFetchPrices} className="w-full md:w-auto">
                        {t('marketWatch.fetchPrices')}
                    </Button>
                    </div>
                </div>
                {locationError && <p className="text-red-600 text-xs mt-2">{locationError}</p>}
            </Card>

            {searchLocation && <p className="text-center text-gray-600 mb-4 font-semibold">{t('marketWatch.pricesFor')} {searchLocation}</p>}
            
            {loading && (
                <div className="flex justify-center items-center py-10">
                    <Spinner className="text-green-600 h-8 w-8"/>
                    <span className="ml-4 text-gray-600">{t('marketWatch.loading')}</span>
                </div>
            )}

            {error && (
                <Card className="bg-red-50 border-red-200 text-center p-6">
                    <p className="text-red-700">{error}</p>
                </Card>
            )}
            
            {!loading && !error && (
                 <Card className="overflow-x-auto">
                    <table className="min-w-full divide-y divide-gray-200">
                        <thead className="bg-gray-100">
                            <tr>
                                <th scope="col" className="px-6 py-4 text-left text-sm font-bold text-gray-600 uppercase tracking-wider">{t('marketWatch.crop')}</th>
                                <th scope="col" className="px-6 py-4 text-left text-sm font-bold text-gray-600 uppercase tracking-wider">{t('marketWatch.location')}</th>
                                <th scope="col" className="px-6 py-4 text-left text-sm font-bold text-gray-600 uppercase tracking-wider">{t('marketWatch.price')}</th>
                                <th scope="col" className="px-6 py-4 text-left text-sm font-bold text-gray-600 uppercase tracking-wider">{t('marketWatch.trend')}</th>
                            </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                            {prices.map((item, index) => (
                                <tr key={index} className="hover:bg-gray-100 odd:bg-white even:bg-gray-50/50">
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="text-sm font-bold text-gray-900">{item.cropName}</div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="text-sm text-gray-500">{item.location}</div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className="text-sm font-semibold text-gray-900">{item.price} / {item.unit}</div>
                                    </td>
                                    <td className="px-6 py-4 whitespace-nowrap">
                                        <div className={`flex items-center text-sm font-medium ${getTrendColor(item.trend)}`}>
                                            {getTrendIcon(item.trend)}
                                            <span className="ml-2 capitalize">{item.trend}</span>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                 </Card>
            )}

        </div>
    );
};

export default MarketWatch;