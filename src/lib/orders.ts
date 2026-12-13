import type { CartItem, DeliveryOption } from '@/contexts/CartContext';
import { apiRequest } from '@/lib/api';

interface CreateOrderParams {
  customerName: string;
  phoneNumber: string;
  email?: string;
  addressText: string;
  paymentMethod: 'MPESA' | 'PAYSTACK_CARD' | 'COD';
  notes?: string;
  items: CartItem[];
  deliveryOption: DeliveryOption;
}

interface Order {
  id: string;
  order_reference: string;
  customer_name: string;
  phone_number: string;
  email: string | null;
  address_text: string;
  total_amount: number;
  payment_method: string;
  payment_status: string;
  order_status: string;
  notes: string | null;
  created_at: string;
}

export async function createOrder(params: CreateOrderParams): Promise<{ order: Order | null; error: Error | null }> {
  try {
    const data = await apiRequest<{ order: Order }>('/api/orders', {
      method: 'POST',
      body: JSON.stringify({
        ...params,
        items: params.items.map(({ product, quantity }) => ({ productId: product.id, quantity })),
      }),
    });
    return { order: data.order, error: null };
  } catch (error) {
    return { order: null, error: error as Error };
  }
}

export async function initiatePayment(orderId: string, _amount: number, phoneNumber: string, customerName: string): Promise<{ success: boolean; error: string | null }> {
  try {
    await apiRequest('/api/payments/mpesa/initiate', { method: 'POST', body: JSON.stringify({ orderId, phoneNumber, customerName }) });
    return { success: true, error: null };
  } catch (error) {
    return { success: false, error: (error as Error).message };
  }
}

export async function initiatePaystackCardPayment(orderId: string): Promise<{ authorizationUrl: string | null; error: string | null }> {
  try {
    const data = await apiRequest<{ authorizationUrl: string }>('/api/payments/paystack/initiate', { method: 'POST', body: JSON.stringify({ orderId }) });
    return { authorizationUrl: data.authorizationUrl, error: null };
  } catch (error) {
    return { authorizationUrl: null, error: (error as Error).message };
  }
}

export async function verifyPaystackCardPayment(reference: string): Promise<{ success: boolean; error: string | null; orderReference: string | null }> {
  try {
    const data = await apiRequest<{ success: boolean; orderReference: string }>('/api/payments/paystack/verify', { method: 'POST', body: JSON.stringify({ reference }) });
    return { success: data.success, error: null, orderReference: data.orderReference };
  } catch (error) {
    return { success: false, error: (error as Error).message, orderReference: null };
  }
}

export async function getOrderStatus(orderId: string): Promise<{ paymentStatus: string; orderStatus: string } | null> {
  try { return await apiRequest(`/api/orders/status/${encodeURIComponent(orderId)}`); }
  catch (error) { console.error('Get order status error:', error); return null; }
}

export async function trackOrders(search: { reference?: string; phone?: string }) {
  return apiRequest<{ orders: unknown[] }>('/api/orders/track', { method: 'POST', body: JSON.stringify(search) });
}

export async function getAllOrders() {
  try {
    const data = await apiRequest<{ orders: unknown[] }>('/api/admin/orders');
    return { orders: data.orders, error: null };
  } catch (error) { return { orders: [], error }; }
}

export async function updateOrderStatus(orderId: string, orderStatus: 'NEW' | 'PROCESSING' | 'DELIVERED' | 'CANCELLED') {
  try {
    await apiRequest(`/api/admin/orders/${encodeURIComponent(orderId)}/status`, { method: 'PATCH', body: JSON.stringify({ orderStatus }) });
    return { error: null };
  } catch (error) { return { error }; }
}

export async function markPaymentFailed(orderId: string) {
  try {
    await apiRequest(`/api/orders/${encodeURIComponent(orderId)}/cancel-payment`, { method: 'POST' });
    return { error: null };
  } catch (error) { return { error }; }
}
