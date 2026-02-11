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
            $table->string('subscription_type')->default('Monthly')->change();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('driver_subscriptions', function (Blueprint $table) {
            $table->enum('subscription_type', ['Monthly'])->default('Monthly')->change();
        });
    }
};
