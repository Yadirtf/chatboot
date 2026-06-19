import React, { useEffect, useState } from 'react';
import { Smartphone, MessageSquare, UserCheck, AlertCircle, RefreshCw } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchStats = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/admin/stats');
      if (!res.ok) throw new Error('Error al cargar estadísticas');
      const data = await res.json();
      setStats(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-96 gap-3">
        <RefreshCw className="w-8 h-8 text-indigo-500 animate-spin" />
        <p className="text-gray-400 text-sm">Cargando métricas de servidor...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 bg-rose-500/10 border border-rose-500/20 rounded-2xl flex items-center gap-4 text-rose-400">
        <AlertCircle className="w-8 h-8 flex-shrink-0" />
        <div>
          <h4 className="font-bold">Error de conexión</h4>
          <p className="text-sm">{error}</p>
        </div>
      </div>
    );
  }

  // Prepara datos de gráficos
  const brandData = stats.productsByBrand.map(b => ({
    name: b.brand,
    Cantidad: b.count
  }));

  const platformData = stats.productsByPlatform.map(p => ({
    name: p.platform.replace('_', ' ').toUpperCase(),
    Cantidad: p.count
  }));

  const stateData = stats.sessionsByState.map((s, idx) => ({
    name: s.state,
    value: s.count
  }));

  const COLORS = ['#6366f1', '#10b981', '#0ea5e9', '#f59e0b', '#f43f5e', '#a855f7', '#ec4899'];

  return (
    <div className="space-y-8">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Total Celulares */}
        <div className="glass-panel rounded-2xl p-6 relative overflow-hidden group hover:border-indigo-500/30 transition-all duration-300">
          <div className="absolute top-0 right-0 w-24 h-24 bg-indigo-500/5 rounded-full blur-2xl group-hover:bg-indigo-500/10 transition-all duration-300" />
          <div className="flex justify-between items-center">
            <div>
              <p className="text-sm font-medium text-gray-400">Modelos Registrados</p>
              <h3 className="text-3xl font-bold mt-2 text-white">{stats.totalProducts}</h3>
            </div>
            <div className="p-3 bg-indigo-500/10 text-indigo-400 rounded-xl border border-indigo-500/20">
              <Smartphone className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 text-xs text-indigo-400 font-semibold flex items-center gap-1">
            <span>Catálogo activo en chatbot</span>
          </div>
        </div>

        {/* Total Sesiones */}
        <div className="glass-panel rounded-2xl p-6 relative overflow-hidden group hover:border-sky-500/30 transition-all duration-300">
          <div className="absolute top-0 right-0 w-24 h-24 bg-sky-500/5 rounded-full blur-2xl group-hover:bg-sky-500/10 transition-all duration-300" />
          <div className="flex justify-between items-center">
            <div>
              <p className="text-sm font-medium text-gray-400">Conversaciones Totales</p>
              <h3 className="text-3xl font-bold mt-2 text-white">{stats.totalSessions}</h3>
            </div>
            <div className="p-3 bg-sky-500/10 text-sky-400 rounded-xl border border-sky-500/20">
              <MessageSquare className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 text-xs text-sky-400 font-semibold">
            Sesiones activas e historial de números
          </div>
        </div>

        {/* Leads Handed Off */}
        <div className={`glass-panel rounded-2xl p-6 relative overflow-hidden group hover:border-emerald-500/30 transition-all duration-300 ${stats.handedOffLeads > 0 ? 'glow-shadow-success border-emerald-500/20' : ''}`}>
          <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-2xl group-hover:bg-emerald-500/10 transition-all duration-300" />
          <div className="flex justify-between items-center">
            <div>
              <p className="text-sm font-medium text-gray-400">Leads para Asesor Humano</p>
              <h3 className="text-3xl font-bold mt-2 text-white">{stats.handedOffLeads}</h3>
            </div>
            <div className={`p-3 rounded-xl border ${stats.handedOffLeads > 0 ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40 animate-pulse' : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'}`}>
              <UserCheck className="w-6 h-6" />
            </div>
          </div>
          <div className="mt-4 text-xs text-emerald-400 font-semibold flex items-center gap-2">
            {stats.handedOffLeads > 0 ? (
              <span className="text-emerald-400 animate-pulse">● {stats.handedOffLeads} leads requieren atención inmediata</span>
            ) : (
              <span>Todos los leads atendidos</span>
            )}
          </div>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Brands chart */}
        <div className="glass-panel p-6 rounded-2xl">
          <h4 className="font-bold text-gray-200 mb-6">Top 5 Marcas en Inventario</h4>
          <div className="h-80">
            {brandData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-gray-500 text-sm">Sin datos de marcas</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={brandData}>
                  <XAxis dataKey="name" stroke="#6b7280" fontSize={12} tickLine={false} />
                  <YAxis stroke="#6b7280" fontSize={12} tickLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#111827', borderColor: '#1f2937', color: '#f3f4f6' }}
                    cursor={{ fill: 'rgba(255,255,255,0.03)' }}
                  />
                  <Bar dataKey="Cantidad" fill="#6366f1" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Sessions state chart */}
        <div className="glass-panel p-6 rounded-2xl">
          <h4 className="font-bold text-gray-200 mb-6">Distribución de Estados en Chat</h4>
          <div className="h-80 flex flex-col md:flex-row items-center justify-center gap-6">
            {stateData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-gray-500 text-sm">Sin sesiones activas</div>
            ) : (
              <>
                <div className="w-full md:w-3/5 h-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={stateData}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={90}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {stateData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ backgroundColor: '#111827', borderColor: '#1f2937', color: '#f3f4f6' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="w-full md:w-2/5 flex flex-col gap-2 max-h-72 overflow-y-auto pr-2">
                  {stateData.map((entry, index) => (
                    <div key={entry.name} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                        <span className="text-gray-400 capitalize truncate max-w-[120px]">{entry.name}</span>
                      </div>
                      <span className="font-bold text-gray-200">{entry.value}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Platforms distribution chart */}
      <div className="glass-panel p-6 rounded-2xl">
        <h4 className="font-bold text-gray-200 mb-6">Distribución por Plataformas de Financiamiento</h4>
        <div className="h-64">
          {platformData.length === 0 ? (
            <div className="h-full flex items-center justify-center text-gray-500 text-sm">Sin datos por plataforma</div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={platformData} layout="vertical">
                <XAxis type="number" stroke="#6b7280" fontSize={10} tickLine={false} />
                <YAxis dataKey="name" type="category" stroke="#6b7280" fontSize={10} tickLine={false} width={150} />
                <Tooltip contentStyle={{ backgroundColor: '#111827', borderColor: '#1f2937', color: '#f3f4f6' }} />
                <Bar dataKey="Cantidad" fill="#0ea5e9" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
