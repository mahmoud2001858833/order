<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Subscription;

class SubscriptionSeeder extends Seeder
{
    /**
     * Run the database seeds.
     * Creates a default subscription for all drivers
     */
    public function run(): void
    {
        // Check if default subscription already exists
        $existingSubscription = Subscription::where('type', 'Default Monthly Subscription')->first();

        if (!$existingSubscription) {
            Subscription::create([
                'type' => 'Default Monthly Subscription',
                'amount' => 0.00, // Default amount - can be changed later
                'duration_days' => 30, // 30 days (1 month)
            ]);

            $this->command->info('Default subscription created successfully!');
        } else {
            $this->command->info('Default subscription already exists.');
        }
    }
}

