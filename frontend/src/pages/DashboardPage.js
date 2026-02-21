import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { getToken, getUser } from '../utils/auth';
import { Navbar } from '../components/Navbar';
import { GovernmentDashboard } from '../components/GovernmentDashboard';
import { FarmerDashboard } from '../components/FarmerDashboard';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export const DashboardPage = () => {
  const navigate = useNavigate();
  const user = getUser();
  const [loading, setLoading] = useState(true);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    const initializeData = async () => {
      try {
        // Initialize sample data without auth
        const response = await axios.post(`${API}/init-sample-data`);
        
        if (response.data.message) {
          setInitialized(true);
        }
      } catch (error) {
        console.error('Data initialization error:', error);
        // Even if initialization fails, allow dashboard to load
        setInitialized(true);
      } finally {
        setLoading(false);
      }
    };

    initializeData();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-background-default flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-text-secondary">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background-default">
      <Navbar />
      <main className="py-8">
        {user?.role === 'government' ? (
          <GovernmentDashboard />
        ) : (
          <FarmerDashboard />
        )}
      </main>
    </div>
  );
};
