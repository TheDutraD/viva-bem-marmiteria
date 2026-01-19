
import React, { useState, useMemo } from 'react';
import { Client } from '../types';
import { Users, Pencil, Phone, MapPin, Save, X, UserPlus, Clock, Search, Building2, Home, Hash, Map, FileDown } from 'lucide-react';
import DeleteButton from './DeleteButton';

interface ClientManagerProps {
  clients: Client[];
  onAddClient: (client: Client) => void;
  onUpdateClient: (client: Client) => void;
  onDeleteClient: (clientId: string) => void;
}

const generateId = () => {
  try {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return crypto.randomUUID();
    }
  } catch (e) {}
  // Fallback robusto para UUID v4 (essencial para colunas tipo uuid no Postgres)
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
};

const ClientManager: React.FC<ClientManagerProps> = ({ clients, onAddClient, onUpdateClient, onDeleteClient }) => {
  // Estados do Formulário
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [street, setStreet] = useState('');
  const [number, setNumber] = useState('');
  const [neighborhood, setNeighborhood] = useState('');
  const [city, setCity] = useState('');
  const [complement, setComplement] = useState('');
  
  const [editingId, setEditingId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !city.trim() || !street.trim()) return;

    const clientData: Client = {
      id: editingId || generateId(),
      name: name.trim(),
      phone: phone.trim(),
      street: street.trim(),
      number: number.trim(),
      neighborhood: neighborhood.trim(),
      city: city.trim(),
      complement: complement.trim() || undefined,
      createdAt: editingId ? (clients.find(c => c.id === editingId)?.createdAt || new Date().toISOString()) : new Date().toISOString()
    };

    if (editingId) onUpdateClient(clientData);
    else onAddClient(clientData);
    
    resetForm();
  };

  const handleEdit = (client: Client) => {
    setName(client.name);
    setPhone(client.phone);
    setStreet(client.street || '');
    setNumber(client.number || '');
    setNeighborhood(client.neighborhood || '');
    setCity(client.city || '');
    setComplement(client.complement || '');
    setEditingId(client.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetForm = () => {
    setName('');
    setPhone('');
    setStreet('');
    setNumber('');
    setNeighborhood('');
    setCity('');
    setComplement('');
    setEditingId(null);
  };

  const filteredClients = useMemo(() => {
    return clients
      .filter(c => 
        c.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
        c.phone.includes(searchTerm) ||
        c.neighborhood.toLowerCase().includes(searchTerm.toLowerCase())
      )
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [clients, searchTerm]);

  const formatAddress = (c: Client) => {
    return `${c.street}, ${c.number}${c.complement ? ` (${c.complement})` : ''} - ${c.neighborhood}, ${c.city}`;
  };

  const exportToCSV = () => {
    const headers = ['Nome', 'Telefone', 'Rua', 'Numero', 'Bairro', 'Cidade', 'Complemento', 'Data de Cadastro'];
    const rows = filteredClients.map(c => [
      c.name,
      c.phone,
      c.street,
      c.number,
      c.neighborhood,
      c.city,
      c.complement || '',
      new Date(c.createdAt).toLocaleDateString('pt-BR')
    ]);

    const csvContent = "\uFEFF" + [headers, ...rows].map(e => e.join(";")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `clientes_viva_bem_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-serif font-bold text-viva-900 flex items-center gap-2">
            <Users className="w-8 h-8" />
            Clientes
          </h2>
          <p className="text-gray-600 mt-1">Gerencie o cadastro detalhado para entregas precisas.</p>
        </div>
        <button 
          onClick={exportToCSV}
          disabled={filteredClients.length === 0}
          className="flex items-center gap-2 bg-white border border-viva-900 text-viva-900 px-4 py-2 rounded-xl font-bold hover:bg-viva-50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <FileDown size={18} />
          Exportar Planilha
        </button>
      </header>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Formulário de Cadastro */}
        <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-stone-200 shadow-sm sticky top-8">
          <h3 className="font-bold text-lg text-viva-900 mb-6 flex items-center gap-2">
            {editingId ? <Pencil size={18} className="text-yellow-600" /> : <UserPlus size={18} className="text-viva-500" />}
            {editingId ? 'Editar Cliente' : 'Novo Cliente'}
          </h3>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Nome Completo *</label>
                <input 
                  type="text" required value={name} onChange={e => setName(e.target.value)}
                  placeholder="Ex: Maria Oliveira"
                  className="w-full px-4 py-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:border-viva-900 outline-none transition-all text-sm"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">WhatsApp / Telefone</label>
                <div className="relative">
                  <Phone className="absolute left-3.5 top-3 text-stone-300" size={16} />
                  <input 
                    type="text" value={phone} onChange={e => setPhone(e.target.value)}
                    placeholder="(00) 00000-0000"
                    className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:border-viva-900 outline-none transition-all text-sm"
                  />
                </div>
              </div>

              <div className="md:col-span-2">
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Endereço (Rua/Av) *</label>
                <div className="relative">
                  <Home className="absolute left-3.5 top-3 text-stone-300" size={16} />
                  <input 
                    type="text" required value={street} onChange={e => setStreet(e.target.value)}
                    placeholder="Nome da rua ou avenida"
                    className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:border-viva-900 outline-none transition-all text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Número</label>
                <div className="relative">
                  <Hash className="absolute left-3.5 top-3 text-stone-300" size={16} />
                  <input 
                    type="text" value={number} onChange={e => setNumber(e.target.value)}
                    placeholder="Ex: 123"
                    className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:border-viva-900 outline-none transition-all text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Complemento</label>
                <input 
                  type="text" value={complement} onChange={e => setComplement(e.target.value)}
                  placeholder="Apto, Bloco..."
                  className="w-full px-4 py-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:border-viva-900 outline-none transition-all text-sm"
                />
              </div>

              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Bairro</label>
                <div className="relative">
                  <Map className="absolute left-3.5 top-3 text-stone-300" size={16} />
                  <input 
                    type="text" value={neighborhood} onChange={e => setNeighborhood(e.target.value)}
                    placeholder="Nome do bairro"
                    className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:border-viva-900 outline-none transition-all text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Cidade *</label>
                <div className="relative">
                  <Building2 className="absolute left-3.5 top-3 text-stone-300" size={16} />
                  <input 
                    type="text" required value={city} onChange={e => setCity(e.target.value)}
                    placeholder="Cidade"
                    className="w-full pl-11 pr-4 py-2.5 rounded-xl border border-stone-200 bg-stone-50 focus:bg-white focus:border-viva-900 outline-none transition-all text-sm"
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-2 pt-4">
              <button 
                type="submit"
                className="flex-1 bg-viva-900 text-white py-3.5 rounded-xl font-bold hover:bg-viva-800 transition-all flex items-center justify-center gap-2 shadow-lg active:scale-95"
              >
                <Save size={18} />
                {editingId ? 'Salvar Alterações' : 'Cadastrar Cliente'}
              </button>
              {editingId && (
                <button 
                  type="button" onClick={resetForm}
                  className="p-3.5 bg-stone-100 text-stone-500 rounded-xl hover:bg-stone-200 transition-all"
                >
                  <X size={20} />
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Lista de Clientes */}
        <div className="lg:col-span-7 space-y-4">
          <div className="relative">
            <Search className="absolute left-4 top-3.5 text-stone-300" size={20} />
            <input 
              type="text" 
              placeholder="Buscar por nome, telefone ou bairro..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-12 pr-4 py-3.5 rounded-2xl border border-stone-200 bg-white shadow-sm focus:border-viva-900 outline-none transition-all"
            />
          </div>

          <div className="grid gap-4">
            {filteredClients.length === 0 ? (
              <div className="py-20 text-center bg-white rounded-2xl border border-dashed border-stone-200">
                <Users size={48} className="mx-auto text-stone-100 mb-4" />
                <p className="text-stone-400 italic">Nenhum cliente encontrado.</p>
              </div>
            ) : (
              filteredClients.map(client => (
                <div key={client.id} className="bg-white p-5 rounded-2xl border border-stone-100 shadow-sm hover:border-viva-500 transition-all group">
                  <div className="flex justify-between items-start">
                    <div className="flex gap-4">
                      <div className="w-12 h-12 bg-viva-100 text-viva-900 rounded-2xl flex items-center justify-center font-black text-xl shadow-inner">
                        {client.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h4 className="font-bold text-gray-900 text-lg leading-tight">{client.name}</h4>
                        <div className="flex items-center gap-3 mt-1">
                          <span className="flex items-center gap-1 text-xs text-gray-500 font-medium">
                            <Phone size={12} className="text-viva-600" />
                            {client.phone || 'Sem telefone'}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <button onClick={() => handleEdit(client)} className="p-2 text-stone-300 hover:text-viva-900 hover:bg-viva-50 rounded-lg transition-all">
                        <Pencil size={18} />
                      </button>
                      <DeleteButton onDelete={() => onDeleteClient(client.id)} />
                    </div>
                  </div>
                  
                  <div className="mt-4 pt-4 border-t border-stone-50">
                    <div className="flex items-start gap-2 text-sm text-gray-600">
                      <MapPin size={16} className="text-viva-700 mt-0.5 shrink-0" />
                      <span className="leading-relaxed">
                        {formatAddress(client)}
                      </span>
                    </div>
                  </div>
                  
                  <div className="mt-4 flex items-center justify-between">
                    <div className="flex items-center gap-1.5 text-[10px] text-stone-400 uppercase font-black tracking-widest">
                      <Clock size={10} />
                      Ativo desde {new Date(client.createdAt).toLocaleDateString('pt-BR')}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ClientManager;
