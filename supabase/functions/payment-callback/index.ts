import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
}

interface PayHeroCallback {
  ExternalReference?: string;
  external_reference?: string;
  ResultCode?: number;
  result_code?: number;
  MpesaReceiptNumber?: string;
  mpesa_receipt_number?: string;
  Amount?: number;
  amount?: number;
  PhoneNumber?: string;
  phone_number?: string;
  CheckoutRequestID?: string;
  checkout_request_id?: string;
  [key: string]: unknown;
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const callback: PayHeroCallback = await req.json();
    console.log('PayHero callback received:', JSON.stringify(callback));

    // Normalize field names (PayHero might use different casing)
    const externalReference = callback.ExternalReference || callback.external_reference;
    const resultCode = callback.ResultCode ?? callback.result_code;
    const mpesaReceipt = callback.MpesaReceiptNumber || callback.mpesa_receipt_number;
    const checkoutRequestId = callback.CheckoutRequestID || callback.checkout_request_id;

    if (!externalReference) {
      console.error('Missing external reference in callback');
      return new Response(
        JSON.stringify({ error: 'Missing external reference' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Find the order by order_reference
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select('id')
      .eq('order_reference', externalReference)
      .single();

    if (orderError || !order) {
      console.error('Order not found:', externalReference);
      return new Response(
        JSON.stringify({ error: 'Order not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const isSuccess = resultCode === 0;
    const paymentStatus = isSuccess ? 'PAID' : 'FAILED';
    const orderStatus = isSuccess ? 'PROCESSING' : 'NEW';

    // Update payment record
    const { error: paymentUpdateError } = await supabase
      .from('payments')
      .update({
        status: paymentStatus,
        mpesa_receipt: mpesaReceipt || null,
        raw_callback_payload: callback,
        paid_at: isSuccess ? new Date().toISOString() : null,
      })
      .eq('order_id', order.id);

    if (paymentUpdateError) {
      console.error('Payment update error:', paymentUpdateError);
    }

    // Update order status
    const { error: orderUpdateError } = await supabase
      .from('orders')
      .update({
        payment_status: paymentStatus,
        order_status: orderStatus,
      })
      .eq('id', order.id);

    if (orderUpdateError) {
      console.error('Order update error:', orderUpdateError);
    }

    console.log(`Payment ${isSuccess ? 'successful' : 'failed'} for order: ${externalReference}`);

    return new Response(
      JSON.stringify({ success: true, status: paymentStatus }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Callback error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
