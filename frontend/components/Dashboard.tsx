import React, { useState, useEffect, useCallback } from 'react';
import { Page, CropRecommendation } from '../types';
import { Card } from './common/Card';
import { useTranslation } from '../i18n';
import { fetchCropRecommendations } from '../services/geminiService';
import { Button } from './common/Button';
import { Spinner } from './common/Spinner';

interface DashboardProps {
  navigate: (page: Page) => void;
}

const icons = {
  forum: <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" /></svg>,
  marketplace: <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" /></svg>,
  marketWatch: <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" /></svg>,
  knowledgeHub: <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.246 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>,
}

const CropRecommendationWidget: React.FC = () => {
    const { t, language } = useTranslation();
    const [recommendations, setRecommendations] = useState<CropRecommendation[]>([]);
    const [loading, setLoading] = useState(false); // For fetching recommendations
    const [error, setError] = useState<string | null>(null);
    const [location, setLocation] = useState('');
    const [isFetchingLocation, setIsFetchingLocation] = useState(false); // For geolocation button
    const [hasSearched, setHasSearched] = useState(false);

    const handleUseLiveLocation = () => {
        setIsFetchingLocation(true);
        setError(null);
        // Simulate fetching location and hardcode it to "Baramati" as per user request.
        setTimeout(() => {
            setLocation('Baramati');
            setIsFetchingLocation(false);
        }, 500);
    };

    const handleGetRecommendations = async () => {
        if (!location.trim()) {
            return;
        }
        setLoading(true);
        setError(null);
        setRecommendations([]);
        setHasSearched(true);
        try {
            const fetchedRecommendations = await fetchCropRecommendations(language, location);
            setRecommendations(fetchedRecommendations);
        } catch (e) {
            setError(t('dashboard.recommendationsError'));
        } finally {
            setLoading(false);
        }
    };

    return (
        <Card className="p-6 mb-10 bg-gradient-to-br from-green-50 to-teal-50">
            <h2 className="text-3xl font-extrabold text-gray-800 mb-4">{t('dashboard.recommendationsTitle')}</h2>
            
             {/* Input Section */}
            <div className="bg-white p-4 rounded-lg shadow-inner border border-gray-200 mb-6">
                <div className="flex flex-col md:flex-row gap-4 items-center">
                    <input
                        type="text"
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && handleGetRecommendations()}
                        placeholder={t('dashboard.locationPlaceholder')}
                        className="w-full px-3 py-2 border bg-white text-black rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 flex-grow"
                    />
                    <div className="flex gap-2 w-full md:w-auto flex-shrink-0">
                        <Button onClick={handleUseLiveLocation} disabled={isFetchingLocation} className="!bg-blue-600 hover:!bg-blue-700 w-full md:w-auto">
                            {isFetchingLocation ? <Spinner className="mr-2 h-4 w-4" /> : null}
                            {t('dashboard.useLiveLocation')}
                        </Button>
                        <Button onClick={handleGetRecommendations} disabled={!location.trim() || loading} className="w-full md:w-auto">
                            {t('dashboard.getRecommendations')}
                        </Button>
                    </div>
                </div>
            </div>

            {/* Results Section */}
            {loading && (
                <div className="flex items-center justify-center p-4">
                    <Spinner className="h-6 w-6 text-green-600" />
                    <p className="ml-3 text-gray-600">{t('dashboard.analyzing')}</p>
                </div>
            )}
            
            {error && !loading && <p className="text-center text-orange-600 bg-orange-100 p-3 rounded-lg">{error}</p>}
            
            {!loading && !error && (
                recommendations.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-4">
                        {recommendations.map((rec, index) => (
                            <Card key={index} className="p-4 bg-white shadow-md hover:shadow-xl border-l-4 border-green-500">
                               <h3 className="text-xl font-extrabold text-green-800">{rec.cropName}</h3>
                               <p className="text-sm text-gray-500 font-medium mb-2">{t('dashboard.sowingSeason')}: {rec.sowingSeason}</p>
                               <p className="text-sm text-gray-700"><span className='font-semibold'>{t('dashboard.reason')}:</span> {rec.reason}</p>
                            </Card>
                        ))}
                    </div>
                ) : (
                    <div className="text-center p-4 text-gray-500">
                        <p>{hasSearched ? t('dashboard.noRecommendations') : t('dashboard.recommendationsPrompt')}</p>
                    </div>
                )
            )}
        </Card>
    );
};


const Dashboard: React.FC<DashboardProps> = ({ navigate }) => {
  const { t } = useTranslation();

  return (
    <div>
      <div className="relative text-center p-8 bg-white rounded-xl shadow-xl border border-green-200/50 mb-10 overflow-hidden h-64 flex items-center justify-center">
        <img src="https://images.unsplash.com/photo-1500382017468-9049fed747ef?q=80&w=1932&auto=format&fit=crop" alt="Lush green field" className="absolute top-0 left-0 w-full h-full object-cover z-0"/>
        <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-r from-green-900/80 to-green-700/70 z-10"></div>
        <div className="relative z-20 p-6 rounded-md">
            <h1 className="text-5xl font-extrabold text-white mb-2 tracking-tight">{t('dashboard.welcome')}</h1>
            <p className="text-xl text-green-200">{t('dashboard.tagline')}</p>
        </div>
      </div>

      <CropRecommendationWidget />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
        <DashboardCard
          title={t('dashboard.forumTitle')}
          description={t('dashboard.forumDesc')}
          icon={icons.forum}
          color="from-blue-500 to-blue-600"
          onClick={() => navigate('forum')}
        />
        <DashboardCard
          title={t('dashboard.marketplaceTitle')}
          description={t('dashboard.marketplaceDesc')}
          icon={icons.marketplace}
          color="from-orange-500 to-orange-600"
          onClick={() => navigate('marketplace')}
        />
        <DashboardCard
          title={t('dashboard.marketWatchTitle')}
          description={t('dashboard.marketWatchDesc')}
          icon={icons.marketWatch}
          color="from-green-600 to-green-700"
          onClick={() => navigate('market-watch')}
        />
        <DashboardCard
          title={t('dashboard.knowledgeHubTitle')}
          description={t('dashboard.knowledgeHubDesc')}
          icon={icons.knowledgeHub}
          color="from-purple-500 to-purple-600"
          onClick={() => navigate('knowledge-hub')}
        />
      </div>
    </div>
  );
};

interface DashboardCardProps {
    title: string;
    description: string;
    icon: React.ReactNode;
    color: string;
    onClick: () => void;
}

const DashboardCard: React.FC<DashboardCardProps> = ({ title, description, icon, color, onClick }) => {
    return (
        <Card className="p-0 overflow-hidden group hover:shadow-2xl hover:-translate-y-2">
            <button onClick={onClick} className="w-full text-left">
                <div className={`p-6 rounded-t-lg bg-gradient-to-br ${color} flex items-center justify-center`}>
                    <div className="transform transition-transform duration-300 group-hover:scale-110">
                        {icon}
                    </div>
                </div>
                <div className="p-6">
                    <h3 className="text-xl font-extrabold text-gray-800 mb-2">{title}</h3>
                    <p className="text-gray-600 text-sm leading-relaxed">{description}</p>
                </div>
            </button>
        </Card>
    )
}

export default Dashboard;