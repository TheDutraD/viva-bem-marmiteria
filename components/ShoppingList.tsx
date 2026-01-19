import React, { useMemo, useState, useEffect } from 'react';
import { Order, DishIngredient, Dish, Ingredient } from '../types';
import { ShoppingCart, CheckCircle2, Square, CheckSquare, Trash2, RefreshCw, Printer, PackageSearch } from 'lucide-react';

interface ShoppingListProps {
  orders: Order[];
  dishes: Dish[];
  ingredients: Ingredient[];
}

const ShoppingList: React.FC<ShoppingListProps> = ({ orders, dishes, ingredients }) => {
  // Filter for pending orders only for the shopping list
  const activeOrders = orders.filter(o => o.status === 'pending');

  // Toggle Mode: Simple Picking vs Shortage Calculation
  // Alterado para TRUE por padrão para refletir o estoque imediatamente
  const [useStockLogic, setUseStockLogic] = useState(true);

  // State to track bought items (IDs)
  const [boughtItems, setBoughtItems] = useState<Set<string>>(() => {
    const saved = localStorage.getItem('vivaBem_shoppingList');
    return saved ? new Set(JSON.parse(saved)) : new Set();
  });

  // Persist to local storage whenever boughtItems changes
  useEffect(() => {
    localStorage.setItem('vivaBem_shoppingList', JSON.stringify(Array.from(boughtItems)));
  }, [boughtItems]);

  const aggregatedIngredients = useMemo(() => {
    const totals: Record<string, number> = {};

    activeOrders.forEach(order => {
      order.items.forEach(item => {
        const dish = dishes.find(d => d.id === item.dishId);
        if (dish) {
          dish.ingredients.forEach((ing: DishIngredient) => {
            const totalQty = ing.quantity * item.quantity;
            totals[ing.ingredientId] = (totals[ing.ingredientId] || 0) + totalQty;
          });
        }
      });
    });

    return Object.entries(totals).map(([id, amountNeeded]) => {
      const ingredient = ingredients.find(i => i.id === id);
      const currentStock = Number(ingredient?.stock ?? 0);
      
      // Calculate Purchase Amount logic
      let finalAmount = amountNeeded;
      if (useStockLogic) {
          finalAmount = Math.max(0, amountNeeded - currentStock);
      }

      return {
        ...ingredient,
        id, 
        name: ingredient?.name || 'Desconhecido',
        unit: ingredient?.unit || '',
        amount: finalAmount, // The calculated amount to display
        originalNeeded: amountNeeded, // Used for tooltip/context
        stock: currentStock
      };
    })
    .filter(i => i.id && i.amount > 0); // Hide items with 0 needed if using stock logic
  }, [activeOrders, dishes, ingredients, useStockLogic]);

  const toggleItem = (id: string) => {
    const newSet = new Set(boughtItems);
    if (newSet.has(id)) {
      newSet.delete(id);
    } else {
      newSet.add(id);
    }
    setBoughtItems(newSet);
  };

  const clearBoughtList = () => {
    if (confirm('Deseja limpar todos os itens marcados como comprados?')) {
      setBoughtItems(new Set());
    }
  };

  // Split items into Pending and Bought
  const pendingItems = aggregatedIngredients.filter(i => !boughtItems.has(i.id));
  const boughtList = aggregatedIngredients.filter(i => boughtItems.has(i.id));

  const handlePrint = () => {
    const printWindow = window.open('', '_blank', 'width=800,height=600');
    if (!printWindow) return;

    const date = new Date().toLocaleDateString('pt-BR');
    const time = new Date().toLocaleTimeString('pt-BR');

    const generateRows = (items: typeof pendingItems, title: string) => {
      if (items.length === 0) return '';
      // Sort items alphabetically
      const sortedItems = [...items].sort((a, b) => a.name.localeCompare(b.name));
      
      const rows = sortedItems.map(item => `
        <div class="item">
          <div class="name">
            <span class="checkbox"></span>
            ${item.name}
          </div>
          <div class="qty">
            <strong>${item.amount?.toLocaleString('pt-BR')}</strong> <span style="font-size:0.8em">${item.unit}</span>
            <div style="font-size: 10px; color: #666; margin-top: 2px;">
              (Disp: ${Number(item.stock).toLocaleString('pt-BR')} ${item.unit})
            </div>
          </div>
        </div>
      `).join('');

      return `
        <div class="section">
          <h3>${title}</h3>
          ${rows}
        </div>
      `;
    };

    const html = `
      <html>
        <head>
          <title>Lista de Compras - Viva Bem</title>
          <style>
            body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; padding: 40px; color: #333; max-width: 800px; margin: 0 auto; }
            .header { border-bottom: 2px solid #063824; padding-bottom: 15px; margin-bottom: 25px; display: flex; justify-content: space-between; align-items: flex-end; }
            h1 { margin: 0; color: #063824; font-size: 28px; font-weight: 700; }
            .subtitle { margin: 5px 0 0 0; font-size: 14px; color: #666; }
            .meta { font-size: 12px; color: #666; text-align: right; line-height: 1.4; }
            .section { margin-bottom: 30px; }
            h3 { background: #f0f0f0; padding: 8px 12px; font-size: 16px; border-left: 4px solid #063824; margin-bottom: 15px; color: #063824; font-weight: 600; }
            .item { display: flex; justify-content: space-between; align-items: center; padding: 8px 0; border-bottom: 1px dotted #ccc; page-break-inside: avoid; }
            .name { display: flex; align-items: center; font-size: 15px; }
            .checkbox { width: 16px; height: 16px; border: 1px solid #999; margin-right: 12px; display: inline-block; border-radius: 3px; background: white; }
            .qty { font-size: 16px; white-space: nowrap; font-family: monospace; color: #000; text-align: right; }
            .footer { margin-top: 40px; border-top: 1px solid #eee; padding-top: 15px; text-align: center; font-size: 11px; color: #999; }
            @media print {
              body { padding: 0; }
              .no-print { display: none; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <h1>Lista de Compras ${useStockLogic ? '(Déficit)' : '(Total)'}</h1>
              <p class="subtitle">Viva Bem Marmiteria</p>
            </div>
            <div class="meta">
              <strong>Emissão:</strong> ${date} às ${time}<br/>
              <strong>Referência:</strong> ${activeOrders.length} pedido(s) pendente(s)
            </div>
          </div>

          ${generateRows(pendingItems, useStockLogic ? 'A Comprar (Faltantes)' : 'A Comprar (Pendentes)')}
          ${generateRows(boughtList, 'Já Marcados (Estoque/Comprado)')}

          <div class="footer">
            Viva Bem Marmiteria - Documento gerado automaticamente pelo sistema.
          </div>
          <script>
            window.onload = function() { window.print(); }
          </script>
        </body>
      </html>
    `;
    
    printWindow.document.write(html);
    printWindow.document.close();
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-serif font-bold text-viva-900">Lista de Compras</h2>
          <p className="text-gray-600 mt-1">
            Ingredientes necessários para {activeOrders.length} pedido(s) pendente(s).
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3">
           
           <button
             onClick={() => setUseStockLogic(!useStockLogic)}
             className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all border ${useStockLogic ? 'bg-indigo-100 text-indigo-900 border-indigo-200' : 'bg-white text-gray-600 border-stone-200 hover:bg-stone-50'}`}
             title={useStockLogic ? "Mostrando apenas o que falta no estoque" : "Mostrando tudo que os pedidos precisam"}
           >
             <PackageSearch size={18} />
             {useStockLogic ? 'Apenas Faltantes' : 'Total dos Pedidos'}
           </button>

           <button 
             onClick={() => handlePrint()}
             disabled={aggregatedIngredients.length === 0}
             className="flex items-center gap-2 bg-viva-900 text-white px-4 py-2 rounded-lg hover:bg-viva-800 transition-colors shadow-sm disabled:bg-gray-300 disabled:cursor-not-allowed"
           >
             <Printer size={18} />
             <span className="hidden sm:inline">Imprimir Lista</span>
           </button>

           <div className="bg-viva-100 text-viva-900 px-4 py-2 rounded-lg font-medium border border-viva-900/10 text-sm whitespace-nowrap">
             {activeOrders.length} Pedidos
           </div>
           
           {boughtItems.size > 0 && (
             <button 
               onClick={() => clearBoughtList()}
               className="text-gray-500 hover:text-red-500 p-2 border border-gray-200 rounded-lg hover:bg-red-50 transition-colors"
               title="Desmarcar todos"
             >
               <RefreshCw size={18} />
             </button>
           )}
        </div>
      </div>

      {aggregatedIngredients.length === 0 ? (
        <div className="bg-white p-12 rounded-xl text-center border border-dashed border-gray-300">
          <ShoppingCart className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h3 className="text-xl font-medium text-gray-500">
             {useStockLogic ? 'Estoque Suficiente!' : 'Nenhum pedido pendente'}
          </h3>
          <p className="text-gray-400">
             {useStockLogic 
                ? 'Você tem estoque para cobrir todos os pedidos pendentes.' 
                : 'Adicione pedidos para gerar a lista de compras.'}
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Pending Items Section */}
          <div>
            <h3 className="text-lg font-bold text-gray-700 mb-4 flex items-center gap-2">
              <ShoppingCart size={20} className="text-viva-500" />
              Itens Pendentes ({pendingItems.length})
            </h3>
            
            {pendingItems.length === 0 && (
               <div className="bg-green-50 p-6 rounded-xl text-center border border-green-100 mb-4">
                  <CheckCircle2 className="w-10 h-10 text-green-500 mx-auto mb-2" />
                  <p className="text-green-800 font-medium">Tudo comprado!</p>
               </div>
            )}

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {pendingItems.map((item) => (
                <div 
                  key={item.id} 
                  onClick={() => toggleItem(item.id)}
                  className="bg-white p-4 rounded-xl shadow-sm border border-stone-100 flex items-center gap-4 hover:border-viva-500 hover:shadow-md transition-all cursor-pointer group select-none relative overflow-hidden"
                >
                  <div className="text-gray-300 group-hover:text-viva-500 transition-colors z-10">
                    <Square size={24} />
                  </div>
                  <div className="flex-1 flex justify-between items-center z-10">
                    <div>
                      <h4 className="font-bold text-gray-800 text-lg">{item.name}</h4>
                      <p className="text-xs text-gray-400 uppercase tracking-wider font-semibold">Comprar</p>
                      
                      {/* Context info - Always visible now */}
                      <p className="text-[10px] text-gray-500 mt-1 flex items-center gap-1">
                          <span className={useStockLogic ? "text-indigo-600 font-bold" : "text-gray-500"}>
                             {useStockLogic ? 'Faltam: ' : 'Total: '} {item.amount.toLocaleString('pt-BR')} {item.unit}
                          </span>
                          <span className="text-gray-300">|</span>
                          <span title="Estoque atual">Disp: {Number(item.stock).toLocaleString('pt-BR')} {item.unit}</span>
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="block text-2xl font-bold text-viva-500">
                        {item.amount?.toLocaleString('pt-BR')}
                      </span>
                      <span className="text-sm text-gray-500 font-medium">{item.unit}</span>
                    </div>
                  </div>
                  {useStockLogic && (
                     <div className="absolute top-0 right-0 w-16 h-16 bg-indigo-50 rounded-bl-full -mr-8 -mt-8 z-0"></div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Bought Items Section */}
          {boughtList.length > 0 && (
            <div className="pt-6 border-t border-dashed border-gray-300">
              <h3 className="text-lg font-bold text-gray-400 mb-4 flex items-center gap-2">
                <CheckCircle2 size={20} />
                Comprados ({boughtList.length})
              </h3>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {boughtList.map((item) => (
                  <div 
                    key={item.id} 
                    onClick={() => toggleItem(item.id)}
                    className="bg-stone-50 p-4 rounded-xl border border-stone-100 flex items-center gap-4 hover:bg-stone-100 transition-all cursor-pointer group select-none opacity-70"
                  >
                    <div className="text-green-500">
                      <CheckSquare size={24} />
                    </div>
                    <div className="flex-1 flex justify-between items-center">
                      <div>
                        <h4 className="font-bold text-gray-500 text-lg line-through decoration-gray-400">{item.name}</h4>
                        <p className="text-xs text-gray-400 uppercase tracking-wider font-semibold">Concluído</p>
                      </div>
                      <div className="text-right opacity-50">
                        <span className="block text-xl font-bold text-gray-600 line-through">
                          {item.amount?.toLocaleString('pt-BR')}
                        </span>
                        <span className="text-sm text-gray-500 font-medium">{item.unit}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
      
      {aggregatedIngredients.length > 0 && (
         <div className="mt-8 bg-blue-50 p-4 rounded-lg flex items-start gap-3 text-blue-800 text-sm">
           <CheckCircle2 className="w-5 h-5 flex-shrink-0 mt-0.5" />
           <div>
               <p className="font-bold mb-1">Dica de uso:</p>
               <p>Esta lista agrupa todos os ingredientes dos pedidos "Pendentes".</p>
               <p className="mt-1 opacity-80">- Use o modo <strong>"Apenas Faltantes"</strong> para ver apenas o que você precisa comprar (subtraindo o que já tem em estoque).</p>
               <p className="opacity-80">- Use o modo <strong>"Total dos Pedidos"</strong> para separar os ingredientes da prateleira para a produção.</p>
           </div>
         </div>
      )}
    </div>
  );
};

export default ShoppingList;