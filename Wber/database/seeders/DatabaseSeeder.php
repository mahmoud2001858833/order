<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Database\Seeders\RolesAndPermissionsSeeder;
use Database\Seeders\UserSeeder;
use Database\Seeders\CountriesTableSeeder;
use Database\Seeders\CitiesTableSeeder;
use Database\Seeders\AddressesTableSeeder;
use Database\Seeders\DistrictsTableSeeder;
use Database\Seeders\ContactMessagesTableSeeder;
use Database\Seeders\WalletCodePermissionSeeder;
use Database\Seeders\SubscriptionSeeder;
use App\Models\User;
use App\Models\Trip;
use App\Models\TripReview;
use App\Models\PaymentGateway;
use App\Models\Invoice;
use App\Models\Currency;


class DatabaseSeeder extends Seeder
{

    public function run(): void
    {
        $this->call([
            RolesAndPermissionsSeeder::class,
            UserSeeder::class,
            CountriesTableSeeder::class,
            CitiesTableSeeder::class,
            AddressesTableSeeder::class,
            DistrictsTableSeeder::class,
            VehicleTypesSeeder::class,
            ContactMessagesTableSeeder::class,
            TicketCategoriesSeeder::class,
            TicketSeeder::class,
            WalletCodePermissionSeeder::class,
            CancelReasonsSeeder::class,
            SubscriptionSeeder::class,

        ]);


        $gateway = PaymentGateway::create([
            'name' => 'Mastercard',
            'provider' => 'mastercard',
            'is_active' => true,
        ]);


    }
}
