<?php

namespace Database\Seeders;

use App\Models\Driver;
use Illuminate\Database\Seeder;

class FleetDriverDemoSeeder extends Seeder
{
    public function run(): void
    {
        $demo = [
            ['name' => 'Juan Carlos Muñoz Soto', 'license_number' => 'A3-9.842.115-3', 'active' => true],
            ['name' => 'Pedro Alejandro Herrera Díaz', 'license_number' => 'A3-10.337.624-8', 'active' => true],
            ['name' => 'Luis Andrés Contreras Vega', 'license_number' => 'A2-8.775.903-1', 'active' => true],
            ['name' => 'Cristóbal Ignacio Sepúlveda Rojas', 'license_number' => 'A3-11.204.558-6', 'active' => true],
        ];

        foreach ($demo as $row) {
            Driver::firstOrCreate(['name' => $row['name']], $row);
        }
    }
}
