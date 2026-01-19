
import React, { useState, useMemo } from 'react';
import { Order, Dish, Ingredient } from '../types';
import { Clock, CheckCircle, RotateCcw, XCircle, Eye, Printer, Search, Calendar, Filter, Receipt, Trash2, ChevronDown, FileDown } from 'lucide-react';
import DeleteButton from './DeleteButton';

interface OrderHistoryProps {
  orders: Order[];
  dishes: Dish[];
  ingredients: Ingredient[];
  onRepeatOrder: (order: Order) => void;
  onUpdateStatus: (orderId: string, status: Order['status']) => void;
  onViewDetails: (order: Order) => void;
  onDeleteOrder: (orderId: string) => void; 
}

const OrderHistory: React.FC<OrderHistoryProps> = ({ orders, dishes, ingredients, onRepeatOrder, onUpdateStatus, onViewDetails, onDeleteOrder }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const uniqueCustomers = useMemo(() => {
    const names = new Set(orders.map(o => o.customerName));
    return Array.from(names).sort();
  }, [orders]);

  const filteredAndSortedOrders = useMemo(() => {
    return orders
      .filter(order => {
        const matchesName = order.customerName.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesStatus = statusFilter === 'all' || order.status === statusFilter;
        let matchesDate = true;
        if (startDate || endDate) {
          const orderDate = new Date(order.createdAt);
          if (startDate) {
            const start = new Date(startDate);
            start.setHours(0, 0, 0, 0);
            if (orderDate < start) matchesDate = false;
          }
          if (endDate) {
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999);
            if (orderDate > end) matchesDate = false;
          }
        }
        return matchesName && matchesStatus && matchesDate;
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [orders, searchTerm, statusFilter, startDate, endDate]);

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

  const exportToCSV = () => {
    const headers = ['ID', 'Data', 'Cliente', 'Valor Total', 'Status', 'Itens', 'Observacoes'];
    const rows = filteredAndSortedOrders.map(o => {
      const itemsStr = o.items.map(i => {
        const dish = dishes.find(d => d.id === i.dishId);
        return `${i.quantity}x ${dish?.name || '?'}`;
      }).join(' | ');

      return [
        o.id,
        new Date(o.createdAt).toLocaleDateString('pt-BR'),
        o.customerName,
        o.totalPrice.toFixed(2).replace('.', ','),
        statusLabels[o.status],
        itemsStr,
        o.observations || ''
      ];
    });

    const csvContent = "\uFEFF" + [headers, ...rows].map(e => e.join(";")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `pedidos_viva_bem_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const printLabels = (order: Order) => {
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

  const printOrderSummary = (order: Order) => {
    const printWindow = window.open('', '_blank', 'width=800,height=600');
    if (!printWindow) return;
    const itemsHtml = order.items.map(item => {
      const dish = dishes.find(d => d.id === item.dishId);
      return `<tr><td style="padding: 4px 0; border-bottom: 1px dotted #ccc;">${item.quantity}x ${dish?.name || 'Item removido'}</td><td style="text-align: right; border-bottom: 1px dotted #ccc;">R$ ${dish ? (dish.price * item.quantity).toFixed(2) : '0.00'}</td></tr>`;
    }).join('');
    printWindow.document.write(`<html><head><title>Comprovante #${order.id}</title><style>body { font-family: 'Courier New', monospace; padding: 20px; }.ticket { background: white; width: 300px; margin: 0 auto; padding: 10px; }.center { text-align: center; }.divider { border-top: 1px dashed #333; margin: 10px 0; }table { width: 100%; border-collapse: collapse; font-size: 14px; }.total { font-size: 18px; font-weight: bold; margin-top: 10px; text-align: right; }@media print { body { background: white; margin: 0; padding: 0; } }</style></head><body><div class="ticket"><div class="center"><h2 style="margin: 0; font-size: 20px;">VIVA BEM</h2><p style="margin: 5px 0;">Marmiteria & Saúde</p></div><div class="divider"></div><p style="margin: 5px 0;"><strong>Cliente:</strong> ${order.customerName}</p><p style="margin: 5px 0; font-size: 12px;">Emissão: ${new Date().toLocaleString('pt-BR')}</p><div class="divider"></div><table>${itemsHtml}</table><div class="divider"></div><div class="total">TOTAL: R$ ${order.totalPrice.toFixed(2)}</div></div><script>window.onload = function() { window.print(); window.close(); }</script></body></html>`);
    printWindow.document.close();
  };

  const clearFilters = () => { setSearchTerm(''); setStatusFilter('all'); setStartDate(''); setEndDate(''); };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-serif font-bold text-viva-900">Pedidos</h2>
          <p className="text-gray-600 mt-1">Gerencie o status e repita pedidos anteriores.</p>
        </div>
        <button 
          onClick={exportToCSV}
          disabled={filteredAndSortedOrders.length === 0}
          className="flex items-center gap-2 bg-white border border-viva-900 text-viva-900 px-4 py-2 rounded-xl font-bold hover:bg-viva-50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <FileDown size={18} />
          Exportar Planilha
        </button>
      </div>
      <div className="bg-white p-4 rounded-xl shadow-sm border border-stone-200">
        <div className="flex flex-col md:flex-row gap-4 items-end">
          <div className="flex-1 w-full"><label className="block text-xs font-bold text-stone-500 mb-1 uppercase tracking-tight">Buscar Cliente</label><div className="relative"><input type="text" placeholder="Nome do cliente..." list="customer-suggestions" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-stone-300 bg-white text-black placeholder:text-stone-400 focus:ring-4 focus:ring-viva-900/10 focus:border-viva-900 outline-none transition-all duration-200 text-sm shadow-sm" /><datalist id="customer-suggestions">{uniqueCustomers.map(name => (<option key={name} value={name} />))}</datalist><Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5" /></div></div>
          <div className="w-full md:w-48"><label className="block text-xs font-bold text-stone-500 mb-1 uppercase tracking-tight">Status</label><div className="relative"><select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-stone-300 bg-white text-black focus:ring-4 focus:ring-viva-900/10 focus:border-viva-900 outline-none transition-all duration-200 text-sm appearance-none shadow-sm"><option value="all">Todos</option><option value="pending">Pendente</option><option value="completed">Concluído</option><option value="canceled">Cancelado</option></select><Filter className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5" /><ChevronDown className="w-4 h-4 text-stone-400 absolute right-3 top-3.5 pointer-events-none" /></div></div>
          <div className="w-full md:w-40"><label className="block text-xs font-bold text-stone-500 mb-1 uppercase tracking-tight">De</label><input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-stone-300 bg-white text-black focus:ring-4 focus:ring-viva-900/10 focus:border-viva-900 outline-none transition-all duration-200 text-sm shadow-sm" /></div>
          <div className="w-full md:w-40"><label className="block text-xs font-bold text-stone-500 mb-1 uppercase tracking-tight">Até</label><input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full px-3 py-2.5 rounded-lg border border-stone-300 bg-white text-black focus:ring-4 focus:ring-viva-900/10 focus:border-viva-900 outline-none transition-all duration-200 text-sm shadow-sm" /></div>
          <button onClick={() => clearFilters()} className="px-4 py-2.5 text-sm text-stone-500 hover:text-viva-900 hover:bg-stone-50 rounded-lg transition-all whitespace-nowrap font-bold">Limpar Filtros</button>
        </div>
      </div>
      <div className="bg-white rounded-xl shadow-sm border border-stone-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-viva-50 border-b border-stone-200">
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Data</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Cliente</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Itens</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Total</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {filteredAndSortedOrders.length === 0 ? (
                <tr><td colSpan={6} className="px-6 py-12 text-center text-gray-500">Nenhum pedido encontrado.</td></tr>
              ) : (
                filteredAndSortedOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-stone-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{new Date(order.createdAt).toLocaleDateString('pt-BR')} <br/><span className="text-xs text-gray-400">{new Date(order.createdAt).toLocaleTimeString('pt-BR', {hour: '2-digit', minute:'2-digit'})}</span></td>
                    <td className="px-6 py-4 whitespace-nowrap font-medium text-gray-800">{order.customerName}</td>
                    <td className="px-6 py-4 text-sm text-gray-600"><ul className="list-disc list-inside">{order.items.map((item, idx) => { const dish = dishes.find(d => d.id === item.dishId); return dish ? <li key={idx}><span className="font-medium">{item.quantity}x</span> {dish.name}</li> : null; })}</ul></td>
                    <td className="px-6 py-4 whitespace-nowrap font-bold text-viva-900">R$ {order.totalPrice.toFixed(2)}</td>
                    <td className="px-6 py-4 whitespace-nowrap"><span className={`px-3 py-1 inline-flex text-xs leading-5 font-semibold rounded-full border ${statusColors[order.status]}`}>{statusLabels[order.status]}</span></td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium space-x-2">
                      <button onClick={() => printOrderSummary(order)} title="Comprovante" className="text-purple-600 hover:text-purple-900 p-1 hover:bg-purple-50 rounded transition-colors"><Receipt size={18} /></button>
                      <button onClick={() => printLabels(order)} title="Imprimir Etiquetas" className="text-gray-600 hover:text-gray-900 p-1 hover:bg-gray-100 rounded transition-colors"><Printer size={18} /></button>
                      <button onClick={() => onViewDetails(order)} title="Ver Detalhes" className="text-blue-600 hover:text-blue-800 p-1 hover:bg-blue-50 rounded transition-colors"><Eye size={18} /></button>
                      {order.status === 'pending' && (<button onClick={() => onUpdateStatus(order.id, 'completed')} title="Concluir" className="text-green-600 hover:text-green-900 p-1 hover:bg-green-50 rounded transition-colors"><CheckCircle size={18} /></button>)}
                      {order.status !== 'canceled' && order.status !== 'completed' && (<button onClick={() => onUpdateStatus(order.id, 'canceled')} title="Cancelar" className="text-red-500 hover:text-red-700 p-1 hover:bg-red-50 rounded transition-colors"><XCircle size={18} /></button>)}
                      <button onClick={() => onRepeatOrder(order)} title="Repetir Pedido" className="text-viva-900 hover:text-viva-700 p-1 hover:bg-viva-100 rounded transition-colors"><RotateCcw size={18} /></button>
                      <DeleteButton onDelete={() => onDeleteOrder(order.id)} label="Excluir" />
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default OrderHistory;
