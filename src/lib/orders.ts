import { supabase } from '@/integrations/supabase/client';
import type { CartItem } from '@/contexts/CartContext';

interface CreateOrderParams {
  customerName: string;
  phoneNumber: string;
  email?: string;
  addressText: string;
  latitude?: number;
  longitude?: number;
  paymentMethod: 'MPESA' | 'COD';
  notes?: string;
  items: CartItem[];
  totalAmount: number;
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

// Generate unique order reference
function generateOrderReference(): string {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `KIBASH-${timestamp}${random}`;
}

export async function createOrder(params: CreateOrderParams): Promise<{ order: Order | null; error: Error | null }> {
  try {
    const orderReference = generateOrderReference();

    // Create the order
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .insert({
        order_reference: orderReference,
        customer_name: params.customerName,
        phone_number: params.phoneNumber,
        email: params.email || null,
        address_text: params.addressText,
        latitude: params.latitude || null,
        longitude: params.longitude || null,
        total_amount: params.totalAmount,
        payment_method: params.paymentMethod,
        payment_status: 'PENDING',
        order_status: 'NEW',
        notes: params.notes || null,
      })
      .select()
      .single();

    if (orderError) {
      console.error('Order creation error:', orderError);
      return { order: null, error: new Error(orderError.message) };
    }

    // Create order items
    const orderItems = params.items.map((item) => ({
      order_id: order.id,
      product_name: item.product.name,
      product_size: item.product.size,
      quantity: item.quantity,
      unit_price: item.product.price,
      total_price: item.product.price * item.quantity,
    }));

    const { error: itemsError } = await supabase
      .from('order_items')
      .insert(orderItems);

    if (itemsError) {
      console.error('Order items creation error:', itemsError);
      // Don't fail the order if items fail to insert
    }

    return { order: order as Order, error: null };
  } catch (error) {
    console.error('Create order error:', error);
    return { order: null, error: error as Error };
  }
}

export async function initiatePayment(orderId: string, amount: number, phoneNumber: string, customerName: string): Promise<{ success: boolean; error: string | null }> {
  try {
    const { data, error } = await supabase.functions.invoke('initiate-payment', {
      body: {
        orderId,
        amount,
        phoneNumber,
        customerName,
      },
    });

    if (error) {
      console.error('Payment initiation error:', error);
      return { success: false, error: error.message };
    }

    if (!data.success) {
      return { success: false, error: data.error || 'Payment initiation failed' };
    }

    return { success: true, error: null };
  } catch (error) {
    console.error('Payment initiation error:', error);
    return { success: false, error: (error as Error).message };
  }
}

export async function getOrderStatus(orderId: string): Promise<{ paymentStatus: string; orderStatus: string } | null> {
  try {
    const { data, error } = await supabase
      .from('orders')
      .select('payment_status, order_status')
      .eq('id', orderId)
      .single();

    if (error) {
      console.error('Get order status error:', error);
      return null;
    }

    return {
      paymentStatus: data.payment_status,
      orderStatus: data.order_status,
    };
  } catch (error) {
    console.error('Get order status error:', error);
    return null;
  }
}

export async function getAllOrders() {
  const { data, error } = await supabase
    .from('orders')
    .select(`
      *,
      order_items (*),
      payments (*)
    `)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Get orders error:', error);
    return { orders: [], error };
  }

  return { orders: data || [], error: null };
}

export async function updateOrderStatus(orderId: string, orderStatus: 'NEW' | 'PROCESSING' | 'DELIVERED' | 'CANCELLED') {
  const { error } = await supabase
    .from('orders')
    .update({ order_status: orderStatus })
    .eq('id', orderId);

  return { error };
}

export async function markPaymentFailed(orderId: string) {
  // Update order payment status
  const { error: orderError } = await supabase
    .from('orders')
    .update({ payment_status: 'FAILED' })
    .eq('id', orderId);

  // Update payment record if exists
  const { error: paymentError } = await supabase
    .from('payments')
    .update({ status: 'FAILED' })
    .eq('order_id', orderId);

  return { error: orderError || paymentError };
}
