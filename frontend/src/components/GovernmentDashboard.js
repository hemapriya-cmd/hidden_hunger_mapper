import { useEffect, useState } from 'react';
import axios from 'axios';
import { getToken } from '../utils/auth';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';
import { Users, AlertTriangle, TrendingDown, MapPin, Activity } from 'lucide-react';
import { MapContainer, TileLayer, CircleMarker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

const COLORS = {
  high: '#B91C1C',
  moderate: '#F59E0B',
  low: '#15803D'
};

export const GovernmentDashboard = () => {
  const [stats, setStats] = useState(null);
  const [deficiencies, setDeficiencies] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const token = getToken();
        const headers = { Authorization: `Bearer ${token}` };

        const [statsRes, deficienciesRes] = await Promise.all([
          axios.get(`${API}/stats`, { headers }),
          axios.get(`${API}/deficiencies`, { headers })
        ]);

        setStats(statsRes.data);
        setDeficiencies(deficienciesRes.data);
      } catch (error) {
        console.error('Failed to fetch dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const chartData = deficiencies.map(d => ({
    name: d.taluk,
    Iron: d.iron_deficiency_percent,
    Protein: d.protein_deficiency_percent,
    'Vitamin A': d.vitamin_a_deficiency_percent
  }));

  const severityData = [
    { name: 'High', value: stats?.high_severity_taluks || 0, color: COLORS.high },
    { name: 'Moderate', value: stats?.moderate_severity_taluks || 0, color: COLORS.moderate },
    { name: 'Low', value: stats?.low_severity_taluks || 0, color: COLORS.low }
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8" data-testid="government-dashboard">
      <div className="mb-8">
        <h1 className="font-heading font-bold text-4xl text-text-primary tracking-tight mb-2">
          Government Analytics Dashboard
        </h1>
        <p className="text-lg text-text-secondary">
          District-level nutrition intelligence for Raichur, Karnataka
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm hover:shadow-md transition-all" data-testid="stat-card-population">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
              <Users className="text-primary" size={24} />
            </div>
            <span className="text-xs uppercase tracking-wider text-text-muted font-medium">Total Population</span>
          </div>
          <div className="font-mono text-3xl font-bold text-text-primary">{stats?.total_population?.toLocaleString()}</div>
          <p className="text-sm text-text-secondary mt-1">Across {deficiencies.length} taluks</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm hover:shadow-md transition-all" data-testid="stat-card-affected">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-status-deficiency-high/10 rounded-lg flex items-center justify-center">
              <AlertTriangle className="text-status-deficiency-high" size={24} />
            </div>
            <span className="text-xs uppercase tracking-wider text-text-muted font-medium">Affected</span>
          </div>
          <div className="font-mono text-3xl font-bold text-status-deficiency-high">{stats?.total_affected?.toLocaleString()}</div>
          <p className="text-sm text-text-secondary mt-1">
            {((stats?.total_affected / stats?.total_population) * 100).toFixed(1)}% of population
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm hover:shadow-md transition-all" data-testid="stat-card-iron">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-status-deficiency-moderate/10 rounded-lg flex items-center justify-center">
              <Activity className="text-status-deficiency-moderate" size={24} />
            </div>
            <span className="text-xs uppercase tracking-wider text-text-muted font-medium">Avg Iron Deficiency</span>
          </div>
          <div className="font-mono text-3xl font-bold text-text-primary">{stats?.average_iron_deficiency}%</div>
          <p className="text-sm text-text-secondary mt-1">District average</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm hover:shadow-md transition-all" data-testid="stat-card-protein">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-status-info/10 rounded-lg flex items-center justify-center">
              <TrendingDown className="text-status-info" size={24} />
            </div>
            <span className="text-xs uppercase tracking-wider text-text-muted font-medium">Avg Protein Deficiency</span>
          </div>
          <div className="font-mono text-3xl font-bold text-text-primary">{stats?.average_protein_deficiency}%</div>
          <p className="text-sm text-text-secondary mt-1">District average</p>
        </div>
      </div>

      {/* Map & Severity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-lg p-6 shadow-sm" data-testid="map-container">
          <h2 className="font-heading font-semibold text-2xl text-text-primary mb-4">
            District Deficiency Heat Map
          </h2>
          <div className="h-[400px] rounded-lg overflow-hidden border border-slate-200">
            <MapContainer
              center={[16.2060, 77.3566]}
              zoom={9}
              style={{ height: '100%', width: '100%' }}
            >
              <TileLayer
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              />
              {deficiencies.map((d) => {
                const severity = d.severity;
                const radius = severity === 'high' ? 20 : severity === 'moderate' ? 15 : 10;
                
                return (
                  <CircleMarker
                    key={d.id}
                    center={[d.coordinates.lat, d.coordinates.lng]}
                    radius={radius}
                    fillColor={COLORS[severity]}
                    color={COLORS[severity]}
                    fillOpacity={0.6}
                    weight={2}
                  >
                    <Popup>
                      <div className="p-2">
                        <h3 className="font-bold text-lg mb-2">{d.taluk}</h3>
                        <p className="text-sm"><strong>Iron:</strong> {d.iron_deficiency_percent}%</p>
                        <p className="text-sm"><strong>Protein:</strong> {d.protein_deficiency_percent}%</p>
                        <p className="text-sm"><strong>Vitamin A:</strong> {d.vitamin_a_deficiency_percent}%</p>
                        <p className="text-sm mt-2"><strong>Affected:</strong> {d.affected_population.toLocaleString()}</p>
                        <span className={`inline-block mt-2 px-2 py-1 text-xs rounded-full ${
                          severity === 'high' ? 'bg-red-100 text-red-800' :
                          severity === 'moderate' ? 'bg-yellow-100 text-yellow-800' :
                          'bg-green-100 text-green-800'
                        }`}>
                          {severity.toUpperCase()}
                        </span>
                      </div>
                    </Popup>
                  </CircleMarker>
                );
              })}
            </MapContainer>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm" data-testid="severity-distribution">
          <h2 className="font-heading font-semibold text-2xl text-text-primary mb-4">
            Severity Distribution
          </h2>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={severityData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, value }) => `${name}: ${value}`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {severityData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <div className="mt-6 space-y-2">
            {severityData.map((item) => (
              <div key={item.name} className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }}></div>
                  <span className="text-sm font-medium">{item.name} Severity</span>
                </div>
                <span className="font-mono font-bold">{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm" data-testid="deficiency-comparison-chart">
          <h2 className="font-heading font-semibold text-2xl text-text-primary mb-4">
            Taluk-wise Deficiency Comparison
          </h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Bar dataKey="Iron" fill="#B91C1C" />
              <Bar dataKey="Protein" fill="#F59E0B" />
              <Bar dataKey="Vitamin A" fill="#0369A1" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm" data-testid="trend-analysis-chart">
          <h2 className="font-heading font-semibold text-2xl text-text-primary mb-4">
            Deficiency Trends
          </h2>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="Iron" stroke="#B91C1C" strokeWidth={2} />
              <Line type="monotone" dataKey="Protein" stroke="#F59E0B" strokeWidth={2} />
              <Line type="monotone" dataKey="Vitamin A" stroke="#0369A1" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Detailed Table */}
      <div className="bg-white border border-slate-200 rounded-lg p-6 shadow-sm" data-testid="detailed-data-table">
        <h2 className="font-heading font-semibold text-2xl text-text-primary mb-4">
          Detailed Taluk Data
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-background-subtle">
              <tr>
                <th className="px-4 py-3 text-left text-sm font-semibold text-text-primary">Taluk</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-text-primary">Population</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-text-primary">Affected</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-text-primary">Iron %</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-text-primary">Protein %</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-text-primary">Vitamin A %</th>
                <th className="px-4 py-3 text-left text-sm font-semibold text-text-primary">Severity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {deficiencies.map((d) => (
                <tr key={d.id} className="hover:bg-background-subtle transition-colors">
                  <td className="px-4 py-3 font-medium">{d.taluk}</td>
                  <td className="px-4 py-3 font-mono">{d.total_population.toLocaleString()}</td>
                  <td className="px-4 py-3 font-mono">{d.affected_population.toLocaleString()}</td>
                  <td className="px-4 py-3 font-mono text-status-deficiency-high">{d.iron_deficiency_percent}%</td>
                  <td className="px-4 py-3 font-mono text-status-deficiency-moderate">{d.protein_deficiency_percent}%</td>
                  <td className="px-4 py-3 font-mono text-status-info">{d.vitamin_a_deficiency_percent}%</td>
                  <td className="px-4 py-3">
                    <span className={`inline-block px-3 py-1 text-xs font-medium rounded-full ${
                      d.severity === 'high' ? 'bg-red-100 text-red-800' :
                      d.severity === 'moderate' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-green-100 text-green-800'
                    }`}>
                      {d.severity.toUpperCase()}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
