
import React from 'react';
import { Order, Dish, Ingredient } from '../types';
import { ArrowLeft, Calendar, User, CheckCircle, Clock, XCircle, Receipt, Printer, MessageSquare } from 'lucide-react';

interface OrderDetailsProps {
  order: Order;
  dishes: Dish[];
  ingredients: Ingredient[];
  onBack: () => void;
}

const OrderDetails: React.FC<OrderDetailsProps> = ({ order, dishes, ingredients, onBack }) => {
  const statusColors = {
    pending: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    completed: 'bg-green-100 text-green-800 border-green-200',
    canceled: 'bg-red-100 text-red-800 border-red-200',
  };

  const statusLabels = {
    pending: 'Pendente',
    completed: 'Concluído',
    canceled: 'Cancelado',
  };

  const statusIcons = {
    pending: <Clock className="w-5 h-5" />,
    completed: <CheckCircle className="w-5 h-5" />,
    canceled: <XCircle className="w-5 h-5" />
  };

  const printLabels = () => {
    const printWindow = window.open('', '_blank', 'width=600,height=400');
    if (!printWindow) return;

    const today = new Date();
    const fabDate = today.toLocaleDateString('pt-BR');

    const labelsHtml = order.items.flatMap(item => {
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
    }).join('');

    printWindow.document.write(`
      <html>
        <head>
          <title>Etiquetas_VivaBem</title>
          <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;800;900&display=swap" rel="stylesheet">
          <style>
            @page { size: 45mm 35mm; margin: 0; }
            * { box-sizing: border-box; -webkit-print-color-adjust: exact; }
            html, body { margin: 0; padding: 0; width: 45mm; height: 35mm; background: #fff; }
            body { font-family: 'Inter', sans-serif; color: #000; }
            .label { width: 45mm; height: 35mm; padding: 2.5mm 3.5mm; display: flex; flex-direction: column; justify-content: space-between; page-break-after: always; overflow: hidden; text-align: center; }
            .brand { font-size: 5.5pt; font-weight: 800; letter-spacing: 0.3mm; color: #777; text-transform: uppercase; margin-bottom: 0.5mm; }
            .customer { font-size: 7pt; font-weight: 600; color: #333; border-bottom: 0.1mm solid #eee; padding-bottom: 0.5mm; text-transform: uppercase; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
            .dish-name { font-size: 9pt; font-weight: 900; line-height: 1.15; text-transform: uppercase; margin: 1mm 0; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; flex-grow: 1; align-items: center; justify-content: center; display: flex; }
            .footer { border-top: 0.1mm solid #000; padding-top: 1mm; display: flex; justify-content: space-between; align-items: center; }
            .fab-date { font-size: 5.5pt; font-weight: 700; color: #000; }
            .counter { font-size: 5.5pt; font-weight: 800; color: #000; }
          </style>
        </head>
        <body>${labelsHtml}<script>window.onload = function() { window.print(); setTimeout(() => { window.close(); }, 500); }</script></body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header / Nav */}
      <div className="flex justify-between items-center">
        <button 
          onClick={onBack}
          className="flex items-center gap-2 text-gray-600 hover:text-viva-900 transition-colors font-medium group"
        >
          <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
          Voltar para lista
        </button>
        <button 
          onClick={printLabels}
          className="flex items-center gap-2 bg-viva-900 text-white px-4 py-2 rounded-lg hover:bg-viva-800 transition-colors"
        >
          <Printer size={18} />
          Imprimir Etiquetas
        </button>
      </div>

      {/* Main Card */}
      <div className="bg-white rounded-xl shadow-sm border border-stone-200 overflow-hidden">
        
        {/* Top Banner */}
        <div className="bg-viva-900 text-viva-100 p-6 md:p-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h2 className="text-3xl font-serif font-bold flex items-center gap-3">
              <Receipt className="w-8 h-8 opacity-80" />
              Pedido #{order.id}
            </h2>
            <div className="flex items-center gap-2 mt-2 opacity-90 text-sm">
              <Calendar className="w-4 h-4" />
              <span>{new Date(order.createdAt).toLocaleDateString('pt-BR')} às {new Date(order.createdAt).toLocaleTimeString('pt-BR')}</span>
            </div>
          </div>
          
          <div className={`px-4 py-2 rounded-full border flex items-center gap-2 font-bold uppercase tracking-wide text-sm ${statusColors[order.status]}`}>
            {statusIcons[order.status]}
            {statusLabels[order.status]}
          </div>
        </div>

        <div className="p-6 md:p-8 space-y-8">
          
          {/* Customer Info */}
          <div className="flex items-center gap-4 p-4 bg-stone-50 rounded-lg border border-stone-100">
            <div className="bg-white p-3 rounded-full border border-stone-200 shadow-sm">
               <User className="w-6 h-6 text-viva-900" />
            </div>
            <div>
              <p className="text-xs font-bold text-gray-400 uppercase">Cliente</p>
              <p className="text-xl font-medium text-gray-800">{order.customerName}</p>
            </div>
          </div>
          
          {/* Observations */}
          {order.observations && (
            <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-100 flex items-start gap-3">
               <div className="bg-yellow-100 p-2 rounded-full text-yellow-700 mt-0.5">
                  <MessageSquare size={16} />
               </div>
               <div>
                  <p className="text-xs font-bold text-yellow-800 uppercase mb-1">Observações do Pedido</p>
                  <p className="text-gray-700 italic">{order.observations}</p>
               </div>
            </div>
          )}

          {/* Items List */}
          <div>
            <h3 className="text-xl font-bold text-viva-900 mb-4 border-b border-gray-100 pb-2">Detalhes dos Itens</h3>
            <div className="space-y-6">
              {order.items.map((item, idx) => {
                const dish = dishes.find(d => d.id === item.dishId);
                if (!dish) return null;

                const itemTotal = dish.price * item.quantity;

                return (
                  <div key={idx} className="bg-white border border-stone-200 rounded-lg overflow-hidden">
                    <div className="p-4 flex justify-between items-start bg-stone-50/50">
                      <div>
                        <div className="flex items-center gap-3">
                          <span className="bg-viva-900 text-white text-sm font-bold w-8 h-8 flex items-center justify-center rounded-md">
                            {item.quantity}x
                          </span>
                          <h4 className="text-lg font-bold text-gray-800">{dish.name}</h4>
                        </div>
                        <p className="text-gray-500 text-sm mt-1 ml-11">{dish.description}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-lg text-viva-900">R$ {itemTotal.toFixed(2)}</p>
                        <p className="text-xs text-gray-400">R$ {dish.price.toFixed(2)} un</p>
                      </div>
                    </div>

                    {/* Ingredients Breakdown */}
                    <div className="px-4 pb-4 pt-2 ml-11">
                      <p className="text-xs font-bold text-gray-400 uppercase mb-2">Ingredientes & Preparo:</p>
                      <div className="flex flex-wrap gap-2">
                        {dish.ingredients.map((ing, iIdx) => {
                          const ingredientInfo = ingredients.find(i => i.id === ing.ingredientId);
                          return (
                            <span key={iIdx} className="inline-flex items-center gap-1.5 bg-green-50 text-green-800 border border-green-100 px-2 py-1 rounded text-xs">
                              <span className="font-medium">{ingredientInfo?.name}</span>
                              <span className="w-1 h-1 bg-green-300 rounded-full"></span>
                              <span className="opacity-75">{ing.quantity}{ingredientInfo?.unit}</span>
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Total Summary */}
          <div className="border-t-2 border-dashed border-gray-200 pt-6 flex flex-col items-end">
            <div className="w-full md:w-1/2 lg:w-1/3 space-y-2">
              <div className="flex justify-between items-center text-gray-600">
                <span>Subtotal (Itens)</span>
                <span>{order.items.reduce((acc, i) => acc + i.quantity, 0)} itens</span>
              </div>
              <div className="flex justify-between items-center text-3xl font-serif font-bold text-viva-900 pt-2 border-t border-gray-100">
                <span>Total</span>
                <span>R$ {order.totalPrice.toFixed(2)}</span>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

export default OrderDetails;
