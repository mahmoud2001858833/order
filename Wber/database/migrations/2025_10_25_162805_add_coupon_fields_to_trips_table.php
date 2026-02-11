<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('trips', function (Blueprint $table) {
            // Add coupon relationship
            $table->foreignId('coupon_id')->nullable()->constrained()->onDelete('set null');

            // Add financial fields - all nullable
            $table->decimal('original_fare', 8, 2)->nullable();
            $table->decimal('discount_amount', 8, 2)->nullable()->default(0);
        });
    }

    public function down(): void
    {
        Schema::table('trips', function (Blueprint $table) {
            $table->dropForeign(['coupon_id']);
            $table->dropColumn([
                'coupon_id',
                'original_fare',
                'discount_amount',
            ]);
        });
    }
};
