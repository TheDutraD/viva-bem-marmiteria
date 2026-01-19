
import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Dish, DishIngredient, Ingredient, Unit } from '../types';
import { Plus, Trash2, UtensilsCrossed, Save, Pencil, X as CloseIcon, Calculator, TrendingUp, Layers, List, Scale, Leaf, Search, Activity, AlertCircle, AlertTriangle, Zap, Dumbbell, Droplet, Wheat, FileDown } from 'lucide-react';
import ConfirmModal from './ConfirmModal';

interface DishManagerProps {
  dishes: Dish[];
  ingredients: Ingredient[];
  onAddDish: (dish: Dish) => void;
  onUpdateDish: (dish: Dish) => void;
  onDeleteDish: (dishId: string) => void;
  dishToEdit: Dish | null;
  onCancelEdit: () => void;
}

const DishManager: React.FC<DishManagerProps> = ({ dishes, ingredients, onAddDish, onUpdateDish, onDeleteDish, dishToEdit, onCancelEdit }) => {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState(''); 
  const [cost, setCost] = useState('');
  const [quantity, setQuantity] = useState('');
  
  const [selectedIngredientId, setSelectedIngredientId] = useState('');
  const [currentIngredients, setCurrentIngredients] = useState<DishIngredient[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  const [dishToDelete, setDishToDelete] = useState<Dish | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [ingredientSearchTerm, setIngredientSearchTerm] = useState('');
  const [dishSearchTerm, setDishSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'name' | 'price_high' | 'price_low'>('newest');

  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const parseLocalizedFloat = (value: string): number => {
    if (!value) return 0;
    let clean = value.replace(/[^\d,.-]/g, '');
    if (!clean) return 0;
    if (clean.includes(',')) {
       clean = clean.replace(/\./g, '').replace(',', '.');
    } else if (/^\d{1,3}(\.\d{3})+$/.test(clean)) {
        clean = clean.replace(/\./g, '');
    }
    const parsed = parseFloat(clean);
    return isNaN(parsed) ? 0 : parsed;
  };

  const formatLocalized = (val: number | undefined | null): string => {
    if (val === undefined || val === null) return '';
    return val.toLocaleString('pt-BR', { maximumFractionDigits: 2, minimumFractionDigits: 2, useGrouping: false });
  };

  const loadDishIntoForm = (d: Dish) => {
    setName(d.name);
    setDescription(d.description);
    setPrice(formatLocalized(d.price));
    setCost(formatLocalized(d.cost));
    setCurrentIngredients([...d.ingredients]);
    setEditingId(d.id);
    setFormError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    if (dishToEdit) loadDishIntoForm(dishToEdit);
  }, [dishToEdit]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const processedDishes = useMemo(() => {
    let result = dishes.filter(dish => 
      dish.name.toLowerCase().includes(dishSearchTerm.toLowerCase()) ||
      dish.description.toLowerCase().includes(dishSearchTerm.toLowerCase())
    );
    result = [...result].sort((a, b) => {
      switch (sortBy) {
        case 'name': return a.name.localeCompare(b.name);
        case 'price_high': return b.price - a.price;
        case 'price_low': return a.price - b.price;
        case 'newest': default: return 0;
      }
    });
    return sortBy === 'newest' ? result.reverse() : result;
  }, [dishes, dishSearchTerm, sortBy]);

  const filteredIngredientsList = useMemo(() => {
    return ingredients
      .filter(i => i.name.toLowerCase().includes(ingredientSearchTerm.toLowerCase()))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [ingredients, ingredientSearchTerm]);

  const handleReset = () => {
    setName('');
    setDescription('');
    setPrice('');
    setCost('');
    setCurrentIngredients([]);
    setEditingId(null);
    setSelectedIngredientId('');
    setIngredientSearchTerm('');
    setQuantity('');
    setFormError(null);
    onCancelEdit();
  };

  const handleSelectIngredient = (ingredient: Ingredient) => {
    setSelectedIngredientId(ingredient.id);
    setIngredientSearchTerm('');
    setIsDropdownOpen(false);
    setFormError(null);
  };

  const handleClearSelection = () => {
    setSelectedIngredientId('');
    setIngredientSearchTerm('');
    setTimeout(() => searchInputRef.current?.focus(), 0);
  };

  const handleAddIngredient = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    
    let targetId = selectedIngredientId;
    if (!targetId && ingredientSearchTerm.trim()) {
      const match = ingredients.find(i => i.name.toLowerCase() === ingredientSearchTerm.trim().toLowerCase());
      if (match) targetId = match.id;
      else if (filteredIngredientsList.length === 1) targetId = filteredIngredientsList[0].id;
    }

    const qty = parseLocalizedFloat(quantity);

    if (!targetId) {
      setFormError('Selecione um ingrediente da lista.');
      return;
    }
    if (qty <= 0) {
      setFormError('Informe uma quantidade válida.');
      return;
    }

    setFormError(null);
    const existing = currentIngredients.find(i => i.ingredientId === targetId);
    if (existing) {
      setCurrentIngredients(currentIngredients.map(i => 
        i.ingredientId === targetId ? { ...i, quantity: i.quantity + qty } : i
      ));
    } else {
      setCurrentIngredients([...currentIngredients, { ingredientId: targetId, quantity: qty }]);
    }
    setQuantity('');
    handleClearSelection();
  };

  const calculateNutrition = (dishIngs: DishIngredient[]) => {
    const total = { calories: 0, carbs: 0, protein: 0, fats: 0, fiber: 0 };
    dishIngs.forEach(item => {
      const ing = ingredients.find(i => i.id === item.ingredientId);
      if (!ing || !ing.nutrition) return;
      let multiplier = 0;
      switch (ing.unit) {
        case Unit.G: case Unit.ML: multiplier = item.quantity / 100; break;
        case Unit.KG: case Unit.L: multiplier = item.quantity * 10; break;
        default: multiplier = item.quantity;
      }
      total.calories += (ing.nutrition.calories || 0) * multiplier;
      total.carbs += (ing.nutrition.carbs || 0) * multiplier;
      total.protein += (ing.nutrition.protein || 0) * multiplier;
      total.fats += (ing.nutrition.fats || 0) * multiplier;
      total.fiber += (ing.nutrition.fiber || 0) * multiplier;
    });
    return total;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { setFormError('O nome do prato é obrigatório.'); return; }
    if (currentIngredients.length === 0) { setFormError('Adicione pelo menos um ingrediente.'); return; }

    const dishData = {
      name,
      description,
      price: parseLocalizedFloat(price),
      cost: parseLocalizedFloat(cost),
      ingredients: currentIngredients
    };

    if (editingId) onUpdateDish({ id: editingId, ...dishData });
    else onAddDish({ id: '', ...dishData });
    handleReset();
  };

  const exportToCSV = () => {
    const headers = ['Nome', 'Descricao', 'Preco Venda', 'Custo Producao', 'Lucro', 'Margem (%)'];
    const rows = processedDishes.map(d => {
      const profit = d.price - d.cost;
      const margin = d.price > 0 ? (profit / d.price) * 100 : 0;
      return [
        d.name,
        d.description,
        d.price.toFixed(2).replace('.', ','),
        d.cost.toFixed(2).replace('.', ','),
        profit.toFixed(2).replace('.', ','),
        margin.toFixed(1).replace('.', ',')
      ];
    });

    const csvContent = "\uFEFF" + [headers, ...rows].map(e => e.join(";")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `cardapio_viva_bem_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const numPrice = parseLocalizedFloat(price);
  const numCost = parseLocalizedFloat(cost);
  const formProfit = numPrice - numCost;
  const formMargin = numPrice > 0 ? (formProfit / numPrice) * 100 : 0;
  const selectedIng = ingredients.find(i => i.id === selectedIngredientId);

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-serif font-bold text-viva-900 flex items-center gap-2">
            <UtensilsCrossed className="w-8 h-8" />
            Gerenciar Pratos
          </h2>
          <p className="text-gray-600 mt-1">Crie receitas e calcule custos e valores nutricionais automaticamente.</p>
        </div>
        <button 
          onClick={exportToCSV}
          disabled={processedDishes.length === 0}
          className="flex items-center gap-2 bg-white border border-viva-900 text-viva-900 px-4 py-2 rounded-xl font-bold hover:bg-viva-50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <FileDown size={18} />
          Exportar Planilha
        </button>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-stone-200 order-2 lg:order-1 h-fit">
          <div className="flex justify-between items-center mb-6">
            <h3 className="font-bold text-xl text-viva-900 flex items-center gap-2">
              {editingId ? <Pencil className="w-5 h-5 text-yellow-600" /> : <Plus className="w-5 h-5 text-viva-500" />}
              {editingId ? 'Editar Prato' : 'Novo Prato'}
            </h3>
            {editingId && (
              <button onClick={handleReset} className="text-sm text-red-500 hover:underline flex items-center gap-1">
                <CloseIcon size={14} /> Cancelar
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">Nome <span className="text-red-500">*</span></label>
                <input
                  type="text" required value={name} onChange={e => setName(e.target.value)}
                  placeholder="Ex: Frango com Batata Doce"
                  className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-4 focus:ring-viva-900/10 focus:border-viva-900 outline-none transition-all bg-white text-black"
                />
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">Descrição</label>
                <input
                  type="text" value={description} onChange={e => setDescription(e.target.value)}
                  placeholder="Ex: Refeição leve e nutritiva"
                  className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-4 focus:ring-viva-900/10 focus:border-viva-900 outline-none transition-all bg-white text-black"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Venda (R$)</label>
                  <input
                    type="text" inputMode="decimal" value={price} onChange={e => setPrice(e.target.value)}
                    placeholder="0,00"
                    className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-4 focus:ring-viva-900/10 focus:border-viva-900 outline-none transition-all bg-white text-black"
                  />
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Custo (R$)</label>
                  <input
                    type="text" inputMode="decimal" value={cost} onChange={e => setCost(e.target.value)}
                    placeholder="0,00"
                    className="w-full px-4 py-2 rounded-lg border border-gray-300 focus:ring-4 focus:ring-viva-900/10 focus:border-viva-900 outline-none transition-all bg-white text-black"
                  />
                </div>
              </div>

              {numPrice > 0 && (
                <div className="bg-viva-50 p-3 rounded-lg border border-viva-100 flex justify-between items-center text-sm">
                  <span className="text-viva-800 font-medium flex items-center gap-2"><Calculator size={16}/> Lucro: <span className="font-bold text-black">R$ {formProfit.toFixed(2)}</span></span>
                  <span className="bg-white px-2 py-0.5 rounded border border-viva-200 text-viva-900 font-bold">{formMargin.toFixed(1)}% margem</span>
                </div>
              )}
            </div>

            <div className="bg-stone-50 p-5 rounded-xl border border-stone-200">
              <label className="block text-sm font-bold text-gray-700 mb-3 flex items-center gap-2">
                <Scale size={16} /> Composição da Marmita <span className="text-red-500">*</span>
              </label>
              
              <div className="flex gap-2 mb-4 relative" ref={dropdownRef}>
                <div className="flex-1">
                  {!selectedIngredientId ? (
                    <div className="relative">
                      <input
                        ref={searchInputRef} type="text" value={ingredientSearchTerm}
                        onChange={e => { setIngredientSearchTerm(e.target.value); setIsDropdownOpen(true); }}
                        onFocus={() => setIsDropdownOpen(true)}
                        placeholder="Buscar ingrediente..."
                        className="w-full pl-9 pr-4 py-2.5 rounded-lg border border-stone-300 bg-white text-black placeholder:text-stone-400 focus:ring-4 focus:ring-viva-900/10 focus:border-viva-900 outline-none transition-all duration-200 text-sm"
                      />
                      <Search className="absolute left-3 top-3 text-stone-400 w-4 h-4" />
                    </div>
                  ) : (
                    <div className="flex items-center justify-between w-full px-3 py-2.5 rounded-lg border border-viva-200 bg-viva-100 text-black text-sm font-bold animate-in zoom-in-95">
                       <span>{selectedIng?.name} ({selectedIng?.unit})</span>
                       <button type="button" onClick={handleClearSelection} className="hover:text-red-500"><CloseIcon size={16}/></button>
                    </div>
                  )}

                  {isDropdownOpen && !selectedIngredientId && (
                    <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-xl max-h-48 overflow-y-auto">
                      {filteredIngredientsList.length === 0 ? (
                        <div className="p-3 text-center text-gray-400 text-xs">Nenhum ingrediente encontrado</div>
                      ) : (
                        filteredIngredientsList.map(i => (
                          <button
                            key={i.id} type="button" onClick={() => handleSelectIngredient(i)}
                            className="w-full text-left px-4 py-2 text-sm hover:bg-viva-50 transition-colors border-b last:border-0 text-black font-medium"
                          >
                            {i.name} <span className="text-gray-400 text-xs font-normal">({i.unit})</span>
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>

                <div className="w-24">
                  <input
                    type="text" inputMode="decimal" value={quantity} onChange={e => setQuantity(e.target.value)}
                    placeholder="Qtd."
                    className="w-full px-3 py-2.5 rounded-lg border border-stone-300 bg-white text-black placeholder:text-stone-400 focus:ring-4 focus:ring-viva-900/10 focus:border-viva-900 outline-none transition-all duration-200 text-sm"
                  />
                </div>

                <button
                  type="button" onClick={handleAddIngredient}
                  className="bg-viva-900 text-white p-2.5 rounded-lg hover:bg-viva-800 transition-all shadow-md active:scale-95"
                >
                  <Plus size={20} />
                </button>
              </div>

              <div className="bg-white rounded-lg border border-stone-200 divide-y divide-stone-100 max-h-48 overflow-y-auto custom-scrollbar">
                {currentIngredients.length === 0 ? (
                  <p className="p-8 text-center text-gray-400 text-xs italic">Nenhum ingrediente adicionado à receita.</p>
                ) : (
                  currentIngredients.map((item, idx) => {
                    const ing = ingredients.find(i => i.id === item.ingredientId);
                    return (
                      <div key={idx} className="p-3 flex justify-between items-center group">
                        <div className="flex flex-col">
                          <span className="text-sm font-bold text-black">{ing?.name}</span>
                          <span className="text-[10px] text-gray-400 uppercase font-bold">{ing?.unit}</span>
                        </div>
                        <div className="flex items-center gap-4">
                          <span className="font-mono font-bold text-viva-900">{item.quantity}</span>
                          <button type="button" onClick={() => setCurrentIngredients(currentIngredients.filter(i => i.ingredientId !== item.ingredientId))} className="text-red-300 hover:text-red-500 transition-colors"><Trash2 size={16}/></button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {formError && (
               <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-2 rounded-lg text-sm flex items-center gap-2">
                  <AlertCircle size={16}/> {formError}
               </div>
            )}

            <button
              type="submit"
              className="w-full py-4 rounded-xl font-bold text-lg flex items-center justify-center gap-2 bg-viva-900 text-white hover:bg-viva-800 transition-all shadow-lg active:scale-95"
            >
              <Save size={20} />
              {editingId ? 'Atualizar Prato' : 'Salvar Prato'}
            </button>
          </form>
        </div>

        <div className="space-y-4 order-1 lg:order-2">
          <div className="flex flex-col md:flex-row gap-2">
            <div className="relative flex-1">
              <input
                type="text" placeholder="Buscar prato..." value={dishSearchTerm}
                onChange={e => setDishSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-stone-300 bg-white text-black placeholder:text-stone-400 focus:ring-4 focus:ring-viva-900/10 focus:border-viva-900 outline-none transition-all duration-200 text-sm"
              />
              <Search className="absolute left-3 top-3 text-stone-400 w-4 h-4" />
            </div>
            <select
              value={sortBy} onChange={e => setSortBy(e.target.value as any)}
              className="px-4 py-2.5 rounded-lg border border-stone-300 bg-white text-black text-sm focus:ring-4 focus:ring-viva-900/10 focus:border-viva-900 outline-none transition-all"
            >
              <option value="newest">Mais recentes</option>
              <option value="name">Nome (A-Z)</option>
              <option value="price_high">Maior Preço</option>
              <option value="price_low">Menor Preço</option>
            </select>
          </div>

          <div className="grid gap-4 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
            {processedDishes.map(d => {
              const nutrition = calculateNutrition(d.ingredients);
              return (
                <div key={d.id} className="bg-white p-5 rounded-xl shadow-sm border border-stone-200 hover:border-viva-500 transition-all group">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <h4 className="font-bold text-lg text-black">{d.name}</h4>
                      <p className="text-xs text-gray-500 line-clamp-1">{d.description}</p>
                    </div>
                    <div className="text-right">
                      <span className="text-xs text-gray-400 font-bold uppercase block">Venda</span>
                      <span className="font-bold text-viva-900">R$ {d.price.toFixed(2)}</span>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-4">
                     <div className="bg-orange-50 px-2 py-1.5 rounded flex items-center gap-2 border border-orange-100">
                        <Zap size={12} className="text-orange-600" />
                        <span className="text-[10px] font-bold text-orange-900">{Math.round(nutrition.calories)} kcal</span>
                     </div>
                     <div className="bg-red-50 px-2 py-1.5 rounded flex items-center gap-2 border border-red-100">
                        <Dumbbell size={12} className="text-red-600" />
                        <span className="text-[10px] font-bold text-red-900">{Math.round(nutrition.protein)}g Prot.</span>
                     </div>
                     <div className="bg-blue-50 px-2 py-1.5 rounded flex items-center gap-2 border border-blue-100">
                        <Wheat size={12} className="text-blue-600" />
                        <span className="text-[10px] font-bold text-blue-900">{Math.round(nutrition.carbs)}g Carb.</span>
                     </div>
                     <div className="bg-yellow-50 px-2 py-1.5 rounded flex items-center gap-2 border border-yellow-100">
                        <Droplet size={12} className="text-yellow-600" />
                        <span className="text-[10px] font-bold text-yellow-900">{Math.round(nutrition.fats)}g Gord.</span>
                     </div>
                     <div className="bg-green-50 px-2 py-1.5 rounded flex items-center gap-2 border border-green-100">
                        <Layers size={12} className="text-green-600" />
                        <span className="text-[10px] font-bold text-green-900">{Math.round(nutrition.fiber)}g Fibr.</span>
                     </div>
                  </div>

                  <div className="flex gap-2 border-t pt-3">
                    <button onClick={() => loadDishIntoForm(d)} className="text-yellow-700 bg-yellow-50 px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 hover:bg-yellow-100 transition-colors"><Pencil size={14}/> Editar</button>
                    <button onClick={() => setDishToDelete(d)} className="text-red-600 bg-red-50 px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 hover:bg-red-100 transition-colors"><Trash2 size={14}/> Excluir</button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <ConfirmModal
        isOpen={!!dishToDelete}
        title="Excluir Prato"
        message={`Deseja realmente excluir "${dishToDelete?.name}"? Isso não afetará pedidos já realizados.`}
        onConfirm={() => { if(dishToDelete) onDeleteDish(dishToDelete.id); setDishToDelete(null); }}
        onCancel={() => setDishToDelete(null)}
      />
    </div>
  );
};

export default DishManager;
