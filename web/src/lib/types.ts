/**
 * Shapes returned by the Django REST API (backend/store/serializers.py).
 * Decimal fields come back as strings from DRF.
 */

export interface Category {
  id: number;
  name: string;
  slug: string;
  is_womens: boolean;
  is_published: boolean;
  is_returnable: boolean;
  is_exchangeable: boolean;
  updated_at: string;
}

export interface ProductVariant {
  id: number;
  size: string;
  quantity: number;
  price: string | null;
  weight: string;
  length: string;
  width: string;
  height: string;
}

export interface LinkedProduct {
  id: number;
  name: string;
}

export interface Product {
  id: number;
  name: string;
  category: number;
  category_name: string;
  price: string;
  actual_price: string;
  cost_price?: string;
  description: string;
  image: string | null;
  stock: number;
  sizes: string;
  is_returnable: boolean;
  is_exchangeable: boolean;
  variants: ProductVariant[];
  linked_bottoms: LinkedProduct[];
  linked_shirts: LinkedProduct[];
}

export interface MatchingOutfit {
  id: number;
  shirt: number;
  bottom: number;
  shirt_details: Product;
  bottom_details: Product;
}

export interface CartItem {
  id: number;
  product: number;
  product_details: Product;
  quantity: number;
  size: string;
  total_price: string;
}

export interface Cart {
  id: number;
  items: CartItem[];
  created_at: string;
}
