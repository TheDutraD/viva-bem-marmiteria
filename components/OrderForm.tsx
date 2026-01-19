
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Dish, OrderItem, Ingredient, Client } from '../types';
import { Plus, Minus, Search, CheckCircle, ArrowRight, X, Utensils, MessageSquare, ShoppingCart, User, ClipboardList, Phone, MapPin } from 'lucide-react';

interface OrderFormProps {
  dishes: Dish[];
  ingredients: Ingredient[];
  clients?: Client[];
  onSubmit: (customerName: string, items: OrderItem[], date: string, observations: string, clientId?: string) => void;
  prefillData?: { customerName: string; items: OrderItem[]; observations?: string; clientId?: string } | null;
  onCancelPrefill: () => void;
}

const OrderForm: React.FC<OrderFormProps> = ({ dishes, ingredients, clients = [], onSubmit, prefillData, onCancelPrefill }) => {
  const [customerName, setCustomerName] = useState('');
  const [selectedClientId, setSelectedClientId] = useState<string | undefined>(undefined);
  const [orderDate, setOrderDate] = useState(new Date().toISOString().split('T')[0]);
  const [observations, setObservations] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [items, setItems] = useState<OrderItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isSuccess, setIsSuccess] = useState(false);
  
  const [isClientDropdownOpen, setIsClientDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (prefillData) {
      setCustomerName(prefillData.customerName);
      setSelectedClientId(prefillData.clientId);
      setItems(prefillData.items);
      setObservations(prefillData.observations || '');
    }
  }, [prefillData]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsClientDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredDishes = useMemo(() => {
    const lowerTerm = searchTerm.toLowerCase();
    return dishes.filter(dish => 
      dish.name.toLowerCase().includes(lowerTerm) || 
      dish.description.toLowerCase().includes(lowerTerm)
    );
  }, [dishes, searchTerm]);

  const filteredClients = useMemo(() => {
    if (!customerName || selectedClientId) return [];
    return clients.filter(c => 
      c.name.toLowerCase().includes(customerName.toLowerCase())
    ).slice(0, 5);
  }, [clients, customerName, selectedClientId]);

  const toggleItem = (dishId: string) => {
    const existingItem = items.find(i => i.dishId === dishId);
    if (existingItem) {
      setItems(items.filter(i => i.dishId !== dishId));
    } else {
      setItems([...items, { dishId, quantity: 1 }]);
    }
  };

  const updateQuantity = (dishId: string, delta: number) => {
    setItems(items.map(item => {
      if (item.dishId === dishId) {
        return { ...item, quantity: Math.max(1, item.quantity + delta) };
      }
      return item;
    }));
  };

  const calculateTotal = () => items.reduce((acc, item) => {
    const dish = dishes.find(d => d.id === item.dishId);
    return acc + (dish ? dish.price * item.quantity : 0);
  }, 0);

  const handleSelectClient = (client: Client) => {
    setCustomerName(client.name);
    setSelectedClientId(client.id);
    setIsClientDropdownOpen(false);
  };

  const handleNameChange = (val: string) => {
    setCustomerName(val);
    if (selectedClientId) setSelectedClientId(undefined);
    setIsClientDropdownOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName.trim()) { setError('Informe o nome do cliente.'); return; }
    if (items.length === 0) { setError('Selecione pelo menos um prato.'); return; }
    
    setIsSuccess(true);
    setTimeout(() => {
      onSubmit(customerName, items, orderDate, observations, selectedClientId);
      setIsSuccess(false);
      if (prefillData) onCancelPrefill();
    }, 1200);
  };

  const formatClientAddress = (c: Client) => {
    return `${c.street}, ${c.number}${c.complement ? ` (${c.complement})` : ''} - ${c.neighborhood}, ${c.city}`;
  };

  if (isSuccess) {
    return (
      <div className="flex flex-col items-center justify-center py-20 animate-in fade-in zoom-in duration-300">
        <div className="w-16 h-16 bg-viva-100 text-viva-900 rounded-full flex items-center justify-center mb-4">
          <CheckCircle size={32} />
        </div>
        <h2 className="text-2xl font-serif font-bold text-viva-900">Pedido Enviado!</h2>
        <p className="text-gray-500 text-sm">Atualizando histórico...</p>
      </div>
    );
  }

  const activeClient = selectedClientId ? clients.find(c => c.id === selectedClientId) : null;

  return (
    <div className="max-w-6xl mx-auto space-y-8 animate-in fade-in duration-500">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-3xl font-serif font-bold text-viva-900">Novo Pedido</h2>
          <p className="text-gray-500 mt-1">Selecione as opções do cardápio abaixo.</p>
        </div>
        
        <div className="relative w-full md:w-80">
          <label className="block text-[10px] font-bold text-stone-500 uppercase tracking-widest mb-1 ml-1">Pesquisar no Cardápio</label>
          <div className="relative group">
            <Search className="absolute left-3.5 top-3 text-stone-400 group-focus-within:text-viva-900 transition-colors" size={18} />
            <input 
              type="text" 
              placeholder="Nome ou ingrediente do prato..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-11 pr-10 py-2.5 rounded-xl border border-stone-200 bg-white shadow-sm focus:ring-4 focus:ring-viva-900/5 focus:border-viva-900 outline-none transition-all text-sm"
            />
            {searchTerm && (
              <button onClick={() => setSearchTerm('')} className="absolute right-3 top-2.5 p-1 text-stone-400 hover:text-red-500 transition-colors">
                <X size={16} />
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden flex flex-col">
          <div className="px-5 py-3 bg-stone-50 border-b border-stone-100 flex justify-between items-center">
            <h3 className="text-xs font-bold text-stone-500 uppercase tracking-widest">Cardápio</h3>
            <span className="text-[10px] font-bold bg-white px-2 py-0.5 rounded border border-stone-200 text-stone-400">
              {filteredDishes.length} itens
            </span>
          </div>

          <div className="divide-y divide-stone-100 max-h-[600px] overflow-y-auto custom-scrollbar">
            {filteredDishes.length === 0 ? (
              <div className="p-16 text-center text-gray-400">
                <Search size={32} className="mx-auto mb-2 opacity-20" />
                <p>Nenhum prato encontrado.</p>
              </div>
            ) : (
              filteredDishes.map(dish => {
                const isInCart = items.find(i => i.dishId === dish.id);
                return (
                  <div 
                    key={dish.id}
                    onClick={() => toggleItem(dish.id)}
                    className={`p-4 flex items-center gap-4 transition-all cursor-pointer hover:bg-stone-50 group ${
                      isInCart ? 'bg-viva-50/30 border-l-4 border-l-viva-900' : 'border-l-4 border-l-transparent'
                    }`}
                  >
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-colors ${
                      isInCart ? 'bg-viva-900 text-viva-100' : 'bg-stone-100 text-stone-400 group-hover:bg-viva-100 group-hover:text-viva-900'
                    }`}>
                      <Utensils size={20} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start">
                        <h4 className="font-bold text-gray-900 truncate">{dish.name}</h4>
                        <span className="font-bold text-viva-900 whitespace-nowrap ml-2">R$ {dish.price.toFixed(2)}</span>
                      </div>
                      <p className="text-xs text-gray-500 line-clamp-1 mt-0.5">{dish.description}</p>
                    </div>
                    <div className="ml-2">
                      {isInCart ? (
                        <div className="bg-viva-900 text-white rounded-full p-1 shadow-sm">
                          <CheckCircle size={18} />
                        </div>
                      ) : (
                        <div className="text-stone-300 group-hover:text-viva-900 transition-colors">
                          <Plus size={22} />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="lg:col-span-5 space-y-6 lg:sticky lg:top-8">
          <div className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
            <div className="p-5 border-b border-stone-100 bg-stone-50/50 flex items-center justify-between">
              <h3 className="font-bold text-viva-900 flex items-center gap-2">
                <ShoppingCart size={18} />
                Checkout
              </h3>
            </div>

            <div className="p-5 space-y-6">
              <div className="space-y-4">
                <div className="relative" ref={dropdownRef}>
                  <label className="block text-[10px] font-bold text-stone-500 uppercase tracking-widest mb-1">Cliente *</label>
                  <div className="relative">
                    <User className={`absolute left-3 top-2.5 transition-colors ${selectedClientId ? 'text-viva-900' : 'text-stone-300'}`} size={16} />
                    <input 
                      type="text" 
                      placeholder="Nome do cliente..."
                      value={customerName}
                      onChange={e => handleNameChange(e.target.value)}
                      onFocus={() => setIsClientDropdownOpen(true)}
                      className="w-full pl-10 pr-4 py-2 rounded-xl border border-stone-200 bg-white text-gray-900 focus:border-viva-900 outline-none transition-all text-sm"
                    />
                    {selectedClientId && (
                      <button 
                        onClick={() => {setSelectedClientId(undefined); setCustomerName('');}}
                        className="absolute right-3 top-2.5 text-stone-300 hover:text-red-500"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>

                  {isClientDropdownOpen && filteredClients.length > 0 && (
                    <div className="absolute z-50 w-full mt-1 bg-white border border-stone-200 rounded-xl shadow-xl overflow-hidden">
                      {filteredClients.map(client => (
                        <button 
                          key={client.id}
                          onClick={() => handleSelectClient(client)}
                          className="w-full text-left p-3 hover:bg-stone-50 flex items-center gap-3 transition-colors border-b last:border-0"
                        >
                          <div className="w-8 h-8 bg-viva-100 text-viva-900 rounded-full flex items-center justify-center text-xs font-bold">
                            {client.name.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="text-sm font-bold text-gray-800">{client.name}</p>
                            {client.neighborhood && <p className="text-[10px] text-gray-500">{client.neighborhood}</p>}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                  
                  {activeClient && (
                    <div className="mt-2 p-3 bg-viva-50 rounded-xl border border-viva-100 space-y-1 animate-in slide-in-from-top-1 shadow-sm">
                      {activeClient.phone && (
                        <div className="flex items-center gap-2 text-xs text-viva-800 font-bold">
                          <Phone size={12} /> {activeClient.phone}
                        </div>
                      )}
                      <div className="flex items-start gap-2 text-[11px] text-gray-600 leading-snug">
                        <MapPin size={12} className="mt-0.5 shrink-0 text-viva-700" /> 
                        {formatClientAddress(activeClient)}
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-stone-500 uppercase tracking-widest mb-1">Notas</label>
                  <div className="relative">
                    <MessageSquare className="absolute left-3 top-2.5 text-stone-300" size={16} />
                    <textarea 
                      placeholder="Observações do pedido..."
                      value={observations}
                      onChange={e => setObservations(e.target.value)}
                      className="w-full pl-10 pr-4 py-2 rounded-xl border border-stone-200 bg-white text-gray-900 focus:border-viva-900 outline-none transition-all text-sm h-16 resize-none"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                {items.length === 0 ? (
                  <div className="py-10 text-center border-2 border-dashed border-stone-100 rounded-2xl">
                    <ClipboardList className="mx-auto text-stone-200 mb-2" size={32} />
                    <p className="text-stone-400 text-xs italic">Nenhum prato selecionado</p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-52 overflow-y-auto pr-1 custom-scrollbar">
                    {items.map(item => {
                      const dish = dishes.find(d => d.id === item.dishId);
                      return (
                        <div key={item.dishId} className="flex items-center justify-between p-2 rounded-lg bg-stone-50 border border-stone-100">
                          <div className="flex-1 min-w-0 mr-4">
                            <h5 className="text-xs font-bold text-gray-800 truncate">{dish?.name}</h5>
                            <p className="text-[10px] text-stone-500">R$ {((dish?.price || 0) * item.quantity).toFixed(2)}</p>
                          </div>
                          <div className="flex items-center gap-2 bg-white rounded-lg border border-stone-200 px-1.5 py-1">
                            <button type="button" onClick={() => updateQuantity(item.dishId, -1)} className="text-stone-400 hover:text-red-500"><Minus size={14} /></button>
                            <span className="text-xs font-black min-w-[18px] text-center">{item.quantity}</span>
                            <button type="button" onClick={() => updateQuantity(item.dishId, 1)} className="text-stone-400 hover:text-viva-900"><Plus size={14} /></button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="pt-6 border-t border-stone-100">
                <div className="flex justify-between items-baseline mb-6">
                  <span className="text-stone-500 text-sm font-medium">Total</span>
                  <span className="text-3xl font-serif font-black text-viva-900">R$ {calculateTotal().toFixed(2)}</span>
                </div>

                {error && <div className="mb-4 text-center bg-red-50 text-red-600 text-[11px] font-bold py-2 rounded-lg">{error}</div>}

                <button 
                  onClick={handleSubmit}
                  disabled={items.length === 0}
                  className="w-full py-4 rounded-xl bg-viva-900 text-white font-bold hover:bg-viva-800 disabled:bg-stone-200 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2 shadow-lg"
                >
                  Confirmar Pedido
                  <ArrowRight size={18} />
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderForm;
