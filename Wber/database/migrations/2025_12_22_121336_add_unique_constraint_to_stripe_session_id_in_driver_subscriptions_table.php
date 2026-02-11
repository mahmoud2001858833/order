<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('driver_subscriptions', function (Blueprint $table) {
            // Add unique constraint to stripe_session_id to prevent duplicates
            // This ensures one subscription per Stripe session (idempotency)
            $table->unique('stripe_session_id', 'driver_subscriptions_stripe_session_id_unique');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('driver_subscriptions', function (Blueprint $table) {
            $table->dropUnique('driver_subscriptions_stripe_session_id_unique');
        });
    }
};
