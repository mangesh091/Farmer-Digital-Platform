import { GoogleGenAI, GenerateContentResponse, Type, Modality } from "@google/genai";
import { CropPrice, FarmingTip, Language, CropRecommendation } from '../types';

if (!process.env.API_KEY) {
    throw new Error("API_KEY environment variable is not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const cropPriceSchema = {
    type: Type.ARRAY,
    items: {
        type: Type.OBJECT,
        properties: {
            cropName: { type: Type.STRING, description: 'Name of the vegetable or fruit' },
            price: { type: Type.STRING, description: 'Market price, e.g., "₹1,500"' },
            unit: { type: Type.STRING, description: 'Unit of measurement, e.g., "Quintal" or "Dozen"' },
            location: { type: Type.STRING, description: 'Market location, e.g., "Pune"' },
            trend: { type: Type.STRING, description: 'Price trend: "up", "down", or "stable"' }
        },
        required: ["cropName", "price", "unit", "location", "trend"]
    }
};

const farmingTipsSchema = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      title: { type: Type.STRING, description: "Catchy title for the farming tip." },
      content: { type: Type.STRING, description: "The detailed content of the tip." },
      category: { type: Type.STRING, description: "Category like 'Soil Health', 'Pest Control', 'Irrigation', etc." }
    },
    required: ["title", "content", "category"]
  }
};

const cropRecommendationSchema = {
    type: Type.ARRAY,
    items: {
        type: Type.OBJECT,
        properties: {
            cropName: { type: Type.STRING, description: 'Name of the recommended crop.' },
            sowingSeason: { type: Type.STRING, description: 'The ideal sowing season, e.g., "Kharif (June-July)".' },
            reason: { type: Type.STRING, description: 'A brief, compelling reason for recommending this crop, considering market demand, climate, etc.' }
        },
        required: ["cropName", "sowingSeason", "reason"]
    }
};

export const getCityFromCoords = async (coords: GeolocationCoordinates): Promise<string> => {
    try {
        const prompt = `Provide the most specific, commonly known place name (like a village, town, or city name) for the geographical coordinates latitude ${coords.latitude} and longitude ${coords.longitude} in India. Respond with only the place name.`;
        const response: GenerateContentResponse = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
        });
        return response.text.trim();
    } catch (error) {
        console.error("Error reverse geocoding:", error);
        throw new Error("Could not determine city from coordinates.");
    }
};


export const fetchMarketPrices = async (language: Language, location?: string): Promise<CropPrice[]> => {
    try {
        const lang = language === 'mr' ? 'Marathi' : 'English';
        let prompt = `Generate a list of 10 recent market prices for various vegetables, fruits, and grains in India. Include diverse locations and units. Provide the response in ${lang}.`;

        if (location && location.trim()) {
            prompt = `Generate a list of 10 recent market prices for various vegetables, fruits, and grains near ${location}, India. Be specific to that region. Provide the response in ${lang}.`;
        }
        
        const response: GenerateContentResponse = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: cropPriceSchema,
            },
        });
        const jsonText = response.text.trim();
        const prices = JSON.parse(jsonText) as CropPrice[];
        return prices;
    } catch (error) {
        console.error("Error fetching market prices:", error);
        // Fallback to mock data on error
        const locationName = location || (language === 'mr' ? 'भारत' : 'India');
        return [
            { cropName: 'Tomato', price: '₹2,500', unit: 'Quintal', location: locationName, trend: 'up' },
            { cropName: 'Onion', price: '₹1,800', unit: 'Quintal', location: locationName, trend: 'down' },
            { cropName: 'Wheat', price: '₹2,100', unit: 'Quintal', location: locationName, trend: 'stable' },
        ];
    }
};

