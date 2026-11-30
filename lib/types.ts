export const BEER_SELECTION_PRODUCT_NAMES = ['Picona', 'Michelada', 'Miche Pincho'] as const;
export const BEER_OPTIONS = ['Gallo', 'Tecate', 'Corona'] as const;

export function requiresBeerSelection(productName: string): boolean {
  return BEER_SELECTION_PRODUCT_NAMES.some((name) => name === productName);
}

export interface ProductOption {
  id: string;
  name: string;
  price: number;
}

export interface ProductTopping {
  id: string;
  name: string;
  price: number;
}

export interface ProductSyrup {
  id: string;
  name: string;
  price: number;
}

export interface Product {
  id: string;
  name: string;
  description: string | null;
  price: number;
  imageUrl: string;
  categoryId: string;
  options: ProductOption[];
  toppings: ProductTopping[];
  syrups: ProductSyrup[];
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  order: number;
  products: Product[];
}

export interface CartItem {
  id: string; // unique cart item id (e.g. `${product.id}-${options}`)
  product: Product;
  quantity: number;
  selectedOption?: string;
  selectedOptionPrice?: number;
  selectedToppings?: string[];
  selectedSyrup?: string;
  unitPrice: number;
  subtotal: number;
}

export type OrderType = 'PICKUP' | 'DELIVERY' | 'DINE_IN';
export type OrderStatus = 'PENDING' | 'PREPARING' | 'READY' | 'DELIVERED' | 'NOT_PICKED_UP';

export interface OrderItem {
  id: string;
  productName: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
  selectedOption: string | null;
  selectedToppings: string | null;
  selectedSyrup: string | null;
}

export interface Order {
  id: string;
  orderNumber: number;
  orderType: OrderType;
  status: OrderStatus;
  total: number;
  customerName: string;
  pickupTime: string | null;
  pickupMarginEnd: string | null;
  deliveryAddress: string | null;
  googleMapsUrl: string | null;
  latitude: number | null;
  longitude: number | null;
  tableNumber: string | null;
  notes: string | null;
  isManual: boolean;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
}
