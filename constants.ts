
import { Dish, Ingredient, Order, Unit } from './types';

export const INITIAL_INGREDIENTS: Ingredient[] = [
  { 
    id: '11111111-1111-4111-a111-111111111111', 
    name: 'Arroz Integral (Cozido)', 
    unit: Unit.G, 
    stock: 5000,
    nutrition: { calories: 124, carbs: 25.8, protein: 2.6, fats: 1.0, fiber: 2.7 } 
  },
  { 
    id: '22222222-2222-4222-a222-222222222222', 
    name: 'Arroz Branco (Cozido)', 
    unit: Unit.G, 
    stock: 5000,
    nutrition: { calories: 128, carbs: 28.1, protein: 2.5, fats: 0.2, fiber: 1.6 } 
  },
  { 
    id: '33333333-3333-4333-a333-333333333333', 
    name: 'Feijão Preto (Cozido)', 
    unit: Unit.G, 
    stock: 3000,
    nutrition: { calories: 77, carbs: 14.0, protein: 4.5, fats: 0.5, fiber: 8.4 } 
  },
  { 
    id: '44444444-4444-4444-a444-444444444444', 
    name: 'Feijão Carioca (Cozido)', 
    unit: Unit.G, 
    stock: 3000,
    nutrition: { calories: 76, carbs: 13.6, protein: 4.8, fats: 0.5, fiber: 8.5 } 
  },
  { 
    id: '55555555-5555-4555-a555-555555555555', 
    name: 'Batata Doce (Cozida)', 
    unit: Unit.G, 
    stock: 4000,
    nutrition: { calories: 77, carbs: 18.4, protein: 0.6, fats: 0.1, fiber: 2.2 } 
  },
  { 
    id: '66666666-6666-4666-a666-666666666666', 
    name: 'Batata Inglesa (Cozida)', 
    unit: Unit.G, 
    stock: 3000,
    nutrition: { calories: 52, carbs: 11.9, protein: 1.2, fats: 0, fiber: 1.3 } 
  }
];

export const DISHES: Dish[] = [
  {
    id: 'd1111111-1111-4111-b111-111111111111',
    name: 'Fit Frango',
    description: 'Arroz integral, feijão preto e frango grelhado',
    price: 18.00,
    cost: 8.50,
    ingredients: [
      { ingredientId: '11111111-1111-4111-a111-111111111111', quantity: 150 },
      { ingredientId: '33333333-3333-4333-a333-333333333333', quantity: 100 }
    ]
  }
];

export const INITIAL_ORDERS: Order[] = [];