export const fetchFarmingTips = async (language: Language): Promise<FarmingTip[]> => {
    try {
        const lang = language === 'mr' ? 'Marathi' : 'English';
        const prompt = `Generate a list of 8 diverse and practical farming tips for small-scale farmers. Cover topics like sustainable farming, pest management, and water conservation. The title and content of the tips should be in ${lang}. The category should be in English.`;

        const response: GenerateContentResponse = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: farmingTipsSchema,
            },
        });

        const jsonText = response.text.trim();
        const tips = JSON.parse(jsonText) as FarmingTip[];
        return tips;
    } catch (error) {
        console.error("Error fetching farming tips:", error);
        return [{ title: "Error", content: "Could not fetch tips from AI. Please try again later.", category: "System" }];
    }
};


export const generateAnswer = async (questionTitle: string, questionDesc: string, language: Language): Promise<string> => {
    try {
        const lang = language === 'mr' ? 'Marathi' : 'English';
        const prompt = `As an agricultural expert, provide a concise and helpful answer to the following farmer's question in ${lang}:\n\nTitle: ${questionTitle}\nDescription: ${questionDesc}\n\nAnswer:`;
        const response: GenerateContentResponse = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
        });

        return response.text;
    } catch (error) {
        console.error("Error generating answer:", error);
        return "I am sorry, I couldn't generate an answer at this time. Please check your connection or API key.";
    }
};

export const fetchCropRecommendations = async (language: Language, location?: GeolocationCoordinates | string): Promise<CropRecommendation[]> => {
    try {
        const lang = language === 'mr' ? 'Marathi' : 'English';
        let prompt = `Generate a list of 3 diverse crop recommendations for a farmer in India. The recommendations should be practical for small to medium-scale farms. Consider profitability, market demand, and climatic suitability.`;
        
        if (location) {
             if (typeof location === 'string' && location.trim()) {
                 prompt = `Generate a list of 3 diverse crop recommendations for a farmer in ${location}, India. Be specific to the likely soil type and climate of that region. Consider profitability, market demand, and local conditions.`;
            } else if (typeof location === 'object' && 'latitude' in location && 'longitude' in location) {
                prompt = `Generate a list of 3 diverse crop recommendations for a farmer located at latitude ${location.latitude} and longitude ${location.longitude} in India. Be specific to the likely soil type and climate of that region. Consider profitability, market demand, and local conditions.`;
            }
        }
        
        prompt += ` Provide the response in ${lang}.`;

        const response: GenerateContentResponse = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                responseMimeType: "application/json",
                responseSchema: cropRecommendationSchema,
            },
        });
        
        const jsonText = response.text.trim();
        const recommendations = JSON.parse(jsonText) as CropRecommendation[];
        return recommendations;
    } catch (error) {
        console.error("Error fetching crop recommendations:", error);
        // Fallback data
        return [
            { cropName: language === 'mr' ? 'सोयाबीन' : 'Soybean', sowingSeason: language === 'mr' ? 'खरीप (जून-जुलै)' : 'Kharif (June-July)', reason: language === 'mr' ? 'उच्च बाजार मागणी आणि पावसाळ्याच्या परिस्थितीला चांगला प्रतिसाद.' : 'High market demand and good resilience to monsoon conditions.' },
            { cropName: language === 'mr' ? 'कापूस' : 'Cotton', sowingSeason: language === 'mr' ? 'खरीप (मे-जून)' : 'Kharif (May-June)', reason: language === 'mr' ? 'एक नगदी पीक जे विविध प्रकारच्या जमिनीत वाढू शकते.' : 'A cash crop that can grow in a variety of soils.' }
        ];
    }
};

export const generateProductImage = async (productName: string, productDescription: string): Promise<string> => {
    try {
        const prompt = `A clear, high-quality product photo of a "${productName}". Description: "${productDescription}". The item should be on a clean, simple, light-colored background. Focus on the product itself.`;

        const response: GenerateContentResponse = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: {
                parts: [{ text: prompt }],
            },
            config: {
                responseModalities: [Modality.IMAGE],
            },
        });

        for (const part of response.candidates[0].content.parts) {
            if (part.inlineData) {
                return part.inlineData.data; // This is the base64 string
            }
        }
        
        throw new Error("No image data found in the response.");

    } catch (error) {
        console.error("Error generating product image:", error);
        throw new Error("Failed to generate image. Please try again.");
    }
};