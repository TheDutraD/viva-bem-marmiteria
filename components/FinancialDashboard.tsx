import React, { useState, useMemo } from 'react';
import { Order, Dish } from '../types';
import { TrendingUp, TrendingDown, DollarSign, PieChart, BarChart3, Filter, Users, Utensils, X, Calendar, ShoppingBag } from 'lucide-react';

interface FinancialDashboardProps {
  orders: Order[];
  dishes: Dish[];
}

type Period = 'week' | 'month' | 'year' | 'custom';

const FinancialDashboard: React.FC<FinancialDashboardProps> = ({ orders, dishes }) => {
  const [period, setPeriod] = useState<Period>('month');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  
  // New Filter States
  const [selectedCustomer, setSelectedCustomer] = useState('');
  const [selectedDishId, setSelectedDishId] = useState('');

  // Extract unique customers for the dropdown
  const uniqueCustomersList = useMemo(() => {
    const names = new Set(orders.map(o => o.customerName));
    return Array.from(names).sort();
  }, [orders]);

  // Filter orders based on selected period AND Customer AND Dish existence
  const filteredOrders = useMemo(() => {
    const now = new Date();
    // Removed the pre-filter for 'canceled' status to allow counting total volume
    
    return orders.filter(order => {
      const orderDate = new Date(order.createdAt);
      
      // 1. Date Filter
      let matchesDate = true;
      if (period === 'week') {
        const oneWeekAgo = new Date();
        oneWeekAgo.setDate(now.getDate() - 7);
        matchesDate = orderDate >= oneWeekAgo;
      } else if (period === 'month') {
        const oneMonthAgo = new Date();
        oneMonthAgo.setDate(now.getDate() - 30);
        matchesDate = orderDate >= oneMonthAgo;
      } else if (period === 'year') {
        const oneYearAgo = new Date();
        oneYearAgo.setDate(now.getDate() - 365);
        matchesDate = orderDate >= oneYearAgo;
      } else if (period === 'custom') {
         if (customStartDate) {
           const start = new Date(customStartDate);
           start.setHours(0,0,0,0);
           if (orderDate < start) matchesDate = false;
         }
         if (customEndDate) {
           const end = new Date(customEndDate);
           end.setHours(23,59,59,999);
           if (orderDate > end) matchesDate = false;
         }
      }

      // 2. Customer Filter
      const matchesCustomer = selectedCustomer ? order.customerName === selectedCustomer : true;

      // 3. Dish Filter (Check if order contains the dish)
      const matchesDish = selectedDishId ? order.items.some(item => item.dishId === selectedDishId) : true;

      return matchesDate && matchesCustomer && matchesDish;
    });
  }, [orders, period, customStartDate, customEndDate, selectedCustomer, selectedDishId]);

  // Calculate Aggregated Metrics
  const metrics = useMemo(() => {
    let revenue = 0;
    let cost = 0;
    let totalDishesSold = 0;
    
    // Volume Counters
    let totalAllOrders = 0;
    let validOrdersCount = 0;
    let canceledOrdersCount = 0;

    const dishSalesCount: Record<string, number> = {};
    const uniqueCustomers = new Set<string>();

    filteredOrders.forEach(order => {
      totalAllOrders++;
      
      if (order.status === 'canceled') {
        canceledOrdersCount++;
        return; // Skip financial calculations for canceled orders
      }

      validOrdersCount++;
      let orderContributed = false;

      order.items.forEach(item => {
        // Strict Dish Filter Logic
        if (selectedDishId && item.dishId !== selectedDishId) {
          return; 
        }

        orderContributed = true;
        totalDishesSold += item.quantity;
        
        // Count for top selling dish stats
        dishSalesCount[item.dishId] = (dishSalesCount[item.dishId] || 0) + item.quantity;

        const dish = dishes.find(d => d.id === item.dishId);
        if (dish) {
           revenue += dish.price * item.quantity;
           if (dish.cost) {
             cost += dish.cost * item.quantity;
           } else {
             cost += (dish.price * 0.5) * item.quantity;
           }
        }
      });

      if (orderContributed) {
        uniqueCustomers.add(order.customerName);
      }
    });

    const profit = revenue - cost;
    const margin = revenue > 0 ? (profit / revenue) * 100 : 0;
    const averageTicket = validOrdersCount > 0 ? revenue / validOrdersCount : 0;

    let topDishName = '-';
    let maxSold = 0;
    Object.entries(dishSalesCount).forEach(([id, count]) => {
      if (count > maxSold) {
        maxSold = count;
        const d = dishes.find(dish => dish.id === id);
        if (d) topDishName = d.name;
      }
    });

    if (selectedDishId) {
       const d = dishes.find(dish => dish.id === selectedDishId);
       if (d) topDishName = d.name;
    }

    return { 
      revenue, 
      cost, 
      profit, 
      margin, 
      averageTicket, 
      totalAllOrders,
      validOrdersCount,
      canceledOrdersCount,
      uniqueCustomers: uniqueCustomers.size,
      totalDishesSold,
      topDishName
    };
  }, [filteredOrders, dishes, selectedDishId]);

  // Calculate Chart Data (Daily Breakdown)
  const chartData = useMemo(() => {
    const dailyData: Record<string, { dateLabel: string, revenue: number, cost: number, originalDate: Date }> = {};

    filteredOrders.forEach(order => {
      if (order.status === 'canceled') return; // Exclude canceled from charts

      // Create a key YYYY-MM-DD for grouping
      const d = new Date(order.createdAt);
      const key = d.toISOString().split('T')[0];
      const dateLabel = d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });

      if (!dailyData[key]) {
        dailyData[key] = { dateLabel, revenue: 0, cost: 0, originalDate: d };
      }

      order.items.forEach(item => {
        if (selectedDishId && item.dishId !== selectedDishId) return;

        const dish = dishes.find(d => d.id === item.dishId);
        if (dish) {
          dailyData[key].revenue += dish.price * item.quantity;
          dailyData[key].cost += (dish.cost || dish.price * 0.5) * item.quantity;
        }
      });
    });

    // Convert to array and sort by date ascending (Oldest -> Newest)
    const sortedData = Object.values(dailyData).sort((a, b) => a.originalDate.getTime() - b.originalDate.getTime());
    
    // Calculate max value for scaling graph
    const maxVal = Math.max(...sortedData.map(d => Math.max(d.revenue, d.cost)), 100);

    return { data: sortedData, maxVal };
  }, [filteredOrders, dishes, selectedDishId]);

  const clearExtraFilters = () => {
    setSelectedCustomer('');
    setSelectedDishId('');
  };

  return (
    <div className="space-y-8">
      {/* Header & Controls */}
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-end gap-6">
        <div>
           <h2 className="text-3xl font-serif font-bold text-viva-900 flex items-center gap-2">
             <TrendingUp className="w-8 h-8" />
             Painel Financeiro
           </h2>
           <p className="text-gray-600 mt-1">Acompanhe a saúde financeira da sua marmiteria.</p>
        </div>
        
        <div className="flex flex-col md:flex-row gap-4 items-end w-full xl:w-auto">
          {/* Custom Date Inputs */}
          {period === 'custom' && (
            <div className="flex gap-2 items-center bg-white p-1.5 rounded-lg border border-stone-200 shadow-sm animate-in fade-in slide-in-from-right-4">
              <div className="flex flex-col">
                <span className="text-[10px] font-bold text-gray-500 uppercase px-1">De</span>
                <input 
                  type="date" 
                  value={customStartDate} 
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className="text-sm bg-transparent border-none outline-none text-gray-800"
                />
              </div>
              <div className="w-px h-8 bg-stone-200 mx-1"></div>
              <div className="flex flex-col">
                <span className="text-[10px] font-bold text-gray-500 uppercase px-1">Até</span>
                <input 
                  type="date" 
                  value={customEndDate} 
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="text-sm bg-transparent border-none outline-none text-gray-800"
                />
              </div>
            </div>
          )}

          {/* Period Selector */}
          <div className="bg-white p-1 rounded-lg border border-stone-200 shadow-sm flex flex-wrap gap-1">
             {['week', 'month', 'year'].map((p) => (
               <button 
                key={p}
                onClick={() => setPeriod(p as Period)}
                className={`px-4 py-2 rounded-md text-sm font-bold transition-all capitalize ${period === p ? 'bg-viva-100 text-viva-900 shadow-sm' : 'text-gray-500 hover:bg-stone-50'}`}
               >
                 {p === 'week' ? 'Semana' : p === 'month' ? 'Mês' : 'Ano'}
               </button>
             ))}
             <button 
               onClick={() => setPeriod('custom')}
               className={`px-4 py-2 rounded-md text-sm font-bold transition-all flex items-center gap-2 ${period === 'custom' ? 'bg-viva-100 text-viva-900 shadow-sm' : 'text-gray-500 hover:bg-stone-50'}`}
             >
               <Filter size={14} />
               Personalizado
             </button>
          </div>
        </div>
      </div>

      {/* Advanced Filters Row */}
      <div className="bg-white p-4 rounded-xl shadow-sm border border-stone-200 flex flex-col md:flex-row gap-4 items-end">
         <div className="flex-1 w-full">
            <label className="block text-xs font-bold text-gray-500 mb-1 flex items-center gap-1">
              <Users size={12} /> Filtrar por Cliente
            </label>
            <select 
               value={selectedCustomer}
               onChange={(e) => setSelectedCustomer(e.target.value)}
               className="w-full px-3 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-viva-900 outline-none text-sm bg-white text-gray-900"
            >
               <option value="">Todos os Clientes</option>
               {uniqueCustomersList.map((name, idx) => (
                 <option key={idx} value={name}>{name}</option>
               ))}
            </select>
         </div>

         <div className="flex-1 w-full">
            <label className="block text-xs font-bold text-gray-500 mb-1 flex items-center gap-1">
              <Utensils size={12} /> Filtrar por Prato
            </label>
            <select 
               value={selectedDishId}
               onChange={(e) => setSelectedDishId(e.target.value)}
               className="w-full px-3 py-2 rounded-lg border border-gray-300 focus:ring-2 focus:ring-viva-900 outline-none text-sm bg-white text-gray-900"
            >
               <option value="">Todos os Pratos (Visão Geral)</option>
               {dishes.map((dish) => (
                 <option key={dish.id} value={dish.id}>{dish.name}</option>
               ))}
            </select>
         </div>

         {(selectedCustomer || selectedDishId) && (
           <button 
             onClick={clearExtraFilters}
             className="px-4 py-2 text-red-500 hover:bg-red-50 rounded-lg text-sm font-medium transition-colors flex items-center gap-1"
           >
             <X size={16} /> Limpar
           </button>
         )}
      </div>

      {/* Main KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
        {/* Total Orders Volume (Standard Style) */}
        <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-sm flex flex-col justify-between hover:border-purple-500 transition-colors">
           <div className="flex justify-between items-start mb-4">
             <span className="text-xs font-bold uppercase tracking-wider text-purple-700 bg-purple-50 px-2 py-1 rounded">Total Pedidos</span>
             <ShoppingBag className="w-5 h-5 text-purple-600" />
           </div>
           <div>
             <h3 className="text-2xl font-bold text-gray-900">{metrics.totalAllOrders}</h3>
             <div className="flex flex-wrap gap-x-2 mt-1 text-xs">
                 <span className="text-green-600 font-medium">{metrics.validOrdersCount} válidos</span>
                 <span className="text-gray-300">|</span>
                 <span className="text-red-400">{metrics.canceledOrdersCount} cancelados</span>
             </div>
           </div>
        </div>

        {/* Revenue (Highlighted Style) */}
        <div className="bg-gradient-to-br from-emerald-50 to-green-50 p-5 rounded-xl border border-emerald-100 shadow-sm flex flex-col justify-between hover:shadow-md transition-all">
           <div className="flex justify-between items-start mb-4">
             <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">Faturamento</span>
             <div className="bg-white p-2 rounded-full shadow-sm">
                <DollarSign className="w-5 h-5 text-emerald-600" />
             </div>
           </div>
           <div>
             <h3 className="text-3xl lg:text-4xl font-serif font-extrabold text-emerald-900 tracking-tight">
                R$ {metrics.revenue.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
             </h3>
             <p className="text-xs text-emerald-700 mt-1 font-medium">Bruto no período</p>
           </div>
        </div>

        {/* Expenses (Highlighted Style) */}
        <div className="bg-gradient-to-br from-red-50 to-orange-50 p-5 rounded-xl border border-red-100 shadow-sm flex flex-col justify-between hover:shadow-md transition-all">
           <div className="flex justify-between items-start mb-4">
             <span className="text-xs font-bold uppercase tracking-wider text-red-800">Custos</span>
             <div className="bg-white p-2 rounded-full shadow-sm">
               <TrendingDown className="w-5 h-5 text-red-600" />
             </div>
           </div>
           <div>
             <h3 className="text-3xl lg:text-4xl font-serif font-extrabold text-red-900 tracking-tight">
                R$ {metrics.cost.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
             </h3>
             <p className="text-xs text-red-700 mt-1 font-medium">Estimado (Insumos)</p>
           </div>
        </div>

        {/* Profit - Highlighted (Dark Theme) */}
        <div className="bg-gradient-to-br from-viva-900 to-viva-800 p-5 rounded-xl border border-viva-700 shadow-lg flex flex-col justify-between sm:col-span-2 xl:col-span-1 transform hover:-translate-y-1 transition-all duration-300">
           <div className="flex justify-between items-start mb-4">
             <span className="text-xs font-bold uppercase tracking-wider text-viva-100 bg-white/10 px-2 py-1 rounded backdrop-blur-sm">Lucro Líquido</span>
             <div className="bg-viva-100 p-2 rounded-full shadow-sm">
                <TrendingUp className="w-5 h-5 text-viva-900" />
             </div>
           </div>
           <div>
             <h3 className="text-3xl lg:text-4xl font-serif font-extrabold text-white tracking-tight">
                R$ {metrics.profit.toLocaleString('pt-BR', {minimumFractionDigits: 2})}
             </h3>
             <div className="flex items-center gap-2 mt-2">
                <span className="text-xs font-bold text-viva-900 bg-viva-100 px-2 py-0.5 rounded-full">
                    {metrics.margin.toFixed(1)}% Margem
                </span>
             </div>
           </div>
        </div>

        {/* Average Ticket (Standard Style) */}
        <div className="bg-white p-5 rounded-xl border border-stone-200 shadow-sm flex flex-col justify-between hover:border-blue-500 transition-colors">
           <div className="flex justify-between items-start mb-4">
             <span className="text-xs font-bold uppercase tracking-wider text-blue-700 bg-blue-50 px-2 py-1 rounded">Ticket Médio</span>
             <BarChart3 className="w-5 h-5 text-blue-600" />
           </div>
           <div>
             <h3 className="text-2xl font-bold text-gray-900">R$ {metrics.averageTicket.toLocaleString('pt-BR', {minimumFractionDigits: 2})}</h3>
             <p className="text-xs text-gray-400 mt-1">Por pedido válido</p>
           </div>
        </div>
      </div>

      {/* Bar Chart Section */}
      <div className="bg-white p-6 rounded-xl border border-stone-200 shadow-sm">
        <div className="flex items-center justify-between mb-6">
          <h4 className="font-bold text-gray-800 flex items-center gap-2">
            <Calendar className="w-5 h-5 text-gray-500" />
            Evolução Financeira (Diária)
          </h4>
          <div className="flex items-center gap-4 text-xs">
            <div className="flex items-center gap-1">
              <span className="w-3 h-3 bg-emerald-500 rounded-sm"></span>
              <span className="text-gray-600 font-medium">Faturamento</span>
            </div>
            <div className="flex items-center gap-1">
              <span className="w-3 h-3 bg-rose-500 rounded-sm"></span>
              <span className="text-gray-600 font-medium">Custos</span>
            </div>
          </div>
        </div>

        {/* Chart Container */}
        <div className="relative h-64 w-full overflow-x-auto pb-4 scrollbar-thin">
          {chartData.data.length === 0 ? (
            <div className="absolute inset-0 flex items-center justify-center text-gray-400 text-sm">
              Sem dados para exibir no período selecionado.
            </div>
          ) : (
            <div className="flex items-end h-full gap-4 md:gap-6 px-2 min-w-fit">
              {chartData.data.map((day, idx) => {
                const heightRev = (day.revenue / chartData.maxVal) * 100;
                const heightCost = (day.cost / chartData.maxVal) * 100;
                
                return (
                  <div key={idx} className="flex flex-col items-center gap-2 group min-w-[40px]">
                    <div className="relative flex items-end gap-1.5 h-48 w-full justify-center">
                      {/* Cost Bar */}
                      {day.cost > 0 && (
                        <div 
                          className="w-3 md:w-5 bg-rose-500 rounded-t-sm hover:bg-rose-600 transition-all relative group/bar cursor-help"
                          style={{ height: `${Math.max(heightCost, 2)}%` }}
                        >
                           {/* Tooltip */}
                           <div className="opacity-0 group-hover/bar:opacity-100 absolute bottom-full left-1/2 -translate-x-1/2 mb-2 bg-gray-900 text-white text-xs rounded-lg shadow-xl py-2 px-3 whitespace-nowrap z-30 pointer-events-none transition-opacity duration-200 min-w-[120px]">
                              <p className="font-bold text-rose-300 mb-1 border-b border-gray-700 pb-1">{day.dateLabel}</p>
                              <div className="flex justify-between items-center gap-3">
                                 <span className="text-gray-300">Custos:</span>
                                 <span className="font-bold font-mono">R$ {day.cost.toFixed(2)}</span>
                              </div>
                               {/* Arrow */}
                              <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-gray-900"></div>
                          </div>
                        </div>
                      )}
                      
                      {/* Revenue Bar */}
                      {day.revenue > 0 && (
                        <div 
                          className="w-3 md:w-5 bg-emerald-500 rounded-t-sm hover:bg-emerald-600 transition-all relative group/bar cursor-help"
                          style={{ height: `${Math.max(heightRev, 2)}%` }}
                        >
                           {/* Tooltip */}
                           <div className="opacity-0 group-hover/bar:opacity-100 absolute bottom-full left-1/2 -translate-x-1/2 mb-2 bg-gray-900 text-white text-xs rounded-lg shadow-xl py-2 px-3 whitespace-nowrap z-30 pointer-events-none transition-opacity duration-200 min-w-[120px]">
                              <p className="font-bold text-emerald-300 mb-1 border-b border-gray-700 pb-1">{day.dateLabel}</p>
                              <div className="flex justify-between items-center gap-3">
                                 <span className="text-gray-300">Receita:</span>
                                 <span className="font-bold font-mono">R$ {day.revenue.toFixed(2)}</span>
                              </div>
                               {/* Arrow */}
                              <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-gray-900"></div>
                          </div>
                        </div>
                      )}
                    </div>
                    <span className="text-[10px] text-gray-500 font-medium rotate-0 whitespace-nowrap">
                      {day.dateLabel}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Secondary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
         {/* Profitability Bar */}
         <div className="bg-white p-6 rounded-xl border border-stone-200 shadow-sm">
            <h4 className="font-bold text-gray-800 mb-6">Margem de Lucro</h4>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-1">
                  <span className="font-medium text-gray-600">Lucro</span>
                  <span className="font-bold text-viva-900">{metrics.margin.toFixed(1)}%</span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-3">
                  <div 
                    className="bg-viva-500 h-3 rounded-full transition-all duration-1000" 
                    style={{ width: `${Math.max(Math.min(metrics.margin, 100), 0)}%` }}
                  ></div>
                </div>
              </div>
              <div className="text-xs text-gray-500 pt-2">
                 De cada R$ 100,00 vendidos, você lucra <strong>R$ {metrics.margin.toFixed(2)}</strong>.
              </div>
            </div>
         </div>

         {/* Operational Summary */}
         <div className="bg-white p-6 rounded-xl border border-stone-200 shadow-sm">
            <h4 className="font-bold text-gray-800 mb-4">Métricas Operacionais</h4>
            <div className="grid grid-cols-2 gap-4">
               <div className="bg-stone-50 p-3 rounded-lg border border-stone-100">
                  <div className="flex items-center gap-2 text-purple-700 mb-1">
                    <Users size={16} />
                    <span className="text-xs font-bold uppercase">Clientes</span>
                  </div>
                  <span className="text-xl font-bold text-gray-800">{metrics.uniqueCustomers}</span>
               </div>
               <div className="bg-stone-50 p-3 rounded-lg border border-stone-100">
                  <div className="flex items-center gap-2 text-orange-700 mb-1">
                    <Utensils size={16} />
                    <span className="text-xs font-bold uppercase">Pratos</span>
                  </div>
                  <span className="text-xl font-bold text-gray-800">{metrics.totalDishesSold}</span>
               </div>
               <div className="col-span-2 bg-stone-50 p-3 rounded-lg border border-stone-100">
                  <div className="flex items-center gap-2 text-gray-600 mb-1">
                    <PieChart size={16} />
                    <span className="text-xs font-bold uppercase">Prato Mais Vendido</span>
                  </div>
                  <span className="text-lg font-bold text-gray-800 truncate block">{metrics.topDishName}</span>
               </div>
            </div>
         </div>
      </div>
    </div>
  );
};

export default FinancialDashboard;