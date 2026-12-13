import { apiRequest } from '@/lib/api';

async function updateProduct(productId: string, changes: Record<string, unknown>) {
  try {
    await apiRequest(`/api/admin/products/${encodeURIComponent(productId)}`, { method: 'PATCH', body: JSON.stringify(changes) });
    return { error: null };
  } catch (error) { return { error }; }
}

export async function updateProductStock(productId: string, newStock: number) {
  return updateProduct(productId, { stock: newStock });
}
export async function updateProductName(productId: string, newName: string) {
  return updateProduct(productId, { name: newName });
}
export async function updateProductPrice(productId: string, newPrice: number, newOriginalPrice?: number | null) {
  return updateProduct(productId, { price: newPrice, ...(newOriginalPrice !== undefined ? { original_price: newOriginalPrice } : {}) });
}

export async function importProductsToDb(items: Array<{ name: string; stock: number; price: number; category: string; size: string }>) {
  try {
    await apiRequest('/api/admin/products/import', { method: 'PUT', body: JSON.stringify({ items }) });
    return { error: null };
  } catch (error) { return { error }; }
}

export async function getAllProducts() {
  try {
    const data = await apiRequest<{ products: unknown[] }>('/api/admin/products');
    return { products: data.products, error: null };
  } catch (error) { return { products: [], error }; }
}

export interface SalesData {
  totalSales: number;
  totalRevenue: number;
  itemsSold: Array<{ productName: string; productSize: string | null; totalQuantity: number; totalRevenue: number }>;
}

export async function getSalesReport(startDate: Date, endDate: Date): Promise<{ data: SalesData | null; error: Error | null }> {
  try {
    const params = new URLSearchParams({ start: startDate.toISOString(), end: endDate.toISOString() });
    const result = await apiRequest<{ data: SalesData }>(`/api/admin/sales?${params}`);
    return { data: result.data, error: null };
  } catch (error) { return { data: null, error: error as Error }; }
}
