
import React, { useState, useMemo } from 'react';
import { Ingredient, Unit } from '../types';
import { Plus, Minus, Wheat, Save, Tag, Pencil, X, AlertCircle, Activity, ChevronDown, ChevronUp, Scale, TrendingUp, TrendingDown, Info, Search, Zap, Dumbbell, Droplet, Layers, FileDown } from 'lucide-react';
import DeleteButton from './DeleteButton';

interface IngredientManagerProps {
  ingredients: Ingredient[];
  onAddIngredient: (ingredient: Ingredient) => void;
  onUpdateIngredient: (ingredient: Ingredient) => void;
  onDeleteIngredient: (ingredientId: string) => void;
}

const generateId = () => {
  try {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return crypto.randomUUID();
    }
  } catch (e) {}
  // Fallback robusto para UUID v4
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    var r = Math.random() * 16 | 0, v = c == 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
};

const IngredientManager: React.FC<IngredientManagerProps> = ({ ingredients, onAddIngredient, onUpdateIngredient, onDeleteIngredient }) => {
  const [name, setName] = useState('');
  const [unit, setUnit] = useState<Unit>(Unit.G);
  const [stock, setStock] = useState<string>('');
  const [cookingYield, setCookingYield] = useState<string>(''); 
  const [calories, setCalories] = useState<string>('');
  const [carbs, setCarbs] = useState<string>('');
  const [protein, setProtein] = useState<string>('');
  const [fats, setFats] = useState<string>('');
  const [fiber, setFiber] = useState<string>('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isNutritionExpanded, setIsNutritionExpanded] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const parseLocalizedFloat = (value: string): number => {
    if (!value) return 0;
    let clean = value.replace(/[^\d,.-]/g, '');
    if (!clean) return 0;
    if (clean.includes(',')) clean = clean.replace(/\./g, '').replace(',', '.');
    else if (/^\d{1,3}(\.\d{3})+$/.test(clean)) clean = clean.replace(/\./g, '');
    const parsed = parseFloat(clean);
    return isNaN(parsed) ? 0 : parsed;
  };

  const formatLocalized = (val: number | undefined | null): string => {
    if (val === undefined || val === null) return '';
    return val.toLocaleString('pt-BR', { maximumFractionDigits: 3, useGrouping: false });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const nutritionValues = {
      calories: parseLocalizedFloat(calories),
      carbs: parseLocalizedFloat(carbs),
      protein: parseLocalizedFloat(protein),
      fats: parseLocalizedFloat(fats),
      fiber: parseLocalizedFloat(fiber),
    };

    const hasNutrition = [calories, carbs, protein, fats, fiber].some(v => v.trim() !== '');

    const ingredientData: Ingredient = {
        id: editingId || generateId(),
        name: name.trim(),
        unit,
        stock: parseLocalizedFloat(stock), 
        cookingYield: parseLocalizedFloat(cookingYield) || undefined, 
        nutrition: hasNutrition ? nutritionValues : undefined
    };

    if (editingId) onUpdateIngredient(ingredientData);
    else onAddIngredient(ingredientData);
    resetForm();
  };

  const handleEdit = (ing: Ingredient) => {
    setName(ing.name);
    setUnit(ing.unit);
    setStock(formatLocalized(ing.stock));
    setCookingYield(formatLocalized(ing.cookingYield));
    if (ing.nutrition) {
      setCalories(formatLocalized(ing.nutrition.calories));
      setCarbs(formatLocalized(ing.nutrition.carbs));
      setProtein(formatLocalized(ing.nutrition.protein));
      setFats(formatLocalized(ing.nutrition.fats));
      setFiber(formatLocalized(ing.nutrition.fiber));
      setIsNutritionExpanded(true);
    } else {
      setCalories(''); setCarbs(''); setProtein(''); setFats(''); setFiber('');
      setIsNutritionExpanded(false);
    }
    setEditingId(ing.id);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetForm = () => {
    setName(''); setUnit(Unit.G); setStock(''); setCookingYield('');
    setCalories(''); setCarbs(''); setProtein(''); setFats(''); setFiber('');
    setEditingId(null); setIsNutritionExpanded(false);
  };

  const filteredIngredients = useMemo(() => {
    return ingredients
      .filter(i => i.name.toLowerCase().includes(searchTerm.toLowerCase()))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [ingredients, searchTerm]);

  const exportToCSV = () => {
    const headers = ['Nome', 'Unidade', 'Estoque Atual', 'Calorias (100g)', 'Proteinas (g)', 'Carboidratos (g)', 'Gorduras (g)', 'Fibras (g)'];
    const rows = filteredIngredients.map(i => [
      i.name,
      i.unit,
      i.stock.toString().replace('.', ','),
      (i.nutrition?.calories || 0).toString().replace('.', ','),
      (i.nutrition?.protein || 0).toString().replace('.', ','),
      (i.nutrition?.carbs || 0).toString().replace('.', ','),
      (i.nutrition?.fats || 0).toString().replace('.', ','),
      (i.nutrition?.fiber || 0).toString().replace('.', ',')
    ]);

    const csvContent = "\uFEFF" + [headers, ...rows].map(e => e.join(";")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `estoque_viva_bem_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const NutritionTag = ({ icon: Icon, value, colorClass, label, description }: any) => (
    <div className="group relative inline-flex">
      <span className={`inline-flex items-center gap-1 ${colorClass} border border-current/10 px-1.5 py-0.5 rounded text-[10px] font-bold cursor-help transition-all hover:scale-105`}>
        <Icon size={10} strokeWidth={3} />
        {Math.round(value || 0)}
      </span>
      <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-3 bg-viva-900 text-white text-[11px] rounded-lg shadow-2xl opacity-0 group-hover:opacity-100 pointer-events-none transition-all duration-200 z-50 translate-y-2 group-hover:translate-y-0 border border-white/20">
        <div className="font-black border-b border-white/20 pb-1.5 mb-2 flex justify-between uppercase tracking-tight">
          <span>{label}</span>
          <span className="text-viva-100">{(value ?? 0).toLocaleString('pt-BR')} {label === 'Calorias' ? 'kcal' : 'g'}</span>
        </div>
        <p className="opacity-90 leading-snug font-medium">{description}</p>
        <div className="mt-2 pt-1.5 border-t border-white/10 text-[9px] opacity-60 italic text-right">Valores por 100g/ml</div>
        <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-viva-900"></div>
      </div>
    </div>
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-serif font-bold text-viva-900 flex items-center gap-2">
            <Wheat className="w-8 h-8" />
            Gerenciar Ingredientes
          </h2>
          <p className="text-gray-600 mt-1">Controle o estoque e valores nutricionais dos seus insumos.</p>
        </div>
        <button 
          onClick={exportToCSV}
          disabled={filteredIngredients.length === 0}
          className="flex items-center gap-2 bg-white border border-viva-900 text-viva-900 px-4 py-2 rounded-xl font-bold hover:bg-viva-50 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <FileDown size={18} />
          Exportar Planilha
        </button>
      </div>

      <div className="grid lg:grid-cols-2 gap-8">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-stone-200 h-fit order-2 lg:order-1">
          <h3 className="font-bold text-xl text-black mb-6 flex items-center gap-2 justify-between">
            <span className="flex items-center gap-2">
              {editingId ? <Pencil className="w-5 h-5 text-yellow-600" /> : <Plus className="w-5 h-5 text-viva-500" />}
              {editingId ? 'Editar Insumo' : 'Novo Insumo'}
            </span>
          </h3>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">Nome do Insumo <span className="text-red-500">*</span></label>
                <input
                  type="text" required value={name} onChange={e => setName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-lg border border-stone-300 bg-white text-black placeholder:text-stone-400 focus:ring-4 focus:ring-viva-900/10 focus:border-viva-900 outline-none transition-all duration-200"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Unidade</label>
                  <select
                    value={unit} onChange={e => setUnit(e.target.value as Unit)}
                    className="w-full px-4 py-2.5 rounded-lg border border-stone-300 bg-white text-black focus:ring-4 focus:ring-viva-900/10 focus:border-viva-900 outline-none transition-all duration-200"
                  >
                    {Object.values(Unit).map(u => <option key={u} value={u}>{u.toUpperCase()}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-1">Saldo em Estoque</label>
                  <input
                    type="text" inputMode="decimal" value={stock} onChange={e => setStock(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-lg border border-stone-300 bg-white text-black placeholder:text-stone-400 focus:ring-4 focus:ring-viva-900/10 focus:border-viva-900 outline-none transition-all duration-200"
                  />
                </div>
              </div>
            </div>

            <div className="border border-stone-200 rounded-lg overflow-hidden">
               <button
                 type="button" onClick={() => setIsNutritionExpanded(!isNutritionExpanded)}
                 className="w-full flex items-center justify-between p-3 bg-stone-50 hover:bg-stone-100 transition-colors"
               >
                 <div className="flex items-center gap-2 text-xs font-bold text-gray-700 uppercase tracking-widest">
                    <Activity size={16} className="text-viva-700" /> Informações Nutricionais (100g)
                 </div>
                 {isNutritionExpanded ? <ChevronUp size={16}/> : <ChevronDown size={16}/>}
               </button>

               {isNutritionExpanded && (
                 <div className="p-4 bg-white border-t border-stone-100 space-y-4">
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                        <div className="col-span-2 sm:col-span-1">
                          <label className="block text-[10px] font-bold text-gray-400 mb-1 uppercase">Calorias (kcal)</label>
                          <input type="text" value={calories} onChange={e => setCalories(e.target.value)} className="w-full px-3 py-1.5 rounded-lg border border-stone-200 bg-white text-black focus:ring-4 focus:ring-viva-900/10 focus:border-viva-900 outline-none transition-all duration-200 text-sm" />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-gray-400 mb-1 uppercase">Proteínas (g)</label>
                          <input type="text" value={protein} onChange={e => setProtein(e.target.value)} className="w-full px-3 py-1.5 rounded-lg border border-stone-200 bg-white text-black focus:ring-4 focus:ring-viva-900/10 focus:border-viva-900 outline-none transition-all duration-200 text-sm" />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-gray-400 mb-1 uppercase">Carboidratos (g)</label>
                          <input type="text" value={carbs} onChange={e => setCarbs(e.target.value)} className="w-full px-3 py-1.5 rounded-lg border border-stone-200 bg-white text-black focus:ring-4 focus:ring-viva-900/10 focus:border-viva-900 outline-none transition-all duration-200 text-sm" />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-gray-400 mb-1 uppercase">Gorduras (g)</label>
                          <input type="text" value={fats} onChange={e => setFats(e.target.value)} className="w-full px-3 py-1.5 rounded-lg border border-stone-200 bg-white text-black focus:ring-4 focus:ring-viva-900/10 focus:border-viva-900 outline-none transition-all duration-200 text-sm" />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold text-gray-400 mb-1 uppercase">Fibras (g)</label>
                          <input type="text" value={fiber} onChange={e => setFiber(e.target.value)} className="w-full px-3 py-1.5 rounded-lg border border-stone-200 bg-white text-black focus:ring-4 focus:ring-viva-900/10 focus:border-viva-900 outline-none transition-all duration-200 text-sm" />
                        </div>
                    </div>
                 </div>
               )}
            </div>

            <button
              type="submit" disabled={!name}
              className={`w-full py-4 rounded-xl font-bold text-lg shadow-lg active:scale-95 transition-all ${!name ? 'bg-gray-200 text-gray-400' : 'bg-viva-900 text-white hover:bg-viva-800'}`}
            >
              {editingId ? 'Salvar Edição' : 'Cadastrar Insumo'}
            </button>
          </form>
        </div>

        <div className="space-y-4 order-1 lg:order-2">
          <div className="relative">
            <input 
              type="text" placeholder="Pesquisar insumo..." value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="w-full pl-11 pr-4 py-3 rounded-xl border border-stone-300 bg-white text-black placeholder:text-stone-400 focus:ring-4 focus:ring-viva-900/10 focus:border-viva-900 outline-none transition-all duration-200 text-sm shadow-sm"
            />
            <Search className="absolute left-4 top-3.5 text-stone-400 w-4.5 h-4.5" />
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-stone-200 overflow-hidden">
             <div className="max-h-[600px] overflow-y-auto custom-scrollbar">
               {filteredIngredients.length === 0 ? (
                 <div className="p-20 text-center text-gray-400">Sem resultados</div>
               ) : (
               <table className="w-full text-left border-collapse">
                 <thead className="bg-viva-50">
                   <tr>
                     <th className="px-5 py-3 text-[10px] font-bold text-gray-500 uppercase">Insumo</th>
                     <th className="px-5 py-3 text-[10px] font-bold text-gray-500 uppercase text-right">Saldo</th>
                     <th className="px-5 py-3 text-[10px] font-bold text-gray-500 uppercase text-right">Ação</th>
                   </tr>
                 </thead>
                 <tbody className="divide-y divide-stone-100">
                   {filteredIngredients.map(ing => (
                     <tr key={ing.id} className="hover:bg-stone-50">
                       <td className="px-5 py-4">
                         <div className="flex flex-col gap-1.5">
                           <span className="font-bold text-black text-sm flex items-center gap-2"><Tag size={12} className="text-viva-600"/> {ing.name}</span>
                           {ing.nutrition ? (
                               <div className="flex flex-wrap gap-1">
                                 <NutritionTag icon={Zap} value={ing.nutrition.calories} colorClass="bg-orange-50 text-orange-700" label="Calorias" description="Valor energético para 100g." />
                                 <NutritionTag icon={Dumbbell} value={ing.nutrition.protein} colorClass="bg-red-50 text-red-700" label="Proteínas" description="Essencial para o reparo muscular." />
                                 <NutritionTag icon={Wheat} value={ing.nutrition.carbs} colorClass="bg-blue-50 text-blue-700" label="Carboidratos" description="Fonte primária de energia." />
                                 <NutritionTag icon={Droplet} value={ing.nutrition.fats} colorClass="bg-yellow-50 text-yellow-700" label="Gorduras" description="Energia reserva e absorção de vitaminas." />
                                 <NutritionTag icon={Layers} value={ing.nutrition.fiber} colorClass="bg-green-50 text-green-700" label="Fibras" description="Ajuda na digestão e saciedade." />
                               </div>
                           ) : <span className="text-[10px] text-gray-300 italic">Sem nutrição</span>}
                         </div>
                       </td>
                       <td className="px-5 py-4 text-right">
                         <span className="font-mono font-bold text-sm text-black">{(ing.stock ?? 0).toLocaleString('pt-BR')}</span>
                         <span className="text-[10px] text-gray-400 font-bold uppercase ml-1">{ing.unit}</span>
                       </td>
                       <td className="px-5 py-4 text-right">
                         <div className="flex justify-end gap-1">
                           <button onClick={() => handleEdit(ing)} className="text-gray-400 hover:text-yellow-600 p-2"><Pencil size={16}/></button>
                           <DeleteButton onDelete={() => onDeleteIngredient(ing.id)} />
                         </div>
                       </td>
                     </tr>
                   ))}
                 </tbody>
               </table>
               )}
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default IngredientManager;
