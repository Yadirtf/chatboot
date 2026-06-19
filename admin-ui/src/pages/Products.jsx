import React, { useEffect, useState } from 'react';
import { Search, Filter, Plus, Edit, Trash2, X, RefreshCw, ChevronLeft, ChevronRight } from 'lucide-react';

function Products() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [limit] = useState(15);
  const [offset, setOffset] = useState(0);

  // Filters
  const [search, setSearch] = useState('');
  const [platform, setPlatform] = useState('');
  const [phoneType, setPhoneType] = useState('');
  const [condition, setCondition] = useState('');
  const [brand, setBrand] = useState('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentProduct, setCurrentProduct] = useState(null); // null means adding new
  const [formData, setFormData] = useState(getInitialFormState());

  function getInitialFormState() {
    return {
      model: '',
      brand: '',
      phoneType: 'android',
      condition: 'new',
      platform: 'android_contado',
      price: '',
      priceToBill: '',
      initial10pct: '',
      initial20pct: '',
      initial20nsc: '',
      initial30pct: '',
      initial30nsc: '',
      initial40pct: '',
      initial45pct: '',
      initial50pct: '',
    };
  }

  const fetchProducts = async () => {
    setLoading(true);
    try {
      const query = new URLSearchParams({
        limit,
        offset,
        model: search,
        platform,
        phoneType,
        condition,
        brand,
      });
      const res = await fetch(`/api/admin/products?${query}`);
      const data = await res.json();
      setProducts(data.products || []);
      setTotal(data.pagination?.total || 0);
    } catch (err) {
      console.error('Error al cargar productos:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [offset, platform, phoneType, condition, brand]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setOffset(0);
    fetchProducts();
  };

  const handleOpenAddModal = () => {
    setCurrentProduct(null);
    setFormData(getInitialFormState());
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (product) => {
    setCurrentProduct(product);
    setFormData({
      model: product.model || '',
      brand: product.brand || '',
      phoneType: product.phoneType || 'android',
      condition: product.condition || 'new',
      platform: product.platform || 'android_contado',
      price: product.price || '',
      priceToBill: product.priceToBill || '',
      initial10pct: product.initial10pct || '',
      initial20pct: product.initial20pct || '',
      initial20nsc: product.initial20nsc || '',
      initial30pct: product.initial30pct || '',
      initial30nsc: product.initial30nsc || '',
      initial40pct: product.initial40pct || '',
      initial45pct: product.initial45pct || '',
      initial50pct: product.initial50pct || '',
    });
    setIsModalOpen(true);
  };

  const handleDeleteProduct = async (id) => {
    if (!window.confirm('¿Está seguro de eliminar este producto?')) return;
    try {
      const res = await fetch(`/api/admin/products/${id}`, { method: 'DELETE' });
      if (res.ok) {
        fetchProducts();
      }
    } catch (err) {
      console.error('Error al borrar:', err);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Parse numeric fields
    const payload = {
      ...formData,
      price: parseFloat(formData.price),
      priceToBill: formData.priceToBill ? parseFloat(formData.priceToBill) : null,
      initial10pct: formData.initial10pct ? parseFloat(formData.initial10pct) : null,
      initial20pct: formData.initial20pct ? parseFloat(formData.initial20pct) : null,
      initial20nsc: formData.initial20nsc ? parseFloat(formData.initial20nsc) : null,
      initial30pct: formData.initial30pct ? parseFloat(formData.initial30pct) : null,
      initial30nsc: formData.initial30nsc ? parseFloat(formData.initial30nsc) : null,
      initial40pct: formData.initial40pct ? parseFloat(formData.initial40pct) : null,
      initial45pct: formData.initial45pct ? parseFloat(formData.initial45pct) : null,
      initial50pct: formData.initial50pct ? parseFloat(formData.initial50pct) : null,
    };

    try {
      let url = '/api/admin/products';
      let method = 'POST';

      if (currentProduct) {
        url = `/api/admin/products/${currentProduct.id}`;
        method = 'PUT';
      }

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setIsModalOpen(false);
        fetchProducts();
      } else {
        const errorData = await res.json();
        alert(`Error: ${errorData.error}`);
      }
    } catch (err) {
      console.error('Error al guardar:', err);
    }
  };

  const formatCOP = (value) => {
    if (value === null || value === undefined || value === '') return 'N/A';
    return `$${Math.round(value).toLocaleString('es-CO')}`;
  };

  return (
    <div className="space-y-6">
      {/* Header and Controls */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        {/* Search */}
        <form onSubmit={handleSearchSubmit} className="flex w-full md:w-auto gap-2">
          <div className="relative flex-1 md:w-80">
            <Search className="w-4 h-4 text-gray-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Buscar por modelo..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-900 border border-gray-800 rounded-xl pl-10 pr-4 py-2 text-sm text-gray-200 placeholder-gray-500 focus:outline-none focus:border-indigo-500 transition-colors"
            />
          </div>
          <button type="submit" className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl text-sm font-semibold transition-colors">
            Buscar
          </button>
        </form>

        {/* Add Product Button */}
        <button
          onClick={handleOpenAddModal}
          className="w-full md:w-auto flex items-center justify-center gap-2 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white px-5 py-2.5 rounded-xl text-sm font-semibold shadow-lg shadow-indigo-500/10 transition-all border border-indigo-500/30"
        >
          <Plus className="w-4 h-4" />
          Agregar Celular
        </button>
      </div>

      {/* Filters Bar */}
      <div className="glass-panel p-4 rounded-xl flex flex-wrap gap-4 items-center">
        <div className="flex items-center gap-2 text-xs text-gray-400 font-medium mr-2">
          <Filter className="w-3.5 h-3.5 text-indigo-400" />
          <span>Filtros Rápidos:</span>
        </div>

        {/* Platform */}
        <select
          value={platform}
          onChange={(e) => { setPlatform(e.target.value); setOffset(0); }}
          className="bg-slate-900 border border-gray-800 rounded-lg text-xs text-gray-300 py-1.5 px-3 focus:outline-none focus:border-indigo-500"
        >
          <option value="">Plataforma (Todas)</option>
          <option value="android_contado">Android Contado</option>
          <option value="iphone_contado">iPhone Contado</option>
          <option value="krediya">Krediya</option>
          <option value="payjoy">Payjoy</option>
          <option value="credimovil">Credimovil</option>
          <option value="addi_sistecredito">Addi / Sistecredito</option>
          <option value="banco_bogota">Banco Bogotá / Confiamos</option>
          <option value="uno_mas_uno">Uno + 1</option>
        </select>

        {/* Phone Type */}
        <select
          value={phoneType}
          onChange={(e) => { setPhoneType(e.target.value); setOffset(0); }}
          className="bg-slate-900 border border-gray-800 rounded-lg text-xs text-gray-300 py-1.5 px-3 focus:outline-none focus:border-indigo-500"
        >
          <option value="">Tipo (Todos)</option>
          <option value="android">Android</option>
          <option value="iphone">iPhone</option>
        </select>

        {/* Condition */}
        <select
          value={condition}
          onChange={(e) => { setCondition(e.target.value); setOffset(0); }}
          className="bg-slate-900 border border-gray-800 rounded-lg text-xs text-gray-300 py-1.5 px-3 focus:outline-none focus:border-indigo-500"
        >
          <option value="">Condición (Todas)</option>
          <option value="new">Nuevo</option>
          <option value="open_box">Open Box / Seminuevo</option>
        </select>

        {/* Clear Filters */}
        {(platform || phoneType || condition || search) && (
          <button
            onClick={() => {
              setPlatform('');
              setPhoneType('');
              setCondition('');
              setSearch('');
              setOffset(0);
            }}
            className="text-xs text-indigo-400 hover:text-indigo-300 underline font-medium ml-auto"
          >
            Limpiar Filtros
          </button>
        )}
      </div>

      {/* Table Section */}
      <div className="glass-panel rounded-2xl overflow-hidden border border-gray-800">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-800 bg-slate-900/40 text-xs text-gray-400 font-semibold uppercase tracking-wider">
                <th className="py-4 px-6">ID</th>
                <th className="py-4 px-6">Modelo</th>
                <th className="py-4 px-6">Marca</th>
                <th className="py-4 px-6">Tipo / Condición</th>
                <th className="py-4 px-6">Plataforma</th>
                <th className="py-4 px-6 text-right">Precio Público</th>
                <th className="py-4 px-6 text-center">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/50 text-sm text-gray-300">
              {loading ? (
                <tr>
                  <td colSpan="7" className="py-12 text-center text-gray-500">
                    <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-indigo-500" />
                    Cargando celulares del catálogo...
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-12 text-center text-gray-500">
                    No se encontraron productos registrados con los filtros seleccionados.
                  </td>
                </tr>
              ) : (
                products.map((product) => (
                  <tr key={product.id} className="hover:bg-slate-900/20 transition-colors">
                    <td className="py-4 px-6 text-gray-500 font-mono">#{product.id}</td>
                    <td className="py-4 px-6 font-bold text-white">{product.model}</td>
                    <td className="py-4 px-6">
                      <span className="bg-slate-800 text-gray-300 text-xs px-2.5 py-1 rounded-md border border-gray-700">
                        {product.brand || 'No detectada'}
                      </span>
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex items-center gap-1.5 text-xs">
                        <span className={`capitalize ${product.phoneType === 'iphone' ? 'text-sky-400' : 'text-emerald-400'}`}>
                          {product.phoneType}
                        </span>
                        <span className="text-gray-600">•</span>
                        <span className={`capitalize ${product.condition === 'new' ? 'text-gray-400' : 'text-amber-400'}`}>
                          {product.condition === 'open_box' ? 'Open Box' : 'Nuevo'}
                        </span>
                      </div>
                    </td>
                    <td className="py-4 px-6">
                      <span className="text-xs uppercase text-indigo-300 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20 font-medium">
                        {product.platform.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-right font-bold text-white font-mono">
                      {formatCOP(product.price)}
                    </td>
                    <td className="py-4 px-6">
                      <div className="flex justify-center items-center gap-3">
                        <button
                          onClick={() => handleOpenEditModal(product)}
                          className="p-1.5 text-sky-400 hover:bg-sky-500/10 rounded-lg transition-colors border border-transparent hover:border-sky-500/20"
                          title="Editar"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteProduct(product.id)}
                          className="p-1.5 text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors border border-transparent hover:border-rose-500/20"
                          title="Eliminar"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        {total > limit && (
          <div className="p-4 border-t border-gray-800 bg-slate-900/10 flex justify-between items-center text-xs text-gray-400 font-medium">
            <span>
              Mostrando {offset + 1} - {Math.min(offset + limit, total)} de {total} modelos
            </span>
            <div className="flex gap-2">
              <button
                disabled={offset === 0}
                onClick={() => setOffset(prev => Math.max(0, prev - limit))}
                className="bg-slate-900 border border-gray-800 hover:bg-slate-800 text-gray-300 p-2 rounded-lg disabled:opacity-30 disabled:hover:bg-slate-900 transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                disabled={offset + limit >= total}
                onClick={() => setOffset(prev => prev + limit)}
                className="bg-slate-900 border border-gray-800 hover:bg-slate-800 text-gray-300 p-2 rounded-lg disabled:opacity-30 disabled:hover:bg-slate-900 transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal Dialog */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm overflow-y-auto">
          <div className="bg-slate-900 border border-gray-800 rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl glow-shadow overflow-hidden">
            {/* Modal Header */}
            <div className="p-6 border-b border-gray-800 flex justify-between items-center bg-slate-950/40">
              <h3 className="font-bold text-gray-100 text-lg">
                {currentProduct ? `Editar Celular: ${currentProduct.model}` : 'Agregar Nuevo Celular'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-white p-1 rounded-lg">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
              {/* Basic Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-gray-400 mb-1.5 font-semibold">Modelo (*)</label>
                  <input
                    type="text"
                    name="model"
                    required
                    value={formData.model}
                    onChange={handleInputChange}
                    placeholder="Ej. Samsung Galaxy S24 Ultra"
                    className="w-full bg-slate-950 border border-gray-800 rounded-xl px-4 py-2 text-sm text-gray-200 focus:outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1.5 font-semibold">Marca</label>
                  <input
                    type="text"
                    name="brand"
                    value={formData.brand}
                    onChange={handleInputChange}
                    placeholder="Ej. Samsung, Apple, Xiaomi"
                    className="w-full bg-slate-950 border border-gray-800 rounded-xl px-4 py-2 text-sm text-gray-200 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* Type, Condition & Platform */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-gray-400 mb-1.5 font-semibold">Tipo Celular</label>
                  <select
                    name="phoneType"
                    value={formData.phoneType}
                    onChange={handleInputChange}
                    className="w-full bg-slate-950 border border-gray-800 rounded-xl px-4 py-2 text-sm text-gray-200 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="android">Android</option>
                    <option value="iphone">iPhone</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1.5 font-semibold">Condición</label>
                  <select
                    name="condition"
                    value={formData.condition}
                    onChange={handleInputChange}
                    className="w-full bg-slate-950 border border-gray-800 rounded-xl px-4 py-2 text-sm text-gray-200 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="new">Nuevo</option>
                    <option value="open_box">Open Box / Seminuevo</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1.5 font-semibold">Plataforma (*)</label>
                  <select
                    name="platform"
                    value={formData.platform}
                    onChange={handleInputChange}
                    className="w-full bg-slate-950 border border-gray-800 rounded-xl px-4 py-2 text-sm text-gray-200 focus:outline-none focus:border-indigo-500"
                  >
                    <option value="android_contado">Android Contado</option>
                    <option value="iphone_contado">iPhone Contado</option>
                    <option value="krediya">Krediya</option>
                    <option value="payjoy">Payjoy</option>
                    <option value="credimovil">Credimovil</option>
                    <option value="addi_sistecredito">Addi / Sistecredito</option>
                    <option value="banco_bogota">Banco Bogotá / Confiamos</option>
                    <option value="uno_mas_uno">Uno + 1</option>
                  </select>
                </div>
              </div>

              {/* Prices */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-gray-400 mb-1.5 font-semibold">Precio Público (COP) (*)</label>
                  <input
                    type="number"
                    name="price"
                    required
                    value={formData.price}
                    onChange={handleInputChange}
                    placeholder="Ej. 1200000"
                    className="w-full bg-slate-950 border border-gray-800 rounded-xl px-4 py-2 text-sm text-gray-200 focus:outline-none focus:border-indigo-500 font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-1.5 font-semibold">Precio Facturar (COP) (Krediya/Payjoy)</label>
                  <input
                    type="number"
                    name="priceToBill"
                    value={formData.priceToBill}
                    onChange={handleInputChange}
                    placeholder="Opcional. Ej. 1050000"
                    className="w-full bg-slate-950 border border-gray-800 rounded-xl px-4 py-2 text-sm text-gray-200 focus:outline-none focus:border-indigo-500 font-mono"
                  />
                </div>
              </div>

              {/* Expansion block for Cuotas Iniciales */}
              <div className="border-t border-gray-800 pt-4">
                <h4 className="text-xs text-indigo-400 font-bold mb-4 tracking-wide uppercase">Cuotas Iniciales (Valores de plataforma, opcional)</h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-[10px] text-gray-400 mb-1 font-semibold">Inicial 10% (Credimovil)</label>
                    <input
                      type="number"
                      name="initial10pct"
                      value={formData.initial10pct}
                      onChange={handleInputChange}
                      className="w-full bg-slate-950 border border-gray-850 rounded-lg px-3 py-1.5 text-xs text-gray-200 focus:outline-none focus:border-indigo-500 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-400 mb-1 font-semibold">Inicial 20% (Uno+1)</label>
                    <input
                      type="number"
                      name="initial20pct"
                      value={formData.initial20pct}
                      onChange={handleInputChange}
                      className="w-full bg-slate-950 border border-gray-850 rounded-lg px-3 py-1.5 text-xs text-gray-200 focus:outline-none focus:border-indigo-500 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-400 mb-1 font-semibold">Inicial 20% NSC (Uno+1)</label>
                    <input
                      type="number"
                      name="initial20nsc"
                      value={formData.initial20nsc}
                      onChange={handleInputChange}
                      className="w-full bg-slate-950 border border-gray-855 rounded-lg px-3 py-1.5 text-xs text-gray-200 focus:outline-none focus:border-indigo-500 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-400 mb-1 font-semibold">Inicial 30% (Krediya/Payjoy/Uno+1)</label>
                    <input
                      type="number"
                      name="initial30pct"
                      value={formData.initial30pct}
                      onChange={handleInputChange}
                      className="w-full bg-slate-950 border border-gray-850 rounded-lg px-3 py-1.5 text-xs text-gray-200 focus:outline-none focus:border-indigo-500 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-400 mb-1 font-semibold">Inicial 30% NSC (Uno+1)</label>
                    <input
                      type="number"
                      name="initial30nsc"
                      value={formData.initial30nsc}
                      onChange={handleInputChange}
                      className="w-full bg-slate-950 border border-gray-850 rounded-lg px-3 py-1.5 text-xs text-gray-200 focus:outline-none focus:border-indigo-500 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-400 mb-1 font-semibold">Inicial 40% (Krediya/Credimovil)</label>
                    <input
                      type="number"
                      name="initial40pct"
                      value={formData.initial40pct}
                      onChange={handleInputChange}
                      className="w-full bg-slate-950 border border-gray-850 rounded-lg px-3 py-1.5 text-xs text-gray-200 focus:outline-none focus:border-indigo-500 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-400 mb-1 font-semibold">Inicial 45% (Krediya)</label>
                    <input
                      type="number"
                      name="initial45pct"
                      value={formData.initial45pct}
                      onChange={handleInputChange}
                      className="w-full bg-slate-950 border border-gray-850 rounded-lg px-3 py-1.5 text-xs text-gray-200 focus:outline-none focus:border-indigo-500 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-gray-400 mb-1 font-semibold">Inicial 50% (Krediya/Credimovil)</label>
                    <input
                      type="number"
                      name="initial50pct"
                      value={formData.initial50pct}
                      onChange={handleInputChange}
                      className="w-full bg-slate-950 border border-gray-850 rounded-lg px-3 py-1.5 text-xs text-gray-200 focus:outline-none focus:border-indigo-500 font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Submit Buttons */}
              <div className="border-t border-gray-800 pt-6 flex justify-end gap-3 bg-slate-950/20">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="bg-slate-900 border border-gray-800 text-gray-400 hover:text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl text-sm font-semibold shadow-lg shadow-indigo-500/10 transition-colors"
                >
                  {currentProduct ? 'Guardar Cambios' : 'Crear Celular'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Products;
