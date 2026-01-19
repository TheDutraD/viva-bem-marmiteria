
import React from 'react';
import { LayoutDashboard, PlusCircle, History, ShoppingCart, ChefHat, Menu, X, UtensilsCrossed, Wheat, DollarSign, Users } from 'lucide-react';
import { ViewState } from '../types';

interface SidebarProps {
  currentView: ViewState;
  onNavigate: (view: ViewState) => void;
  isOpen: boolean;
  setIsOpen: (isOpen: boolean) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ currentView, onNavigate, isOpen, setIsOpen }) => {
  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'new-order', label: 'Novo Pedido', icon: PlusCircle },
    { id: 'clients', label: 'Clientes', icon: Users },
    { id: 'dishes', label: 'Pratos', icon: UtensilsCrossed },
    { id: 'ingredients', label: 'Ingredientes', icon: Wheat },
    { id: 'history', label: 'Pedidos', icon: History },
    { id: 'financial', label: 'Financeiro', icon: DollarSign },
    { id: 'shopping-list', label: 'Lista de Compras', icon: ShoppingCart },
    { id: 'prep-list', label: 'Produção', icon: ChefHat },
  ];

  const navClass = (view: string) => `
    flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 cursor-pointer
    ${currentView === view 
      ? 'bg-viva-100 text-viva-900 font-medium shadow-sm' 
      : 'text-viva-100 hover:bg-viva-800 hover:text-white'}
  `;

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 z-20 md:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar Content */}
      <aside 
        className={`
          fixed md:static inset-y-0 left-0 z-30 w-64 bg-viva-900 text-white transform transition-transform duration-300 ease-in-out
          ${isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
          flex flex-col h-full shadow-2xl
        `}
      >
        <div className="p-6 flex items-center justify-between">
          <div className="flex items-center gap-2">
             <span className="text-2xl font-serif font-bold text-viva-100">viva bem</span>
          </div>
          <button onClick={() => setIsOpen(false)} className="md:hidden text-viva-100">
            <X />
          </button>
        </div>

        <nav className="flex-1 px-4 py-6 space-y-2 overflow-y-auto custom-scrollbar">
          {menuItems.map((item) => (
            <div 
              key={item.id} 
              onClick={() => {
                onNavigate(item.id as ViewState);
                setIsOpen(false);
              }}
              className={navClass(item.id)}
            >
              <item.icon className="w-5 h-5" />
              <span>{item.label}</span>
            </div>
          ))}
        </nav>

        <div className="p-6 text-xs text-viva-100 opacity-60 text-center">
          &copy; 2024 Viva Bem Marmiteria
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
