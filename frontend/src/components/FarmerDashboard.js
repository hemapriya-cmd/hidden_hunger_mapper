import { useEffect, useState } from 'react';
import axios from 'axios';
import { getToken, getUser } from '../utils/auth';
import { Leaf, TrendingUp, Activity, Lightbulb, Sprout } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';
import { toast } from 'sonner';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

export const FarmerDashboard = () => {
  const user = getUser();
  const [deficiencyData, setDeficiencyData] = useState(null);
  const [recommendations, setRecommendations] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = getToken();
        const headers = { Authorization: `Bearer ${token}` };

        // Fetch deficiency data for farmer's area
        const area = user?.area || 'Raichur';
        const deficiencyRes = await axios.get(`${API}/deficiencies/${area}`, { headers });
        setDeficiencyData(deficiencyRes.data);

        // Try to fetch existing recommendations
        try {
          const recRes = await axios.get(`${API}/recommendations/${area}`, { headers });
          if (recRes.data && recRes.data.length > 0) {
            setRecommendations(recRes.data[0]);
          }
        } catch (error) {
          console.log('No existing recommendations found');
        }
      } catch (error) {
        console.error('Failed to fetch farmer data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [user]);

  const generateRecommendations = async () => {
    setGenerating(true);
    try {
      const token = getToken();
      const headers = { Authorization: `Bearer ${token}` };
      
      const payload = {
        taluk: user?.area || 'Raichur',
        deficiency_profile: {
          iron: deficiencyData.iron_deficiency_percent,
          protein: deficiencyData.protein_deficiency_percent,
          vitamin_a: deficiencyData.vitamin_a_deficiency_percent
        }
      };

      const response = await axios.post(`${API}/recommendations`, payload, { headers });
      setRecommendations(response.data);
      toast.success('AI-powered recommendations generated!');
    } catch (error) {
      toast.error('Failed to generate recommendations');
      console.error(error);
    } finally {
      setGenerating(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const chartData = [
    { name: 'Iron Deficiency', value: deficiencyData?.iron_deficiency_percent || 0, color: '#B91C1C' },
    { name: 'Protein Deficiency', value: deficiencyData?.protein_deficiency_percent || 0, color: '#F59E0B' },
    { name: 'Vitamin A Deficiency', value: deficiencyData?.vitamin_a_deficiency_percent || 0, color: '#0369A1' }
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8" data-testid="farmer-dashboard">
      <div className="mb-8">
        <h1 className="font-heading font-bold text-4xl text-text-primary tracking-tight mb-2">
          Welcome, {user?.name}
        </h1>
        <p className="text-lg text-text-secondary">
          Personalized nutrition insights and crop recommendations for {user?.area} taluk
        </p>
      </div>

      {/* Area Health Card */}
      <div className="bg-gradient-to-br from-primary to-primary-dark text-white rounded-lg p-8 mb-8 shadow-lg" data-testid="area-health-card">
        <div className="flex items-center space-x-3 mb-4">
          <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center">
            <Activity size={24} />
          </div>
          <div>
            <h2 className="font-heading font-bold text-2xl">Your Area: {deficiencyData?.taluk}</h2>
            <p className="text-white/80">Population: {deficiencyData?.total_population.toLocaleString()}</p>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
          <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
            <p className="text-white/80 text-sm mb-1">Iron Deficiency</p>
            <p className="font-mono text-3xl font-bold">{deficiencyData?.iron_deficiency_percent}%</p>
          </div>
          <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
            <p className="text-white/80 text-sm mb-1">Protein Deficiency</p>
            <p className="font-mono text-3xl font-bold">{deficiencyData?.protein_deficiency_percent}%</p>
          </div>
          <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
            <p className="text-white/80 text-sm mb-1">Vitamin A Deficiency</p>
            <p className="font-mono text-3xl font-bold">{deficiencyData?.vitamin_a_deficiency_percent}%</p>
          </div>
        </div>
        <div className="mt-4">
          <span className={`inline-block px-4 py-2 rounded-full text-sm font-semibold ${
            deficiencyData?.severity === 'high' ? 'bg-red-500' :
            deficiencyData?.severity === 'moderate' ? 'bg-yellow-500' :
            'bg-green-500'
          }`}>
            {deficiencyData?.severity?.toUpperCase()} SEVERITY AREA
          </span>
        </div>
      </div>

      {/* Charts and Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
        {/* Deficiency Breakdown */}
        <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm" data-testid="deficiency-breakdown-chart">
          <h2 className="font-heading font-semibold text-2xl text-text-primary mb-4">
            Nutrient Deficiency Breakdown
          </h2>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, value }) => `${value}%`}
                outerRadius={90}
                fill="#8884d8"
                dataKey="value"
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
          <div className="mt-4 space-y-2">
            {chartData.map((item) => (
              <div key={item.name} className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }}></div>
                  <span className="text-sm">{item.name}</span>
                </div>
                <span className="font-mono font-bold">{item.value}%</span>
              </div>
            ))}
          </div>
        </div>

        {/* Action Card */}
        <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm" data-testid="action-card">
          <div className="flex items-center space-x-3 mb-4">
            <div className="w-12 h-12 bg-secondary/20 rounded-lg flex items-center justify-center">
              <Lightbulb className="text-secondary-dark" size={24} />
            </div>
            <h2 className="font-heading font-semibold text-2xl text-text-primary">
              Get Crop Recommendations
            </h2>
          </div>
          <p className="text-text-secondary leading-relaxed mb-6">
            Our AI-powered system analyzes your area's nutrient deficiency profile and recommends 
            the best crops to grow that can help address these deficiencies while being suitable 
            for Raichur's semi-arid climate.
          </p>
          <button
            onClick={generateRecommendations}
            disabled={generating}
            className="w-full bg-secondary hover:bg-secondary/90 text-secondary-foreground py-3 rounded-md font-heading font-semibold transition-transform active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
            data-testid="generate-recommendations-button"
          >
            {generating ? (
              <>
                <div className="w-5 h-5 border-2 border-secondary-foreground border-t-transparent rounded-full animate-spin"></div>
                <span>Generating...</span>
              </>
            ) : (
              <>
                <Sprout size={20} />
                <span>{recommendations ? 'Regenerate' : 'Generate'} AI Recommendations</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* AI Recommendations */}
      {recommendations && (
        <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm mb-8" data-testid="recommendations-section">
          <div className="flex items-center space-x-3 mb-6">
            <div className="w-12 h-12 bg-status-sufficient/20 rounded-lg flex items-center justify-center">
              <Leaf className="text-status-sufficient" size={24} />
            </div>
            <div>
              <h2 className="font-heading font-semibold text-2xl text-text-primary">
                Recommended Nutrient-Rich Crops
              </h2>
              <p className="text-sm text-text-secondary">AI-powered recommendations for {recommendations.taluk}</p>
            </div>
          </div>

          {/* Crop Tags */}
          <div className="flex flex-wrap gap-3 mb-6">
            {recommendations.nutrient_rich_crops.map((crop, index) => (
              <span
                key={index}
                className="px-4 py-2 bg-secondary/10 text-secondary-dark rounded-full font-medium text-sm border border-secondary/30"
              >
                {crop}
              </span>
            ))}
          </div>

          {/* Detailed Recommendations */}
          <div className="prose prose-slate max-w-none">
            <div className="bg-background-subtle rounded-lg p-6">
              <h3 className="font-heading font-semibold text-lg mb-4 text-text-primary">
                Detailed Farming Advisory
              </h3>
              <div className="whitespace-pre-wrap text-text-secondary leading-relaxed">
                {recommendations.recommendations}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Educational Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm" data-testid="info-card-iron">
          <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center mb-4">
            <Activity className="text-red-600" size={20} />
          </div>
          <h3 className="font-heading font-semibold text-lg mb-2 text-text-primary">Iron Deficiency</h3>
          <p className="text-sm text-text-secondary leading-relaxed">
            Iron is crucial for blood production. Grow leafy greens like spinach, moringa, and amaranth.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm" data-testid="info-card-protein">
          <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center mb-4">
            <TrendingUp className="text-yellow-600" size={20} />
          </div>
          <h3 className="font-heading font-semibold text-lg mb-2 text-text-primary">Protein Deficiency</h3>
          <p className="text-sm text-text-secondary leading-relaxed">
            Protein builds body strength. Cultivate legumes, pulses, and groundnut for protein-rich harvest.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm" data-testid="info-card-vitamin-a">
          <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center mb-4">
            <Leaf className="text-blue-600" size={20} />
          </div>
          <h3 className="font-heading font-semibold text-lg mb-2 text-text-primary">Vitamin A Deficiency</h3>
          <p className="text-sm text-text-secondary leading-relaxed">
            Vitamin A supports vision and immunity. Grow orange vegetables and nutrient-rich millets.
          </p>
        </div>
      </div>
    </div>
  );
};
