
import React, { useMemo, useState } from 'react';
import { Order, Dish, Ingredient } from '../types';
import { ChefHat, Utensils, Pencil, Scale, Users, Calendar, Layers, ChevronDown, ChevronUp, Printer } from 'lucide-react';

interface PrepListProps {
  orders: Order[];
  dishes: Dish[];
  ingredients: Ingredient[];
  onEditDish: (dish: Dish) => void;
}

const PrepList: React.FC<PrepListProps> = ({ orders, dishes, ingredients, onEditDish }) => {
  const [viewMode, setViewMode] = useState<'all' | 'date'>('all');
  const [expandedDates, setExpandedDates] = useState<Set<string>>(new Set());

  const activeOrders = useMemo(() => orders.filter(o => o.status === 'pending'), [orders]);

  const aggregateDishes = (ordersToProcess: Order[]) => {
    const totals: Record<string, { quantity: number, orderDetails: string[] }> = {};

    ordersToProcess.forEach(order => {
      order.items.forEach(item => {
        if (!totals[item.dishId]) {
          totals[item.dishId] = { quantity: 0, orderDetails: [] };
        }
        totals[item.dishId].quantity += item.quantity;
        totals[item.dishId].orderDetails.push(`${order.customerName} (${item.quantity})`);
      });
    });

    return Object.entries(totals).map(([id, data]) => {
      const dish = dishes.find(d => d.id === id);
      if (!dish) return null;
      
      return {
        ...dish,
        totalQuantity: data.quantity,
        details: data.orderDetails
      };
    }).filter((d): d is (Dish & { totalQuantity: number, details: string[] }) => d !== null);
  };

  const ordersByDate = useMemo(() => {
    const groups: Record<string, Order[]> = {};
    activeOrders.forEach(order => {
      const dateKey = new Date(order.createdAt).toISOString().split('T')[0];
      if (!groups[dateKey]) groups[dateKey] = [];
      groups[dateKey].push(order);
    });
    if (expandedDates.size === 0 && Object.keys(groups).length > 0) {
        setExpandedDates(new Set(Object.keys(groups)));
    }
    return groups;
  }, [activeOrders]);

  const toggleDate = (date: string) => {
    const newSet = new Set(expandedDates);
    if (newSet.has(date)) newSet.delete(date);
    else newSet.add(date);
    setExpandedDates(newSet);
  };

  // ESTILO DE ETIQUETA OTIMIZADO 45x35mm
  const labelStyles = `
    @page { size: 45mm 35mm; margin: 0; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; }
    html, body { margin: 0; padding: 0; width: 45mm; height: 35mm; background: #fff; }
    body { font-family: 'Inter', sans-serif; color: #000; }
    .label {
      width: 45mm; height: 35mm; padding: 2.5mm 3.5mm;
      display: flex; flex-direction: column;
      justify-content: space-between;
      page-break-after: always; overflow: hidden;
      text-align: center;
    }
    .brand { font-size: 5.5pt; font-weight: 800; letter-spacing: 0.3mm; color: #777; text-transform: uppercase; margin-bottom: 0.5mm; }
    .customer { 
      font-size: 7pt; font-weight: 600; color: #333; 
      border-bottom: 0.1mm solid #eee; padding-bottom: 0.5mm; 
      text-transform: uppercase; overflow: hidden; white-space: nowrap; text-overflow: ellipsis;
    }
    .dish-name {
      font-size: 9pt; font-weight: 900; line-height: 1.15;
      text-transform: uppercase; margin: 1mm 0;
      display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; 
      overflow: hidden; flex-grow: 1; align-items: center; justify-content: center;
      display: flex;
    }
    .footer {
      border-top: 0.1mm solid #000; padding-top: 1mm;
      display: flex; justify-content: space-between; align-items: center;
    }
    .fab-date { font-size: 5.5pt; font-weight: 700; color: #000; }
    .counter { font-size: 5.5pt; font-weight: 800; color: #000; }
  `;

  const printLabels = (ordersToPrint: Order[], specificDishId?: string) => {
    const printWindow = window.open('', '_blank', 'width=600,height=400');
    if (!printWindow) return;

    const today = new Date();
    const fabDate = today.toLocaleDateString('pt-BR');

    const labelsHtml = ordersToPrint.flatMap(order => {
      return order.items
        .filter(item => !specificDishId || item.dishId === specificDishId)
        .flatMap(item => {
          const dish = dishes.find(d => d.id === item.dishId);
          if (!dish) return [];
          
          return Array.from({ length: item.quantity }, (_, i) => `
            <div class="label">
              <div class="brand">VIVA BEM • MARMITERIA</div>
              <div class="customer">${order.customerName}</div>
              <div class="dish-name"><span>${dish.name}</span></div>
              <div class="footer">
                <div class="fab-date">FAB: ${fabDate}</div>
                <div class="counter">${i + 1}/${item.quantity}</div>
              </div>
            </div>
          `);
        });
    }).join('');

    printWindow.document.write(`
      <html>
        <head>
          <title>Etiquetas_VivaBem</title>
          <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800;900&display=swap" rel="stylesheet">
          <style>${labelStyles}</style>
        </head>
        <body>${labelsHtml}<script>window.onload = function() { window.print(); setTimeout(() => { window.close(); }, 500); }</script></body>
      </html>
    `);
    printWindow.document.close();
  };

  const formatDateLabel = (dateString: string) => {
    const date = new Date(dateString + 'T00:00:00');
    const today = new Date(); today.setHours(0,0,0,0);
    const tomorrow = new Date(today); tomorrow.setDate(tomorrow.getDate() + 1);
    const checkDate = new Date(date); checkDate.setHours(0,0,0,0);
    if (checkDate.getTime() === today.getTime()) return 'Hoje';
    if (checkDate.getTime() === tomorrow.getTime()) return 'Amanhã';
    return date.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: '2-digit' });
  };

  const renderDishList = (dishList: ReturnType<typeof aggregateDishes>, currentOrders: Order[]) => {
    if (dishList.length === 0) return <div className="text-gray-400 italic p-4">Nenhum prato pendente.</div>;

    return (
      <div className="grid gap-6">
        {dishList.map((dish) => (
          <div key={dish.id} className="bg-white rounded-xl shadow-sm border border-stone-200 overflow-hidden group hover:border-viva-500 transition-all">
            <div className="p-6 flex flex-col md:flex-row justify-between gap-6 border-b border-stone-100">
              <div className="flex items-start gap-4">
                <div className="bg-viva-50 p-3 rounded-full hidden sm:block text-viva-900">
                  <Utensils className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-viva-900 flex items-center gap-2">
                    {dish.name}
                    <div className="flex items-center gap-1 ml-2">
                      <button 
                        onClick={() => onEditDish(dish)}
                        className="text-gray-400 hover:text-yellow-600 p-1 rounded transition-colors"
                        title="Editar Ficha Técnica"
                      >
                        <Pencil size={18} />
                      </button>
                      <button 
                        onClick={() => printLabels(currentOrders, dish.id)}
                        className="text-gray-400 hover:text-viva-900 p-1 rounded transition-colors"
                        title="Imprimir Etiquetas deste Prato"
                      >
                        <Printer size={18} />
                      </button>
                    </div>
                  </h3>
                  <p className="text-gray-500">{dish.description}</p>
                </div>
              </div>
              <div className="flex items-center gap-4 bg-viva-50 px-6 py-2 rounded-lg border border-viva-100 self-start md:self-center">
                 <div>
                     <span className="block text-xs text-viva-800 uppercase font-bold tracking-wider">Total</span>
                     <div className="flex items-baseline gap-1">
                         <span className="text-3xl font-bold text-viva-900">{dish.totalQuantity}</span>
                         <span className="text-sm text-viva-700 font-medium">unidades</span>
                     </div>
                 </div>
              </div>
            </div>
            <div className="grid md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-stone-100">
                <div className="p-6 bg-white">
                  <h4 className="flex items-center gap-2 font-bold text-gray-800 mb-4">
                      <Scale className="w-4 h-4 text-gray-500" />
                      Insumos do Lote
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {dish.ingredients.map((ing, idx) => {
                          const iDetails = ingredients.find(i => i.id === ing.ingredientId);
                          const totalAmount = ing.quantity * dish.totalQuantity;
                          return (
                              <div key={idx} className="flex justify-between items-center text-sm p-2 bg-stone-50 rounded border border-stone-100">
                                  <span className="text-gray-600 font-medium">{iDetails?.name}</span>
                                  <span className="font-bold text-viva-900">
                                      {totalAmount.toLocaleString('pt-BR')} <span className="text-xs font-normal text-gray-500">{iDetails?.unit}</span>
                                  </span>
                              </div>
                          )
                      })}
                  </div>
                </div>
                <div className="p-6 bg-stone-50/50">
                   <h4 className="flex items-center gap-2 font-bold text-gray-800 mb-4">
                      <Users className="w-4 h-4 text-gray-500" />
                      Destinado a
                  </h4>
                   <div className="flex flex-wrap gap-2">
                      {dish.details.map((detail, idx) => (
                        <span key={idx} className="inline-block bg-white border border-gray-200 text-gray-600 text-sm px-3 py-1.5 rounded-full shadow-sm">
                          {detail}
                        </span>
                      ))}
                    </div>
                </div>
            </div>
          </div>
        ))}
      </div>
    );
  };

  const sortedDates = Object.keys(ordersByDate).sort();

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
        <div>
          <h2 className="text-3xl font-serif font-bold text-viva-900 flex items-center gap-2">
              <ChefHat className="w-8 h-8" />
              Fila de Produção
          </h2>
          <p className="text-gray-600 mt-1">Consolidado de pratos a produzir e impressão de etiquetas.</p>
        </div>
        <div className="flex bg-white p-1 rounded-lg border border-stone-200 shadow-sm">
           <button onClick={() => setViewMode('all')} className={`px-4 py-2 rounded-md text-sm font-bold flex items-center gap-2 transition-all ${viewMode === 'all' ? 'bg-viva-100 text-viva-900 shadow-sm' : 'text-gray-500 hover:bg-stone-50'}`}><Layers size={16} />Visão Geral</button>
           <button onClick={() => setViewMode('date')} className={`px-4 py-2 rounded-md text-sm font-bold flex items-center gap-2 transition-all ${viewMode === 'date' ? 'bg-viva-100 text-viva-900 shadow-sm' : 'text-gray-500 hover:bg-stone-50'}`}><Calendar size={16} />Por Data</button>
        </div>
      </div>

      {activeOrders.length === 0 ? (
        <div className="bg-white p-12 rounded-xl text-center border border-dashed border-gray-300">
          <ChefHat className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-xl font-medium text-gray-500">Cozinha livre</h3>
          <p className="text-gray-400">Não há pratos pendentes para preparo.</p>
        </div>
      ) : (
        <>
          {viewMode === 'all' && renderDishList(aggregateDishes(activeOrders), activeOrders)}
          {viewMode === 'date' && (
             <div className="space-y-8">
                {sortedDates.map(dateKey => {
                  const itemsForDate = aggregateDishes(ordersByDate[dateKey]);
                  const isExpanded = expandedDates.has(dateKey);
                  const orderCount = ordersByDate[dateKey].length;

                  return (
                    <div key={dateKey} className="border border-stone-200 rounded-xl overflow-hidden bg-stone-50/50">
                       <div className="w-full flex items-center justify-between p-4 bg-white border-b border-stone-200 transition-colors">
                          <div className="flex items-center gap-3 cursor-pointer" onClick={() => toggleDate(dateKey)}>
                             <div className="bg-viva-100 text-viva-900 p-2 rounded-lg"><Calendar size={20} /></div>
                             <div>
                                <h3 className="font-bold text-lg text-gray-800 capitalize">{formatDateLabel(dateKey)}</h3>
                                <p className="text-xs text-gray-500">{new Date(dateKey + 'T00:00:00').toLocaleDateString('pt-BR')} • {orderCount} pedido(s)</p>
                             </div>
                          </div>
                          <div className="flex items-center gap-3">
                             <button 
                               onClick={() => printLabels(ordersByDate[dateKey])}
                               className="flex items-center gap-2 bg-stone-100 hover:bg-stone-200 text-stone-700 px-3 py-1.5 rounded-lg text-xs font-bold transition-colors"
                             >
                               <Printer size={14} /> Imprimir Todas Etiquetas
                             </button>
                             <div className="cursor-pointer p-1" onClick={() => toggleDate(dateKey)}>
                               {isExpanded ? <ChevronUp className="text-gray-400" /> : <ChevronDown className="text-gray-400" />}
                             </div>
                          </div>
                       </div>
                       {isExpanded && (
                         <div className="p-4 md:p-6 animate-in slide-in-from-top-2 duration-300">
                           {renderDishList(itemsForDate, ordersByDate[dateKey])}
                         </div>
                       )}
                    </div>
                  );
                })}
             </div>
          )}
        </>
      )}
    </div>
  );
};

export default PrepList;
