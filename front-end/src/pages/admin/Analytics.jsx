import React, { useState, useEffect } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';
import axiosClient from '../../api/axiosClient';

const COLORS = ['#8bcefe', '#ffa2ed', '#cfddf9', '#5de0a0', '#f9a8d4'];

const AdminAnalytics = () => {
  const [dashData, setDashData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await axiosClient.get('/dashboard/admin');
        setDashData(data);
      } catch { /* empty */ }
      finally { setLoading(false); }
    };
    load();
  }, []);

  // Build bar chart data from crimeData (grouped by month)
  const crimeData = [];
  if (dashData?.crimeData?.length) {
    const months = {};
    dashData.crimeData.forEach(r => {
      const monthName = ['','Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][r.month] || `M${r.month}`;
      if (!months[monthName]) months[monthName] = { month: monthName };
      months[monthName][r.crime_type.toLowerCase()] = r.count;
    });
    Object.values(months).forEach(m => crimeData.push(m));
  }

  // Get unique crime types for bars
  const crimeTypes = [...new Set((dashData?.crimeData || []).map(r => r.crime_type.toLowerCase()))];

  const pieData = dashData?.caseDistribution || [];

  return (
    <div className="space-y-xl animate-fade-in">
      <header>
        <h2 className="text-headline-md text-on-surface">Crime & Judicial Analytics</h2>
        <p className="text-body-sm text-on-surface-variant">Real-time statistics across all jurisdictions</p>
      </header>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-2 border-white/10 border-t-blue-500 rounded-full animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter">
          {/* Crime Trends */}
          <div className="bg-surface-container p-lg rounded-2xl border border-outline-variant">
            <h3 className="text-title-sm text-on-surface mb-xl">Crime Incidence Trends</h3>
            <div className="h-80 w-full">
              {crimeData.length === 0 ? (
                <div className="flex items-center justify-center h-full text-slate-500 text-[13px]">No crime data available</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={crimeData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#44171a" />
                    <XAxis dataKey="month" stroke="#d69d9d" />
                    <YAxis stroke="#d69d9d" />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#320d10', border: '1px solid #9a6869' }}
                      itemStyle={{ color: '#ffdedd' }}
                    />
                    <Legend />
                    {crimeTypes.map((type, idx) => (
                      <Bar key={type} dataKey={type} fill={COLORS[idx % COLORS.length]} radius={[4, 4, 0, 0]} />
                    ))}
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Case Status Distribution */}
          <div className="bg-surface-container p-lg rounded-2xl border border-outline-variant">
            <h3 className="text-title-sm text-on-surface mb-xl">System-wide Case Distribution</h3>
            <div className="h-80 w-full">
              {pieData.length === 0 ? (
                <div className="flex items-center justify-center h-full text-slate-500 text-[13px]">No case data available</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#320d10', border: '1px solid #9a6869' }}
                      itemStyle={{ color: '#ffdedd' }}
                    />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminAnalytics;
