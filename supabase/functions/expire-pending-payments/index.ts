import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Find payments that are PENDING or QUEUED and older than 5 minutes
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();

    // Get stale pending payments
    const { data: stalePayments, error: fetchError } = await supabase
      .from("payments")
      .select("id, order_id, status")
      .in("status", ["PENDING", "QUEUED"])
      .lt("created_at", fiveMinutesAgo);

    if (fetchError) {
      console.error("Error fetching stale payments:", fetchError);
      return new Response(
        JSON.stringify({ error: fetchError.message }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (!stalePayments || stalePayments.length === 0) {
      return new Response(
        JSON.stringify({ message: "No stale payments found", expired: 0 }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    console.log(`Found ${stalePayments.length} stale payments to expire`);

    let expiredCount = 0;

    for (const payment of stalePayments) {
      // Update payment status to FAILED
      const { error: paymentUpdateError } = await supabase
        .from("payments")
        .update({ status: "FAILED", updated_at: new Date().toISOString() })
        .eq("id", payment.id);

      if (paymentUpdateError) {
        console.error(`Failed to update payment ${payment.id}:`, paymentUpdateError);
        continue;
      }

      // Update the corresponding order's payment_status to FAILED
      const { error: orderUpdateError } = await supabase
        .from("orders")
        .update({ payment_status: "FAILED", updated_at: new Date().toISOString() })
        .eq("id", payment.order_id)
        .in("payment_status", ["PENDING", "QUEUED"]);

      if (orderUpdateError) {
        console.error(`Failed to update order ${payment.order_id}:`, orderUpdateError);
      }

      expiredCount++;
    }

    // Also expire orders that have PENDING/QUEUED status but no payment record after 5 mins
    const { data: staleOrders, error: staleOrdersError } = await supabase
      .from("orders")
      .select("id")
      .in("payment_status", ["PENDING", "QUEUED"])
      .eq("payment_method", "MPESA")
      .lt("created_at", fiveMinutesAgo);

    if (!staleOrdersError && staleOrders && staleOrders.length > 0) {
      for (const order of staleOrders) {
        const { error } = await supabase
          .from("orders")
          .update({ payment_status: "FAILED", updated_at: new Date().toISOString() })
          .eq("id", order.id);

        if (!error) expiredCount++;
      }
    }

    console.log(`Expired ${expiredCount} stale payments/orders`);

    return new Response(
      JSON.stringify({ 
        message: `Expired ${expiredCount} stale payments`, 
        expired: expiredCount 
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Unexpected error:", error);
    return new Response(
      JSON.stringify({ error: (error as Error).message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
