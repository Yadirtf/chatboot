import React, { useState } from 'react';
import { LayoutDashboard, Smartphone, MessageSquare, FileSpreadsheet, Activity } from 'lucide-react';
import Dashboard from './pages/Dashboard';
import Products from './pages/Products';
import Sessions from './pages/Sessions';
import ImportExport from './pages/ImportExport';

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'products', label: 'Catálogo de Celulares', icon: Smartphone },
    { id: 'sessions', label: 'Chats y Leads', icon: MessageSquare },
    { id: 'import-export', label: 'Importar / Exportar', icon: FileSpreadsheet },
  ];

  return (
    <div className="flex h-screen bg-cyber-bg text-gray-100 overflow-hidden font-sans">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-950 border-r border-gray-800 flex flex-col z-20">
        <div className="p-6 border-b border-gray-800 flex items-center gap-3">
          <div className="p-2 bg-indigo-600/20 text-indigo-400 rounded-lg border border-indigo-500/30">
            <Activity className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h1 className="font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-sky-400 tracking-wider">
              CHATBOT ADMIN
            </h1>
            <p className="text-xs text-gray-500 font-medium">Asesor Comercial Celulares</p>
          </div>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-300 ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/20 border border-indigo-500'
                    : 'text-gray-400 hover:bg-slate-900 hover:text-gray-200 border border-transparent'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'text-white' : 'text-gray-400'}`} />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="p-6 border-t border-gray-800 text-center text-xs text-gray-500">
          Versión 1.0.0 &copy; 2026
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col overflow-hidden relative">
        {/* Glow Effects */}
        <div className="absolute top-0 right-0 w-96 h-96 bg-indigo-500/5 rounded-full blur-[100px] pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-sky-500/5 rounded-full blur-[100px] pointer-events-none" />

        {/* Top Header */}
        <header className="h-16 border-b border-gray-800 bg-slate-900/20 backdrop-blur-md flex items-center justify-between px-8 z-10">
          <h2 className="text-lg font-semibold text-gray-200 capitalize">
            {navItems.find((item) => item.id === activeTab)?.label}
          </h2>
          <div className="flex items-center gap-4">
            <span className="flex h-2.5 w-2.5 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <span className="text-xs text-gray-400 font-medium">Servicio Activo</span>
          </div>
        </header>

        {/* Content Page wrapper */}
        <div className="flex-1 overflow-y-auto p-8 z-10">
          {activeTab === 'dashboard' && <Dashboard />}
          {activeTab === 'products' && <Products />}
          {activeTab === 'sessions' && <Sessions />}
          {activeTab === 'import-export' && <ImportExport />}
        </div>
      </main>
    </div>
  );
}

export default App;
