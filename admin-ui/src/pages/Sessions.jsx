import React, { useEffect, useState } from 'react';
import { Search, MessageSquare, UserCheck, Trash2, RotateCcw, HelpCircle, User, Phone, FileText, Mail, RefreshCw } from 'lucide-react';

function Sessions() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedSession, setSelectedSession] = useState(null);
  const [filterHandoff, setFilterHandoff] = useState('all'); // 'all', 'handed_off', 'bot'

  const fetchSessions = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/sessions');
      const data = await res.json();
      setSessions(data || []);
      
      // Keep selected session updated
      if (selectedSession) {
        const updated = data.find(s => s.phoneNumber === selectedSession.phoneNumber);
        if (updated) setSelectedSession(updated);
      }
    } catch (err) {
      console.error('Error al cargar sesiones:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSessions();
  }, []);

  const handleSelectSession = (session) => {
    setSelectedSession(session);
  };

  const handleUpdateSession = async (phone, updates) => {
    try {
      const res = await fetch(`/api/admin/sessions/${phone}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });
      if (res.ok) {
        fetchSessions();
      }
    } catch (err) {
      console.error('Error al actualizar sesión:', err);
    }
  };

  const handleResetSession = async (phone) => {
    if (!window.confirm('¿Está seguro de reiniciar esta conversación? Se borrará el contexto recopilado.')) return;
    await handleUpdateSession(phone, {
      state: 'welcome',
      context: {},
      leadData: {},
      isHandedOff: false
    });
    alert('Sesión reiniciada con éxito. El bot volverá a responder.');
  };

  const handleDeleteSession = async (phone) => {
    if (!window.confirm('¿Está seguro de eliminar esta sesión por completo?')) return;
    try {
      const res = await fetch(`/api/admin/sessions/${phone}`, { method: 'DELETE' });
      if (res.ok) {
        if (selectedSession && selectedSession.phoneNumber === phone) {
          setSelectedSession(null);
        }
        fetchSessions();
      }
    } catch (err) {
      console.error('Error al borrar sesión:', err);
    }
  };

  // Filtrado
  const filteredSessions = sessions.filter(s => {
    const matchesSearch = s.phoneNumber.includes(search) || 
                          (s.leadData?.name && s.leadData.name.toLowerCase().includes(search.toLowerCase())) ||
                          (s.leadData?.cedula && s.leadData.cedula.includes(search));
    
    if (filterHandoff === 'handed_off') {
      return matchesSearch && s.isHandedOff;
    } else if (filterHandoff === 'bot') {
      return matchesSearch && !s.isHandedOff;
    }
    return matchesSearch;
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 h-[calc(100vh-12rem)]">
      {/* Left List Pane */}
      <div className="lg:col-span-1 flex flex-col glass-panel rounded-2xl overflow-hidden border border-gray-800 h-full">
        {/* Search & Filter Header */}
        <div className="p-4 border-b border-gray-800 bg-slate-900/40 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar por teléfono o nombre..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-955 border border-gray-800 rounded-xl pl-10 pr-4 py-2 text-xs text-gray-200 placeholder-gray-500 focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="flex gap-2">
            {['all', 'handed_off', 'bot'].map((f) => (
              <button
                key={f}
                onClick={() => setFilterHandoff(f)}
                className={`flex-1 py-1.5 rounded-lg text-[10px] font-bold border capitalize transition-colors ${
                  filterHandoff === f
                    ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300'
                    : 'bg-slate-950 border-gray-800 text-gray-400 hover:text-gray-200'
                }`}
              >
                {f === 'all' ? 'Todos' : f === 'handed_off' ? 'Leads (Asesor)' : 'Manejados por Bot'}
              </button>
            ))}
          </div>
        </div>

        {/* Sessions list */}
        <div className="flex-1 overflow-y-auto divide-y divide-gray-800/50">
          {loading ? (
            <div className="p-8 text-center text-gray-500">
              <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-indigo-500" />
              Cargando conversaciones...
            </div>
          ) : filteredSessions.length === 0 ? (
            <div className="p-8 text-center text-gray-500 text-xs">
              No hay conversaciones registradas.
            </div>
          ) : (
            filteredSessions.map((session) => {
              const isSelected = selectedSession && selectedSession.phoneNumber === session.phoneNumber;
              return (
                <div
                  key={session.phoneNumber}
                  onClick={() => handleSelectSession(session)}
                  className={`p-4 cursor-pointer hover:bg-slate-900/40 transition-colors flex justify-between items-start gap-2 ${
                    isSelected ? 'bg-indigo-950/20 border-l-4 border-indigo-500' : ''
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-white font-mono">{session.phoneNumber}</span>
                      {session.isHandedOff && (
                        <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase animate-pulse">
                          Lead
                        </span>
                      )}
                    </div>
                    <div className="text-gray-400 text-xs truncate font-medium mt-1">
                      {session.leadData?.name || <span className="italic text-gray-600">Cliente Anónimo</span>}
                    </div>
                    <div className="text-[10px] text-gray-500 mt-1 capitalize">
                      Estado: <span className="text-indigo-400 font-mono">{session.state}</span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Right Details Pane */}
      <div className="lg:col-span-2 glass-panel rounded-2xl border border-gray-800 h-full overflow-hidden flex flex-col bg-slate-950/20">
        {selectedSession ? (
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Header info */}
            <div className="p-6 border-b border-gray-800 bg-slate-900/20 flex flex-col md:flex-row md:justify-between md:items-center gap-4">
              <div>
                <h3 className="font-bold text-gray-200 text-base flex items-center gap-2">
                  <span className="font-mono">{selectedSession.phoneNumber}</span>
                  {selectedSession.isHandedOff && (
                    <span className="bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full text-xs font-semibold">
                      Requiere Atención Humana
                    </span>
                  )}
                </h3>
                <p className="text-xs text-gray-500 mt-1">
                  ID Conversación en SQLite
                </p>
              </div>

              {/* Administrative Actions toolbar */}
              <div className="flex gap-2">
                {/* Reset button */}
                <button
                  onClick={() => handleResetSession(selectedSession.phoneNumber)}
                  className="flex items-center gap-1.5 bg-slate-900 border border-gray-800 hover:border-indigo-500/30 hover:bg-slate-800 text-gray-300 hover:text-white px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors"
                  title="Reiniciar chat y limpiar memoria"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reiniciar
                </button>

                {/* Handoff toggle */}
                <button
                  onClick={() => handleUpdateSession(selectedSession.phoneNumber, { isHandedOff: !selectedSession.isHandedOff })}
                  className={`flex items-center gap-1.5 border px-3 py-1.5 rounded-xl text-xs font-semibold transition-all duration-300 ${
                    selectedSession.isHandedOff
                      ? 'bg-emerald-500/10 border-emerald-500 text-emerald-400 hover:bg-emerald-500/20'
                      : 'bg-slate-900 border-gray-800 text-gray-400 hover:text-gray-200'
                  }`}
                >
                  {selectedSession.isHandedOff ? <UserCheck className="w-3.5 h-3.5" /> : <Phone className="w-3.5 h-3.5" />}
                  {selectedSession.isHandedOff ? 'Entregado a Asesor' : 'Maneja el Bot'}
                </button>

                {/* Delete button */}
                <button
                  onClick={() => handleDeleteSession(selectedSession.phoneNumber)}
                  className="bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 hover:border-rose-500/40 text-rose-400 p-1.5 rounded-xl transition-all"
                  title="Eliminar sesión"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Scrollable details */}
            <div className="flex-1 overflow-y-auto p-6 space-y-8">
              {/* Lead Information Card */}
              <div className="glass-panel p-5 rounded-xl border border-gray-800/80">
                <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                  <User className="w-4 h-4" />
                  Datos del Cliente (Lead)
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                  <div className="flex items-center gap-3 bg-slate-950/40 p-3 rounded-lg border border-gray-800/30">
                    <User className="w-4 h-4 text-gray-500" />
                    <div>
                      <p className="text-[10px] text-gray-500 font-bold uppercase">Nombre Completo</p>
                      <p className="text-white font-medium mt-0.5">
                        {selectedSession.leadData?.name || <span className="italic text-gray-600">No recopilado</span>}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 bg-slate-950/40 p-3 rounded-lg border border-gray-800/30">
                    <FileText className="w-4 h-4 text-gray-500" />
                    <div>
                      <p className="text-[10px] text-gray-500 font-bold uppercase">Cédula de Ciudadanía</p>
                      <p className="text-white font-medium mt-0.5">
                        {selectedSession.leadData?.cedula || <span className="italic text-gray-600">No recopilada</span>}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 bg-slate-950/40 p-3 rounded-lg border border-gray-800/30">
                    <Phone className="w-4 h-4 text-gray-500" />
                    <div>
                      <p className="text-[10px] text-gray-500 font-bold uppercase">Celular Activo</p>
                      <p className="text-white font-medium mt-0.5">
                        {selectedSession.leadData?.phone || selectedSession.phoneNumber}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 bg-slate-950/40 p-3 rounded-lg border border-gray-800/30">
                    <Mail className="w-4 h-4 text-gray-500" />
                    <div>
                      <p className="text-[10px] text-gray-500 font-bold uppercase">Correo Electrónico</p>
                      <p className="text-white font-medium mt-0.5 truncate">
                        {selectedSession.leadData?.email || <span className="italic text-gray-600">No recopilado</span>}
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bot Conversational Context Variables */}
              <div className="glass-panel p-5 rounded-xl border border-gray-800/80">
                <h4 className="text-xs font-bold text-sky-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                  <HelpCircle className="w-4 h-4" />
                  Contexto de Conversación Recopilado
                </h4>
                
                {Object.keys(selectedSession.context || {}).length === 0 ? (
                  <p className="text-gray-500 text-xs italic">No hay contexto guardado para este cliente.</p>
                ) : (
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-xs">
                    {Object.entries(selectedSession.context).map(([key, val]) => (
                      <div key={key} className="bg-slate-950/20 border border-gray-800/60 p-3 rounded-lg flex flex-col justify-between">
                        <span className="text-gray-550 font-bold capitalize">{key.replace(/([A-Z])/g, ' $1')}</span>
                        <span className="text-white font-mono text-sm mt-1.5 capitalize">
                          {typeof val === 'boolean' ? (val ? 'Sí' : 'No') : String(val)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* JSON Raw Output */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider">Detalles RAW (SQLite JSON)</h4>
                <pre className="bg-slate-950 border border-gray-800 rounded-xl p-4 text-[11px] font-mono text-indigo-300 overflow-x-auto max-h-48 scrollbar">
                  {JSON.stringify(selectedSession, null, 2)}
                </pre>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-gray-500 gap-3 p-8">
            <MessageSquare className="w-12 h-12 text-slate-800 animate-pulse" />
            <p className="text-sm">Selecciona una conversación del listado para ver su historial y gestionar su estado.</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default Sessions;
