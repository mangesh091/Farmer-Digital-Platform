import { useEffect } from 'react';
import api from '../services/api';

export function TestConnection() {
  useEffect(() => {
    const testConnection = async () => {
      try {
        const response = await api.get('/marketplace');
        console.log('Backend connection successful:', response.data);
      } catch (error) {
        console.error('Backend connection failed:', error);
      }
    };

    testConnection();
  }, []);

  return null;
}