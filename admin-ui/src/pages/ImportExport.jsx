import React, { useState } from 'react';
import { UploadCloud, Download, FileSpreadsheet, RefreshCw, CheckCircle, AlertCircle } from 'lucide-react';

function ImportExport() {
  const [loading, setLoading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      await processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = async (e) => {
    if (e.target.files && e.target.files[0]) {
      await processFile(e.target.files[0]);
    }
  };

  const processFile = (file) => {
    return new Promise((resolve) => {
      // Validate file extension
      const ext = file.name.split('.').pop().toLowerCase();
      if (ext !== 'xlsx' && ext !== 'xls') {
        setError('El archivo seleccionado debe ser un archivo de Excel (.xlsx o .xls)');
        return resolve();
      }

      setLoading(true);
      setError(null);
      setResult(null);

      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const fileBase64 = e.target.result;
          const res = await fetch('/api/admin/products/import', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fileBase64 })
          });

          const data = await res.json();
          if (res.ok && data.success) {
            setResult(data.stats);
          } else {
            setError(data.error || 'Ocurrió un error al importar el archivo.');
          }
        } catch (err) {
          setError('Error de red al conectar con el servidor.');
        } finally {
          setLoading(false);
          resolve();
        }
      };

      reader.onerror = () => {
        setError('Error al leer el archivo en el navegador.');
        setLoading(false);
        resolve();
      };

      reader.readAsDataURL(file);
    });
  };

  const handleExport = async () => {
    try {
      window.open('/api/admin/products/export', '_blank');
    } catch (err) {
      console.error('Error al exportar:', err);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      {/* Intro info */}
      <div className="glass-panel p-6 rounded-2xl">
        <h3 className="font-bold text-gray-200 text-lg flex items-center gap-2">
          <FileSpreadsheet className="w-5 h-5 text-indigo-400" />
          Sincronización Masiva con Excel
        </h3>
        <p className="text-sm text-gray-400 mt-2 leading-relaxed">
          Puedes actualizar masivamente todo el catálogo de celulares, precios y cuotas cargando el archivo de Excel estructurado del inventario. La importación borrará los modelos anteriores de las plataformas correspondientes y cargará la información actualizada en tiempo real.
        </p>
      </div>

      {/* Drag and Drop Importer */}
      <div className="glass-panel rounded-2xl overflow-hidden border border-gray-800">
        <div className="p-6 border-b border-gray-800 bg-slate-900/40">
          <h4 className="font-bold text-gray-200 text-sm">Cargar Archivo Excel</h4>
        </div>

        <div className="p-8">
          <div
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-2xl p-12 text-center flex flex-col items-center justify-center transition-all duration-300 relative ${
              dragActive 
                ? 'border-indigo-500 bg-indigo-500/5 glow-shadow' 
                : 'border-gray-800 hover:border-gray-700 bg-slate-900/10'
            }`}
          >
            <input
              type="file"
              id="file-upload"
              accept=".xlsx, .xls"
              onChange={handleFileChange}
              className="hidden"
              disabled={loading}
            />

            {loading ? (
              <div className="space-y-4">
                <RefreshCw className="w-12 h-12 text-indigo-500 animate-spin mx-auto" />
                <div>
                  <p className="font-bold text-gray-200 text-sm">Procesando y validando catálogo...</p>
                  <p className="text-xs text-gray-500 mt-1">Este proceso puede tardar unos segundos, por favor no recargues la página.</p>
                </div>
              </div>
            ) : (
              <label htmlFor="file-upload" className="cursor-pointer space-y-4">
                <div className="p-4 bg-slate-900 border border-gray-800 rounded-2xl w-16 h-16 flex items-center justify-center mx-auto hover:border-indigo-500/30 transition-colors">
                  <UploadCloud className="w-8 h-8 text-indigo-400" />
                </div>
                <div>
                  <p className="font-bold text-gray-200 text-sm">Arrastra y suelta tu archivo Excel aquí</p>
                  <p className="text-xs text-gray-500 mt-1.5">o haz clic para seleccionar desde tu computadora (.xlsx)</p>
                </div>
              </label>
            )}
          </div>

          {/* Feedback states */}
          {error && (
            <div className="mt-6 p-4 bg-rose-500/10 border border-rose-500/20 rounded-xl flex items-start gap-3 text-rose-400 text-xs">
              <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              <div>
                <h5 className="font-bold">Error de importación</h5>
                <p className="mt-1 leading-relaxed">{error}</p>
              </div>
            </div>
          )}

          {result && (
            <div className="mt-6 p-5 bg-emerald-500/10 border border-emerald-500/20 rounded-xl space-y-3">
              <div className="flex items-center gap-2 text-emerald-400 text-sm font-bold">
                <CheckCircle className="w-5 h-5 flex-shrink-0" />
                <span>Catálogo importado exitosamente</span>
              </div>
              <p className="text-xs text-gray-400">
                Se han actualizado las plataformas del chatbot con un total de <strong className="text-white font-mono">{result.total}</strong> productos registrados:
              </p>
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-xs pt-1">
                {Object.entries(result.byPlatform).map(([plat, count]) => (
                  <div key={plat} className="bg-slate-900/40 border border-gray-800/50 p-2.5 rounded-lg flex justify-between items-center">
                    <span className="text-gray-400 capitalize truncate pr-1">{plat.replace('_', ' ')}</span>
                    <span className="font-bold text-emerald-400 font-mono">{count}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Export Section */}
      <div className="glass-panel p-6 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h4 className="font-bold text-gray-200 text-sm flex items-center gap-2">
            <Download className="w-4 h-4 text-sky-400" />
            Descargar Respaldo de Inventario
          </h4>
          <p className="text-xs text-gray-400 mt-1 leading-relaxed">
            Exporta el estado actual del inventario de SQLite en un archivo de Excel para auditorías o modificaciones manuales.
          </p>
        </div>
        <button
          onClick={handleExport}
          className="w-full md:w-auto flex items-center justify-center gap-2 bg-slate-900 border border-gray-800 hover:border-sky-500/30 hover:bg-slate-800 text-gray-300 hover:text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-all"
        >
          <Download className="w-4 h-4" />
          Exportar Catálogo
        </button>
      </div>
    </div>
  );
}

export default ImportExport;
