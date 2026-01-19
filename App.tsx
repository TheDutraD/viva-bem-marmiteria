
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { ViewState, Order, OrderItem, Dish, Ingredient, Client } from './types';
import { supabase, checkSupabaseConnection } from './lib/supabase';
import { INITIAL_INGREDIENTS, DISHES, INITIAL_ORDERS } from './constants';
import Sidebar from './components/Sidebar';
import OrderForm from './components/OrderForm';
import OrderHistory from './components/OrderHistory';
import ShoppingList from './components/ShoppingList';
import PrepList from './components/PrepList';
import OrderDetails from './components/OrderDetails';
import DishManager from './components/DishManager';
import IngredientManager from './components/IngredientManager';
import FinancialDashboard from './components/FinancialDashboard';
import ClientManager from './components/ClientManager';
import { Menu, TrendingUp, Utensils, ShoppingBag, Loader2, WifiOff, RefreshCw, CloudCheck, CloudOff, DollarSign, Plus } from 'lucide-react';

const generateId = () => {
  try {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return crypto.randomUUID();
    }
  } catch (e) {}
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
};

const App: React.FC = () => {
  const [currentView, setCurrentView] = useState<ViewState>('dashboard');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [isRetrying, setIsRetrying] = useState(false);
  
  const [orders, setOrders] = useState<Order[]>([]);
  const [dishes, setDishes] = useState<Dish[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasLoadedOnce, setHasLoadedOnce] = useState(false);
  
  const [prefillOrder, setPrefillOrder] = useState<{ customerName: string; items: OrderItem[]; observations?: string; clientId?: string } | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [dishToEdit, setDishToEdit] = useState<Dish | null>(null);

  const saveLocally = useCallback((key: string, data: any) => {
    try {
      localStorage.setItem(`vivaBem_${key}`, JSON.stringify(data));
    } catch (e) { console.error(`Erro ao salvar ${key} localmente:`, e); }
  }, []);

  const getLocally = useCallback((key: string, fallback: any) => {
    try {
      const stored = localStorage.getItem(`vivaBem_${key}`);
      return stored ? JSON.parse(stored) : fallback;
    } catch (e) { return fallback; }
  }, []);

  const syncLocalOrders = useCallback((dbOrders: Order[]) => {
    const localOrders = getLocally('orders_local', []);
    const mergedMap = new Map<string, Order>();
    
    // Primeiro adiciona os do banco
    dbOrders.forEach(order => mergedMap.set(order.id, order));
    // Depois os locais (que podem ser mais novos ou ainda não sincronizados)
    localOrders.forEach((order: Order) => {
      if (!mergedMap.has(order.id)) {
        mergedMap.set(order.id, order);
      }
    });

    return Array.from(mergedMap.values()).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [getLocally]);

  const fetchData = useCallback(async (isRetry = false) => {
    if (isRetry) setIsRetrying(true);
    else setLoading(true);

    try {
      const isConnected = await checkSupabaseConnection();
      
      // Sempre carrega do local primeiro para evitar tela branca ou perda de dados rápida
      const localIngs = getLocally('ingredients_data', INITIAL_INGREDIENTS);
      const localDishes = getLocally('dishes_data', DISHES);
      const localClients = getLocally('clients_data', []);
      const localOrders = getLocally('orders_local', []);

      if (!isConnected) {
        setIngredients(localIngs);
        setDishes(localDishes);
        setClients(localClients);
        setOrders(localOrders);
        setIsOffline(true);
        setHasLoadedOnce(true);
        setLoading(false);
        return;
      }

      const [ingredientsRes, dishesRes, ordersRes, clientsRes] = await Promise.all([
        supabase.from('ingredients').select('*'),
        supabase.from('dishes').select('*'),
        supabase.from('orders').select('*').order('created_at', { ascending: false }),
        supabase.from('clients').select('*')
      ]);

      if (ingredientsRes.data) {
        const fetchedIngs = ingredientsRes.data.map((i: any) => ({
          ...i,
          stock: Number(i.stock ?? 0),
          cookingYield: i.cooking_yield,
          nutrition: typeof i.nutrition === 'string' ? JSON.parse(i.nutrition) : i.nutrition
        }));
        setIngredients(fetchedIngs);
        saveLocally('ingredients_data', fetchedIngs);
      } else {
        setIngredients(localIngs);
      }
      
      if (dishesRes.data) {
        const fetchedDishes = dishesRes.data.map((d: any) => ({
          ...d,
          cost: Number(d.cost || 0),
          price: Number(d.price || 0),
          ingredients: typeof d.ingredients === 'string' ? JSON.parse(d.ingredients) : (d.ingredients || [])
        }));
        setDishes(fetchedDishes);
        saveLocally('dishes_data', fetchedDishes);
      } else {
        setDishes(localDishes);
      }

      if (clientsRes.data) {
        const fetchedClients = clientsRes.data.map((c: any) => ({
          id: c.id,
          name: c.name,
          phone: c.phone || '',
          street: c.street || '',
          number: c.number || '',
          neighborhood: c.neighborhood || '',
          city: c.city || '',
          complement: c.complement || '',
          createdAt: c.created_at
        }));
        setClients(fetchedClients);
        saveLocally('clients_data', fetchedClients);
      } else {
        setClients(localClients);
      }

      const mappedDbOrders = (ordersRes.data || []).map((o: any) => ({
        id: o.id,
        clientId: o.client_id,
        customerName: o.customer_name,
        createdAt: o.created_at,
        status: o.status,
        items: o.items,
        totalPrice: Number(o.total_price || 0),
        observations: o.observations
      }));
      
      const syncedOrders = syncLocalOrders(mappedDbOrders);
      setOrders(syncedOrders);
      saveLocally('orders_local', syncedOrders);
      
      setIsOffline(false);
      setHasLoadedOnce(true);

    } catch (error: any) {
      console.error("Erro no fetchData, usando dados locais:", error);
      setIsOffline(true);
      if (!hasLoadedOnce) {
        setIngredients(getLocally('ingredients_data', INITIAL_INGREDIENTS));
        setDishes(getLocally('dishes_data', DISHES));
        setClients(getLocally('clients_data', []));
        setOrders(getLocally('orders_local', []));
        setHasLoadedOnce(true);
      }
    } finally {
      setLoading(false);
      setIsRetrying(false);
    }
  }, [hasLoadedOnce, syncLocalOrders, getLocally, saveLocally]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleAddClient = async (newClient: Client) => {
    const updated = [newClient, ...clients];
    setClients(updated);
    saveLocally('clients_data', updated);
    
    try {
      const { error } = await supabase.from('clients').insert({
        id: newClient.id,
        name: newClient.name,
        phone: newClient.phone || null,
        street: newClient.street || null,
        number: newClient.number || null,
        neighborhood: newClient.neighborhood || null,
        city: newClient.city || null,
        complement: newClient.complement || null,
        created_at: newClient.createdAt
      });
      if (error) throw error;
    } catch (e: any) { 
      console.error("Erro handleAddClient (Sincronização pendente):", e?.message);
      setIsOffline(true); 
    }
  };

  const handleUpdateClient = async (updatedClient: Client) => {
    const updated = clients.map(c => c.id === updatedClient.id ? updatedClient : c);
    setClients(updated);
    saveLocally('clients_data', updated);
    try {
      const { error } = await supabase.from('clients').upsert({
        id: updatedClient.id,
        name: updatedClient.name,
        phone: updatedClient.phone || null,
        street: updatedClient.street || null,
        number: updatedClient.number || null,
        neighborhood: updatedClient.neighborhood || null,
        city: updatedClient.city || null,
        complement: updatedClient.complement || null,
        created_at: updatedClient.createdAt
      });
      if (error) throw error;
    } catch (e: any) { 
      setIsOffline(true); 
    }
  };

  const handleAddIngredient = async (newIng: Ingredient) => {
    const updated = [...ingredients, newIng];
    setIngredients(updated);
    saveLocally('ingredients_data', updated);
    try {
      const payload = {
        id: newIng.id,
        name: newIng.name,
        unit: newIng.unit,
        stock: Number(newIng.stock),
        cooking_yield: newIng.cookingYield || null,
        nutrition: newIng.nutrition ? JSON.parse(JSON.stringify(newIng.nutrition)) : null
      };
      const { error } = await supabase.from('ingredients').insert(payload);
      if (error) throw error;
    } catch (e: any) { 
      setIsOffline(true); 
    }
  };

  const handleUpdateIngredient = async (updated: Ingredient) => {
    const updatedList = ingredients.map(i => i.id === updated.id ? updated : i);
    setIngredients(updatedList);
    saveLocally('ingredients_data', updatedList);
    try {
      const payload = {
        id: updated.id,
        name: updated.name,
        unit: updated.unit,
        stock: Number(updated.stock),
        cooking_yield: updated.cookingYield || null,
        nutrition: updated.nutrition ? JSON.parse(JSON.stringify(updated.nutrition)) : null
      };
      const { error } = await supabase.from('ingredients').upsert(payload);
      if (error) throw error;
    } catch (e: any) { 
      setIsOffline(true); 
    }
  };

  const handleDeleteClient = async (clientId: string) => {
    const updated = clients.filter(c => c.id !== clientId);
    setClients(updated);
    saveLocally('clients_data', updated);
    try { await supabase.from('clients').delete().eq('id', clientId); } catch (e) {}
  };

  const handleDeleteIngredient = async (id: string) => {
    const updated = ingredients.filter(x => x.id !== id);
    setIngredients(updated);
    saveLocally('ingredients_data', updated);
    try { await supabase.from('ingredients').delete().eq('id', id); } catch (e) {}
  };

  const handleAddDish = async (d: Dish) => {
    const id = d.id && d.id.length > 10 ? d.id : generateId();
    const dishWithId = { ...d, id };
    const updated = [...dishes, dishWithId];
    setDishes(updated);
    saveLocally('dishes_data', updated);
    try {
      await supabase.from('dishes').insert({
        id: id,
        name: d.name,
        description: d.description,
        price: Number(d.price),
        cost: Number(d.cost),
        ingredients: d.ingredients
      });
    } catch (e) {}
  };

  const handleUpdateDish = async (d: Dish) => {
    const updated = dishes.map(x => x.id === d.id ? d : x);
    setDishes(updated);
    saveLocally('dishes_data', updated);
    try {
      await supabase.from('dishes').upsert({
        id: d.id,
        name: d.name,
        description: d.description,
        price: Number(d.price),
        cost: Number(d.cost),
        ingredients: d.ingredients
      });
    } catch (e) {}
  };

  const handleDeleteDish = async (id: string) => {
    const updated = dishes.filter(x => x.id !== id);
    setDishes(updated);
    saveLocally('dishes_data', updated);
    try { await supabase.from('dishes').delete().eq('id', id); } catch (e) {}
  };

  const handleCreateOrder = async (customerName: string, items: OrderItem[], date: string, observations: string, clientId?: string) => {
    const totalPrice = items.reduce((acc, item) => {
      const dish = dishes.find(d => d.id === item.dishId);
      return acc + (dish ? dish.price * item.quantity : 0);
    }, 0);
    const now = new Date();
    const [year, month, day] = date.split('-').map(Number);
    const orderDate = new Date(year, month - 1, day, now.getHours(), now.getMinutes(), now.getSeconds());

    const createdOrder: Order = {
      id: generateId(),
      clientId,
      customerName,
      items: [...items],
      totalPrice,
      status: 'pending',
      createdAt: orderDate.toISOString(),
      observations
    };

    const updatedOrders = [createdOrder, ...orders];
    setOrders(updatedOrders);
    saveLocally('orders_local', updatedOrders); // CRUCIAL: Salva localmente imediatamente
    
    setCurrentView('history');

    try {
      const { error } = await supabase.from('orders').insert({
        id: createdOrder.id,
        client_id: (createdOrder.clientId && createdOrder.clientId.length > 10) ? createdOrder.clientId : null,
        customer_name: createdOrder.customerName,
        items: createdOrder.items,
        total_price: createdOrder.totalPrice,
        status: createdOrder.status,
        created_at: createdOrder.createdAt,
        observations: createdOrder.observations || null
      });
      if (error) throw error;
    } catch (e: any) { 
      console.error("Erro handleCreateOrder (Sincronização pendente):", e?.message);
      setIsOffline(true); 
    }
  };

  const handleUpdateStatus = async (orderId: string, status: Order['status']) => {
    const updated = orders.map(o => o.id === orderId ? { ...o, status } : o);
    setOrders(updated);
    saveLocally('orders_local', updated);
    try {
      const { error } = await supabase.from('orders').update({ status }).eq('id', orderId);
      if (error) throw error;
    } catch (e: any) { 
      setIsOffline(true); 
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    const updated = orders.filter(o => o.id !== orderId);
    setOrders(updated);
    saveLocally('orders_local', updated);

    try {
      const { error } = await supabase.from('orders').delete().eq('id', orderId);
      if (error) throw error;
    } catch (e: any) {
      console.error("Erro ao deletar pedido:", e?.message);
    }
  };

  const renderContent = () => {
    if (loading && !hasLoadedOnce) {
      return (
        <div className="flex flex-col items-center justify-center h-96">
          <Loader2 className="w-12 h-12 text-viva-900 animate-spin mb-4" />
          <p className="text-gray-500">Recuperando dados...</p>
        </div>
      );
    }

    switch (currentView) {
      case 'new-order': return <OrderForm dishes={dishes} ingredients={ingredients} clients={clients} onSubmit={handleCreateOrder} prefillData={prefillOrder} onCancelPrefill={() => setPrefillOrder(null)} />;
      case 'clients': return <ClientManager clients={clients} onAddClient={handleAddClient} onUpdateClient={handleUpdateClient} onDeleteClient={handleDeleteClient} />;
      case 'dishes': return <DishManager dishes={dishes} ingredients={ingredients} onAddDish={handleAddDish} onUpdateDish={handleUpdateDish} onDeleteDish={handleDeleteDish} dishToEdit={dishToEdit} onCancelEdit={() => setDishToEdit(null)} />;
      case 'ingredients': return <IngredientManager ingredients={ingredients} onAddIngredient={handleAddIngredient} onUpdateIngredient={handleUpdateIngredient} onDeleteIngredient={handleDeleteIngredient} />;
      case 'history': return <OrderHistory orders={orders} dishes={dishes} ingredients={ingredients} onRepeatOrder={(o) => { setPrefillOrder({customerName: o.customerName, items: o.items, observations: o.observations, clientId: o.clientId}); setCurrentView('new-order'); }} onUpdateStatus={handleUpdateStatus} onViewDetails={(o) => { setSelectedOrder(o); setCurrentView('order-details'); }} onDeleteOrder={handleDeleteOrder} />;
      case 'financial': return <FinancialDashboard orders={orders} dishes={dishes} />;
      case 'shopping-list': return <ShoppingList orders={orders} dishes={dishes} ingredients={ingredients} />;
      case 'prep-list': return <PrepList orders={orders} dishes={dishes} ingredients={ingredients} onEditDish={(d) => { setDishToEdit(d); setCurrentView('dishes'); }} />;
      case 'order-details': return selectedOrder ? <OrderDetails order={selectedOrder} dishes={dishes} ingredients={ingredients} onBack={() => setCurrentView('history')} /> : null;
      case 'dashboard':
      default:
        return (
          <div className="space-y-8 animate-in fade-in">
            <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div>
                <h2 className="text-4xl font-serif font-bold text-viva-900">Viva Bem</h2>
                <p className="text-gray-500 text-lg">Seu assistente de marmiteria inteligente.</p>
              </div>
              {isOffline ? <div className="bg-amber-50 border border-amber-200 p-3 rounded-xl flex items-center gap-2 text-amber-800 text-xs font-bold"><CloudOff size={16}/> MODO OFFLINE</div> : <div className="bg-viva-50 border border-viva-100 p-3 rounded-xl flex items-center gap-2 text-viva-900 text-xs font-bold uppercase tracking-widest"><CloudCheck size={16}/> Sincronizado</div>}
            </header>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
               <div onClick={() => setCurrentView('history')} className="bg-white p-6 rounded-2xl border border-stone-200 cursor-pointer hover:border-viva-500 transition-all shadow-sm">
                  <DollarSign className="w-6 h-6 text-viva-900 mb-4" />
                  <p className="text-stone-500 text-xs font-bold uppercase tracking-widest">Pendentes</p>
                  <h3 className="text-3xl font-bold text-viva-900">{orders.filter(o => o.status === 'pending').length}</h3>
               </div>
               <div onClick={() => setCurrentView('clients')} className="bg-white p-6 rounded-2xl border border-stone-200 cursor-pointer hover:border-viva-500 transition-all shadow-sm">
                  <TrendingUp className="w-6 h-6 text-viva-900 mb-4" />
                  <p className="text-stone-500 text-xs font-bold uppercase tracking-widest">Clientes</p>
                  <h3 className="text-3xl font-bold text-viva-900">{clients.length}</h3>
               </div>
               <div onClick={() => setCurrentView('financial')} className="bg-white p-6 rounded-2xl border border-stone-200 cursor-pointer hover:border-viva-500 transition-all shadow-sm">
                  <DollarSign className="w-6 h-6 text-viva-900 mb-4" />
                  <p className="text-stone-500 text-xs font-bold uppercase tracking-widest">Vendas</p>
                  <h3 className="text-2xl font-bold text-viva-900">R$ {orders.reduce((acc, o) => o.status !== 'canceled' ? acc + o.totalPrice : acc, 0).toFixed(2)}</h3>
               </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6">
               <div onClick={() => setCurrentView('new-order')} className="bg-viva-900 p-8 rounded-2xl text-white cursor-pointer hover:bg-viva-800 transition-all group overflow-hidden relative shadow-xl">
                  <div className="relative z-10">
                    <h3 className="text-2xl font-serif font-bold mb-2">Novo Pedido</h3>
                    <p className="text-viva-100 opacity-80 max-w-xs mb-6">Comece uma nova venda selecionando um cliente cadastrado.</p>
                    <button className="bg-white text-viva-900 px-6 py-2.5 rounded-xl font-bold group-hover:scale-105 transition-transform">Iniciar</button>
                  </div>
                  <Plus className="absolute -bottom-4 -right-4 w-32 h-32 opacity-10 group-hover:scale-110 transition-transform" />
               </div>
               <div className="bg-viva-50 p-8 rounded-2xl border border-viva-100">
                  <h3 className="text-xl font-serif font-bold text-viva-900 mb-4">Acesso Rápido</h3>
                  <div className="grid grid-cols-2 gap-3">
                     {['shopping-list', 'prep-list', 'dishes', 'ingredients'].map(v => (
                       <button 
                        key={v} onClick={() => setCurrentView(v as ViewState)}
                        className="bg-white p-3 rounded-xl border border-stone-200 text-xs font-bold text-stone-600 hover:text-viva-900 hover:border-viva-900 transition-all uppercase tracking-tight"
                       >
                         {v.replace('-', ' ')}
                       </button>
                     ))}
                  </div>
               </div>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="flex h-screen bg-stone-50 overflow-hidden">
      <Sidebar currentView={currentView} onNavigate={setCurrentView} isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} />
      <div className="flex-1 flex flex-col h-full overflow-hidden relative">
        <header className="md:hidden bg-viva-900 text-viva-100 p-4 flex items-center justify-between shadow-md z-10">
          <span className="font-serif font-bold text-xl">viva bem</span>
          <button onClick={() => setIsSidebarOpen(true)}><Menu className="w-6 h-6" /></button>
        </header>
        <main className="flex-1 overflow-y-auto p-4 md:p-8 lg:p-12 scroll-smooth">
          <div className="max-w-6xl mx-auto pb-20">{renderContent()}</div>
        </main>
      </div>
    </div>
  );
};

export default App;
