-- Fix permissive INSERT policies by adding validation
-- Orders: Validate that required fields are provided
DROP POLICY IF EXISTS "Anyone can create orders" ON public.orders;
CREATE POLICY "Anyone can create orders with valid data"
  ON public.orders FOR INSERT
  WITH CHECK (
    customer_name IS NOT NULL 
    AND phone_number IS NOT NULL 
    AND address_text IS NOT NULL
    AND total_amount > 0
  );

-- Order items: Validate that order_id and quantity are valid
DROP POLICY IF EXISTS "Anyone can create order items" ON public.order_items;
CREATE POLICY "Anyone can create order items with valid data"
  ON public.order_items FOR INSERT
  WITH CHECK (
    order_id IS NOT NULL 
    AND quantity > 0 
    AND unit_price > 0
  );