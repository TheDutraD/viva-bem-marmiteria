
export enum Unit {
  KG = 'kg',
  G = 'g',
  UN = 'un',
  L = 'l',
  ML = 'ml',
  MACO = 'maço'
}

export interface NutritionalInfo {
  calories: number; // kcal
  carbs: number;    // g
  protein: number;  // g
  fats: number;     // g
  fiber: number;    // g
}

export interface Client {
  id: string;
  name: string;
  phone: string;
  street: string;
  number: string;
  neighborhood: string;
  city: string;
  complement?: string;
  createdAt: string;
}

export interface Ingredient {
  id: string;
  name: string;
  unit: Unit;
  stock: number;
  cookingYield?: number;
  nutrition?: NutritionalInfo;
}

export interface DishIngredient {
  ingredientId: string;
  quantity: number;
}

export interface Dish {
  id: string;
  name: string;
  description: string;
  price: number;
  cost: number;
  ingredients: DishIngredient[];
}

export interface OrderItem {
  dishId: string;
  quantity: number;
}

export interface Order {
  id: string;
  clientId?: string; // Vínculo com cadastro de cliente
  customerName: string; // Mantido para compatibilidade e exibição rápida
  createdAt: string;
  status: 'pending' | 'completed' | 'canceled';
  items: OrderItem[];
  totalPrice: number;
  observations?: string;
}

export type ViewState = 'dashboard' | 'new-order' | 'history' | 'shopping-list' | 'prep-list' | 'order-details' | 'dishes' | 'ingredients' | 'financial' | 'clients';
