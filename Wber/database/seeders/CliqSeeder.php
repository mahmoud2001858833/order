<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use App\Models\Cliq;

class CliqSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
                $cliqs = [
            [
                'name' => 'company_account',
                'phone' => '+962791234567',
                'display_name' => 'Company Main Account',
                'description' => 'Primary company bank account for Cliq transfers'
            ],
        ];

        foreach ($cliqs as $cliq) {
            Cliq::create($cliq);
        }

    }
}
