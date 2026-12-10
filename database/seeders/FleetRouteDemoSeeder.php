<?php

namespace Database\Seeders;

use App\Models\Donation;
use App\Models\Service;
use App\Models\Trip;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Database\Seeder;

class FleetRouteDemoSeeder extends Seeder
{
    /**
     * Datos demo para hoja de ruta (Temuco y alrededores).
     *
     * Ejecutar: php artisan db:seed --class=FleetRouteDemoSeeder
     * Seguro para correr más de una vez: no duplica viajes con el mismo marcador.
     */
    public function run(): void
    {
        $marker = '[DEMO_RUTA_TEMUCO]';

        $vehicles = Vehicle::orderBy('id')->get();
        if ($vehicles->isEmpty()) {
            $vehicles = collect([
                Vehicle::create(['name' => 'Carroza Principal', 'plate' => 'DEMO-CR1', 'type' => 'Carroza', 'capacity' => 6, 'status' => 'Disponible']),
                Vehicle::create(['name' => 'Carroza Auxiliar', 'plate' => 'DEMO-CR2', 'type' => 'Carroza', 'capacity' => 4, 'status' => 'Disponible']),
                Vehicle::create(['name' => 'Furgón de Traslado', 'plate' => 'DEMO-FT1', 'type' => 'Furgón', 'capacity' => 2, 'status' => 'Disponible']),
            ]);
        }

        $driver = User::where('role', 'chofer')->where('is_active', true)->first();
        $encargado = User::where('role', 'encargado')->where('is_active', true)->first();
        $service = Service::orderByDesc('service_date')->first();

        $base = config('funeraria.base_address', 'Funeraria Cristo Rey, Temuco, Chile');
        $today = now()->toDateString();
        $tomorrow = now()->addDay()->toDateString();
        $yesterday = now()->subDay()->toDateString();

        $trips = [
            [
                'vehicle_id' => $vehicles[0]->id ?? 1,
                'driver_id' => $driver?->id,
                'service_id' => $service?->id,
                'origin' => $base,
                'destination' => 'Cementerio General de Temuco, Av. Pablo Neruda, Temuco, Chile',
                'waypoints' => ['Catedral San José, Temuco, Chile'],
                'trip_date' => $today,
                'start_time' => '09:30',
                'end_time' => null,
                'status' => 'Programado',
                'notes' => $marker.' Traslado ceremonial: salida desde funeraria, misa en catedral y destino final cementerio.',
                'contact_name' => 'Familia contacto',
                'contact_phone' => '+56 9 0000 0001',
            ],
            [
                'vehicle_id' => $vehicles[1]->id ?? $vehicles[0]->id ?? 1,
                'driver_id' => $driver?->id,
                'service_id' => $service?->id,
                'origin' => 'Hospital Dr. Hernán Henríquez Aravena, Manuel Montt 115, Temuco, Chile',
                'destination' => $base,
                'waypoints' => [],
                'trip_date' => $today,
                'start_time' => '11:00',
                'end_time' => null,
                'status' => 'En curso',
                'notes' => $marker.' Retiro en hospital regional y traslado a funeraria para preparación.',
                'contact_name' => 'Coordinación hospital',
                'contact_phone' => '+56 45 255 5555',
            ],
            [
                'vehicle_id' => $vehicles[2]->id ?? $vehicles[0]->id ?? 1,
                'driver_id' => $encargado?->id,
                'service_id' => null,
                'origin' => $base,
                'destination' => 'Cementerio Municipal de Padre Las Casas, Padre Las Casas, Chile',
                'waypoints' => ['Iglesia San Sebastián, Padre Las Casas, Chile'],
                'trip_date' => $today,
                'start_time' => '15:00',
                'end_time' => null,
                'status' => 'Programado',
                'notes' => $marker.' Servicio en comuna cercana (Padre Las Casas): ceremonia y sepultación.',
                'contact_name' => 'Contacto familia',
                'contact_phone' => '+56 9 0000 0002',
            ],
            [
                'vehicle_id' => $vehicles[0]->id ?? 1,
                'driver_id' => $driver?->id,
                'service_id' => null,
                'origin' => $base,
                'destination' => 'Cementerio de Labranza, Labranza, Temuco, Chile',
                'waypoints' => [],
                'trip_date' => $tomorrow,
                'start_time' => '10:00',
                'end_time' => null,
                'status' => 'Programado',
                'notes' => $marker.' Traslado a sector Labranza (zona cercana a Temuco).',
                'contact_name' => 'Familia Labranza',
                'contact_phone' => '+56 9 0000 0003',
            ],
            [
                'vehicle_id' => $vehicles[1]->id ?? $vehicles[0]->id ?? 1,
                'driver_id' => $driver?->id,
                'service_id' => null,
                'origin' => $base,
                'destination' => 'Aeropuerto Internacional La Araucanía, Freire, Chile',
                'waypoints' => [],
                'trip_date' => $tomorrow,
                'start_time' => '07:30',
                'end_time' => null,
                'status' => 'Programado',
                'notes' => $marker.' Traslado coordinado para despacho/repatriación vía aeropuerto (Freire).',
                'contact_name' => 'Coordinación aérea',
                'contact_phone' => '+56 9 0000 0004',
            ],
            [
                'vehicle_id' => $vehicles[0]->id ?? 1,
                'driver_id' => $driver?->id,
                'service_id' => null,
                'origin' => 'Servicio Médico Legal, Temuco, Chile',
                'destination' => $base,
                'waypoints' => [],
                'trip_date' => $yesterday,
                'start_time' => '08:15',
                'end_time' => '09:10',
                'status' => 'Finalizado',
                'notes' => $marker.' Retiro desde SML Temuco y traslado a funeraria (recorrido completado).',
                'contact_name' => 'SML Temuco',
                'contact_phone' => null,
            ],
        ];

        $createdTrips = 0;
        foreach ($trips as $data) {
            $exists = Trip::where('notes', $data['notes'])->exists();
            if ($exists) {
                continue;
            }
            Trip::create($data);
            $createdTrips++;
        }

        // Donativos demo (auspicios equipos/organizaciones) para que el módulo se vea poblado.
        $donations = [
            [
                'beneficiary_name' => 'Club Deportivo Barrio Norte',
                'beneficiary_type' => 'Equipo deportivo',
                'contribution_type' => 'Auspicio',
                'amount_clp' => 150000,
                'donated_on' => now()->startOfYear()->addMonths(2)->toDateString(),
                'status' => 'Entregado',
                'contact_name' => 'Dirigente club',
                'contact_phone' => '+56 9 1111 1111',
                'description' => 'Auspicio para implementación deportiva temporada.',
                'notes' => $marker.' Auspicio gestionado por gerencia (Sr. Osses).',
                'active' => true,
            ],
            [
                'beneficiary_name' => 'Club de Adulto Mayor Cristo Rey',
                'beneficiary_type' => 'Club / organización',
                'contribution_type' => 'Aporte en especie',
                'amount_clp' => 0,
                'donated_on' => now()->startOfYear()->addMonths(5)->toDateString(),
                'status' => 'Entregado',
                'contact_name' => 'Presidenta',
                'contact_phone' => null,
                'description' => 'Aporte de colación y apoyo logístico para actividad comunitaria.',
                'notes' => $marker.' Donativo en especie.',
                'active' => true,
            ],
            [
                'beneficiary_name' => 'Escuela de Fútbol Municipal Temuco',
                'beneficiary_type' => 'Equipo deportivo',
                'contribution_type' => 'Donativo en dinero',
                'amount_clp' => 80000,
                'donated_on' => now()->subMonths(1)->toDateString(),
                'status' => 'Comprometido',
                'contact_name' => 'Coordinador',
                'contact_phone' => '+56 9 2222 2222',
                'description' => 'Aporte comprometido para traslado a campeonato local.',
                'notes' => $marker.' Pendiente de entrega.',
                'active' => true,
            ],
        ];

        $createdDonations = 0;
        foreach ($donations as $data) {
            $exists = Donation::where('notes', $data['notes'])
                ->where('beneficiary_name', $data['beneficiary_name'])
                ->exists();
            if ($exists) {
                continue;
            }
            Donation::create($data);
            $createdDonations++;
        }

        $this->command?->info("FleetRouteDemoSeeder: {$createdTrips} recorridos y {$createdDonations} donativos creados (marcador {$marker}).");
    }
}
