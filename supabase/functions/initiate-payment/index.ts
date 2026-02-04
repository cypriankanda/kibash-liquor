import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.1'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
}

interface PaymentRequest {
  orderId: string;
  amount: number;
  phoneNumber: string;
  customerName: string;
}

Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const payHeroToken = Deno.env.get('PAYHERO_AUTH_TOKEN')!;

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const { orderId, amount, phoneNumber, customerName }: PaymentRequest = await req.json();

    // Validate input
    if (!orderId || !amount || !phoneNumber) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Get order details
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select('*')
      .eq('id', orderId)
      .single();

    if (orderError || !order) {
      return new Response(
        JSON.stringify({ error: 'Order not found' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Format phone number for MPESA (254XXXXXXXXX format)
    let formattedPhone = phoneNumber.replace(/\s/g, '');
    if (formattedPhone.startsWith('0')) {
      formattedPhone = '254' + formattedPhone.substring(1);
    } else if (formattedPhone.startsWith('+254')) {
      formattedPhone = formattedPhone.substring(1);
    } else if (!formattedPhone.startsWith('254')) {
      formattedPhone = '254' + formattedPhone;
    }

    const externalReference = order.order_reference;

    // Call PayHero API
    const payHeroResponse = await fetch('https://backend.payhero.co.ke/api/v2/payments', {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${payHeroToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amount,
        phone_number: formattedPhone,
        channel_id: 5336,
        provider: 'm-pesa',
        external_reference: externalReference,
        customer_name: customerName,
        callback_url: `${supabaseUrl}/functions/v1/payment-callback`,
      }),
    });

    const payHeroData = await payHeroResponse.json();

    if (!payHeroResponse.ok) {
      console.error('PayHero error:', payHeroData);
      
      // Update order payment status to FAILED
      await supabase
        .from('orders')
        .update({ payment_status: 'FAILED' })
        .eq('id', orderId);

      return new Response(
        JSON.stringify({ error: 'Payment initiation failed', details: payHeroData }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create payment record
    const { error: paymentError } = await supabase
      .from('payments')
      .insert({
        order_id: orderId,
        provider: 'PayHero',
        amount: amount,
        phone_number: formattedPhone,
        checkout_request_id: payHeroData.CheckoutRequestID || payHeroData.checkout_request_id,
        external_reference: externalReference,
        status: 'QUEUED',
      });

    if (paymentError) {
      console.error('Payment record error:', paymentError);
    }

    // Update order status to QUEUED
    await supabase
      .from('orders')
      .update({ payment_status: 'QUEUED' })
      .eq('id', orderId);

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'STK Push sent successfully',
        checkoutRequestId: payHeroData.CheckoutRequestID || payHeroData.checkout_request_id,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
