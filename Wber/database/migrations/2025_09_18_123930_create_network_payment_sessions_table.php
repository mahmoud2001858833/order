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
        Schema::create('network_payment_sessions', function (Blueprint $table) {
            $table->id();
            $table->string('order_ref')->unique();
            $table->string('session_id')->unique();
            $table->string('success_indicator')->nullable();
            $table->enum('status', ['pending','paid','failed'])->default('pending');
            $table->decimal('amount', 10, 3);
            $table->string('currency', 3)->default('JOD');
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index('status');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('network_payment_sessions');
    }
};
