export type ProductCategory =
  | 'Торттор'
  | 'Булочкалар'
  | 'Пирогдор'
  | 'Кекстер'
  | 'Боорсок'
  | 'Пирожныйлар'
  | 'Макаронс'
  | 'Шоколад'
  | 'Башка';

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  price: number;
  weight: string;
  description: string;
  image?: string;
  tag?: string;
  inStock: boolean;
  createdAt: string;
}

export interface PaymentSettings {
  phoneNumber: string;
  recipientName: string;
  bankNames: string;
  qrNote: string;
  customQrImage?: string;
  smsPhone?: string;
  smsAutoEnabled?: boolean;
}

export type PaymentMethod = 'qr' | 'phone';

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface OrderItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
}

export interface Order {
  id: string;
  orderNumber: number;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  deliveryType: 'delivery' | 'pickup';
  paymentMethod: PaymentMethod;
  comment?: string;
  items: OrderItem[];
  totalAmount: number;
  status: 'pending' | 'paid' | 'preparing' | 'completed';
  smsStatus?: 'sent_gateway' | 'ready_device' | 'disabled';
  smsMessage?: string;
  smsTargetPhone?: string;
  createdAt: string;
}

export interface StoreData {
  catalogVersion?: number;
  products: Product[];
  paymentSettings: PaymentSettings;
  orders: Order[];
}
