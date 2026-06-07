import React, { useState, useEffect } from 'react';
import { FarmingTip } from '../types';
import { fetchFarmingTips } from '../services/geminiService';
import { Card } from './common/Card';
import { Spinner } from './common/Spinner';
import { useTranslation } from '../i18n';

const categoryIcons: { [key: string]: React.ReactNode } = {
  'Soil Health': <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M3 15s4 0 5 1 1 4 1 4 1-4 3-4 3 2 3 2" /><path strokeLinecap="round" strokeLinejoin="round" d="M12 21v-4" /><path strokeLinecap="round" strokeLinejoin="round" d="M5 15s1-4 5-4 5 4 5 4" /><path strokeLinecap="round" strokeLinejoin="round" d="M12 3v8" /></svg>,
  'Pest Control': <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M10 13l2.5 2.5M10 10l2.5-2.5M10 10l-2.5 2.5M10 10l2.5 2.5" /><path strokeLinecap="round" strokeLinejoin="round" d="M10 21a9 9 0 100-18 9 9 0 000 18z" /></svg>,
  'Irrigation': <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 22a10 10 0 00-4.472-8.472C6.422 12.422 6 11.233 6 10c0-3.314 2.686-6 6-6s6 2.686 6 6c0 1.233-.422 2.422-1.528 3.528A10 10 0 0012 22z" /></svg>,
  'Sustainable Farming': <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 8v13m0-13V4a2 2 0 10-4 0v4m4 0h4a2 2 0 110 4h-4m0-4H8a2 2 0 100 4h4" /></svg>,
  'Water Conservation': <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 8c-3.333 0-5 2.667-5 4s1.667 4 5 4 5-2.667 5-4-1.667-4-5-4z" /><path strokeLinecap="round" strokeLinejoin="round" d="M3 8s1.667-2 5-2 5 2 5 2m-5 8s-1.667 2-5 2-5-2-5-2" /></svg>,
  'Crop Management': <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>,
};

const categoryClasses: { [key: string]: { bg: string, text: string, icon: string } } = {
  'Soil Health': { bg: 'bg-yellow-100', text: 'text-yellow-800', icon: 'text-yellow-600' },
  'Pest Control': { bg: 'bg-red-100', text: 'text-red-800', icon: 'text-red-600' },
  'Irrigation': { bg: 'bg-blue-100', text: 'text-blue-800', icon: 'text-blue-600' },
  'Sustainable Farming': { bg: 'bg-green-100', text: 'text-green-800', icon: 'text-green-600' },
  'Water Conservation': { bg: 'bg-cyan-100', text: 'text-cyan-800', icon: 'text-cyan-600' },
  'Crop Management': { bg: 'bg-purple-100', text: 'text-purple-800', icon: 'text-purple-600' },
  'default': { bg: 'bg-gray-100', text: 'text-gray-800', icon: 'text-gray-600' }
};

const KnowledgeHub: React.FC = () => {
    const [tips, setTips] = useState<FarmingTip[]>([]);
    const [loading, setLoading] = useState<boolean>(true);
    const [error, setError] = useState<string | null>(null);
    const { t, language } = useTranslation();

    useEffect(() => {
        const getTips = async () => {
            try {
                setLoading(true);
                setError(null);
                const fetchedTips = await fetchFarmingTips(language);
                setTips(fetchedTips);
            } catch (err) {
                setError(t('knowledgeHub.error'));
                console.error(err);
            } finally {
                setLoading(false);
            }
        };

        getTips();
    // FIX: Added `t` to the dependency array as it's used within the effect.
    }, [language, t]);

    return (
        <div>
            <div className="text-center mb-8">
                <h1 className="text-3xl font-bold text-gray-800">{t('knowledgeHub.title')}</h1>
                <p className="text-md text-gray-600 mt-1">{t('knowledgeHub.tagline')}</p>
            </div>
            
            {loading && (
                <div className="flex justify-center items-center py-10">
                    <Spinner className="text-green-600 h-8 w-8"/>
                    <span className="ml-4 text-gray-600">{t('knowledgeHub.loading')}</span>
                </div>
            )}

            {error && (
                <Card className="bg-red-50 border-red-200 text-center p-6">
                    <p className="text-red-700">{error}</p>
                </Card>
            )}

            {!loading && !error && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {tips.map((tip, index) => {
                       const style = categoryClasses[tip.category] || categoryClasses.default;
                       const icon = categoryIcons[tip.category] || categoryIcons['Crop Management'];
                       return (
                        <Card key={index} className="flex flex-col p-0 overflow-hidden hover:-translate-y-1 hover:shadow-2xl">
                           <div className="p-6 flex flex-col flex-grow">
                             <div className={`mb-4 w-16 h-16 rounded-full flex items-center justify-center ${style.bg} ${style.icon}`}>
                               {icon}
                             </div>
                             <h3 className="text-lg font-bold text-gray-900 mb-2 flex-grow">{tip.title}</h3>
                             <p className="text-gray-600 text-sm leading-relaxed mb-4">{tip.content}</p>
                             <span className={`self-start inline-block px-3 py-1 text-xs font-semibold rounded-full ${style.bg} ${style.text}`}>
                               {tip.category}
                             </span>
                           </div>
                        </Card>
                    )})}
                </div>
            )}
        </div>
    );
};

export default KnowledgeHub;