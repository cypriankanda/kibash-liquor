import { supabase } from '@/integrations/supabase/client';

export async function updateProductStock(productId: string, newStock: number) {
  const { error } = await supabase
    .from('products')
    .update({ stock: newStock })
    .eq('id', productId);
  
  return { error };
}

export async function updateProductName(productId: string, newName: string) {
  const { error } = await supabase
    .from('products')
    .update({ name: newName })
    .eq('id', productId);
  
  return { error };
}

export async function importProductsToDb(items: Array<{ name: string; stock: number; price: number; category: string; size: string }>) {
  // Delete existing products first
  const { error: deleteError } = await supabase
    .from('products')
    .delete()
    .neq('id', '00000000-0000-0000-0000-000000000000'); // delete all

  if (deleteError) return { error: deleteError };

  // Insert in batches of 50
  const batchSize = 50;
  for (let i = 0; i < items.length; i += batchSize) {
    const batch = items.slice(i, i + batchSize).map(item => ({
      name: item.name,
      category: item.category,
      size: item.size,
      price: item.price,
      stock: Math.max(0, item.stock),
      is_active: true,
    }));

    const { error } = await supabase.from('products').insert(batch);
    if (error) return { error };
  }

  return { error: null };
}
 
 export async function updateProductPrice(productId: string, newPrice: number, newOriginalPrice?: number | null) {
   const updateData: { price: number; original_price?: number | null } = { price: newPrice };
   if (newOriginalPrice !== undefined) {
     updateData.original_price = newOriginalPrice;
   }
   
   const { error } = await supabase
     .from('products')
     .update(updateData)
     .eq('id', productId);
   
   return { error };
 }
 
 export async function getAllProducts() {
   const { data, error } = await supabase
     .from('products')
     .select('*')
     .order('name', { ascending: true });
   
   return { products: data || [], error };
 }
 
 export interface SalesData {
   totalSales: number;
   totalRevenue: number;
   itemsSold: Array<{
     productName: string;
     productSize: string | null;
     totalQuantity: number;
     totalRevenue: number;
   }>;
 }
 
 export async function getSalesReport(startDate: Date, endDate: Date): Promise<{ data: SalesData | null; error: Error | null }> {
   try {
     // Get paid orders within date range
     const { data: orders, error: ordersError } = await supabase
       .from('orders')
       .select(`
         id,
         total_amount,
         created_at,
         order_items (
           product_name,
           product_size,
           quantity,
           total_price
         )
       `)
       .eq('payment_status', 'PAID')
       .gte('created_at', startDate.toISOString())
       .lte('created_at', endDate.toISOString());
 
     if (ordersError) {
       return { data: null, error: new Error(ordersError.message) };
     }
 
     // Aggregate sales data
     const itemsSoldMap = new Map<string, { productName: string; productSize: string | null; totalQuantity: number; totalRevenue: number }>();
     let totalRevenue = 0;
     let totalSales = orders?.length || 0;
 
     orders?.forEach(order => {
       totalRevenue += order.total_amount;
       order.order_items?.forEach((item: { product_name: string; product_size: string | null; quantity: number; total_price: number }) => {
         const key = `${item.product_name}-${item.product_size || 'N/A'}`;
         const existing = itemsSoldMap.get(key);
         if (existing) {
           existing.totalQuantity += item.quantity;
           existing.totalRevenue += item.total_price;
         } else {
           itemsSoldMap.set(key, {
             productName: item.product_name,
             productSize: item.product_size,
             totalQuantity: item.quantity,
             totalRevenue: item.total_price,
           });
         }
       });
     });
 
     const itemsSold = Array.from(itemsSoldMap.values()).sort((a, b) => b.totalQuantity - a.totalQuantity);
 
     return {
       data: {
         totalSales,
         totalRevenue,
         itemsSold,
       },
       error: null,
     };
   } catch (error) {
     return { data: null, error: error as Error };
   }
 }