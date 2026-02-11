<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class CountriesTableSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        DB::table('countries')->insert([
        [
            'name_en' => 'Jordan',
            'name_ar' => 'الأردن',
            'code'    => 'JOD',
            'created_at' => now(),
            'updated_at' => now(),
        ],
        [
            'name_en' => 'Syria',
            'name_ar' => 'سوريا',
            'code'    => 'SYP',
            'created_at' => now(),
            'updated_at' => now(),
        ],
    ]);

    DB::table('currencies')->insert([
        [
            'name' => 'Jordan',
            'code'    => 'JOD',
            'created_at' => now(),
            'updated_at' => now(),
        ],
        [
            'name' => 'Syria',
            'code'    => 'SYP',
            'created_at' => now(),
            'updated_at' => now(),
        ],
        [
            'name' => 'USD',
            'code'    => 'USD',
            'created_at' => now(),
            'updated_at' => now(),
        ],
    ]);


    }
}
