<?php

namespace Database\Seeders;

use App\Models\CalendarEvent;
use App\Models\CatalogItem;
use App\Models\Driver;
use App\Models\FuneralPackage;
use App\Models\Invoice;
use App\Models\InvoiceItem;
use App\Models\Quote;
use App\Models\QuoteItem;
use App\Models\Reservation;
use App\Models\ReservationPayment;
use App\Models\Service;
use App\Models\Trip;
use App\Models\Vehicle;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;

class DecemberDemoSeeder extends Seeder
{
    /**
     * Datos demo idempotentes para diciembre 2026 (Temuco, Chile).
     * No borra ni reinicia tablas. Seguro para ejecutar más de una vez.
     *
     * Ejecutar: php artisan db:seed --class=Database\\Seeders\\DecemberDemoSeeder
     */
    public function run(): void
    {
        $marker = '[DEMO_DIC_2026]';

        $vehicles = Vehicle::orderBy('id')->get();
        $drivers = Driver::where('active', true)->orderBy('id')->get();
        if ($drivers->isEmpty()) {
            // Fallback idempotente: reutiliza/crea choferes demo solo si no hay activos.
            $demo = [
                ['name' => 'Juan Carlos Muñoz Soto', 'license_number' => 'A3-9.842.115-3', 'active' => true],
                ['name' => 'Pedro Alejandro Herrera Díaz', 'license_number' => 'A3-10.337.624-8', 'active' => true],
                ['name' => 'Luis Andrés Contreras Vega', 'license_number' => 'A2-8.775.903-1', 'active' => true],
                ['name' => 'Cristóbal Ignacio Sepúlveda Rojas', 'license_number' => 'A3-11.204.558-6', 'active' => true],
            ];
            foreach ($demo as $row) {
                Driver::firstOrCreate(['name' => $row['name']], $row);
            }
            $drivers = Driver::where('active', true)->orderBy('id')->get();
        }

        $packages = FuneralPackage::orderBy('id')->get();
        $catalog = CatalogItem::where('active', true)->orderBy('id')->get();
        $productA = $catalog->first();
        $productB = $catalog->skip(1)->first() ?? $productA;
        $packageA = $packages->first();
        $packageB = $packages->skip(1)->first() ?? $packageA;

        // 1) Expedientes diciembre 2026
        $serviceFinalizado = Service::firstOrCreate(
            ['code' => 'SRV-DIC26-001'],
            [
                'service_date' => '2026-12-04',
                'deceased_name' => 'Héctor Manuel Riquelme Catrileo',
                'contractor_name' => 'María Angélica Catrileo Painen',
                'contractor_email' => 'maria.catrileo.demo@example.cl',
                'product_id' => $productA?->id,
                'funeral_package_id' => $packageA?->id,
                'quote_id' => null,
                'viewing_room' => 'Sala Temuco',
                'status' => 'Finalizado',
                'notes' => $marker.' Expediente finalizado diciembre 2026 (Temuco). Servicio realizado con trámite completo.',
            ]
        );
        $this->ensureServiceIntegrity($serviceFinalizado);

        $serviceEnCurso = Service::firstOrCreate(
            ['code' => 'SRV-DIC26-002'],
            [
                'service_date' => '2026-12-10',
                'deceased_name' => 'Rosa Elena Fuentes Millán',
                'contractor_name' => 'Jorge Luis Fuentes Millán',
                'contractor_email' => 'jorge.fuentes.demo@example.cl',
                'product_id' => $productB?->id,
                'funeral_package_id' => $packageB?->id,
                'quote_id' => null,
                'viewing_room' => 'Sala Velatoria 1',
                'status' => 'En curso',
                'notes' => $marker.' Expediente en curso hoy en sala velatoria (Temuco).',
            ]
        );
        $this->ensureServiceIntegrity($serviceEnCurso);

        $serviceUrgente = Service::firstOrCreate(
            ['code' => 'SRV-DIC26-003'],
            [
                'service_date' => '2026-12-09',
                'deceased_name' => 'Sergio Antonio Ñancucheo Huenchual',
                'contractor_name' => 'Patricia Andrea Huenchual Mariqueo',
                'contractor_email' => 'patricia.huenchual.demo@example.cl',
                'product_id' => $productA?->id,
                'funeral_package_id' => $packageA?->id,
                'quote_id' => null,
                'viewing_room' => 'Sala Temuco',
                'status' => 'Documentos pendientes',
                'notes' => $marker.' Expediente urgente/documentos pendientes para alerta operativa (Temuco).',
            ]
        );
        $this->ensureServiceIntegrity($serviceUrgente);

        // Boleta vigente para expediente finalizado (diciembre 2026) con Cuota Mortuoria AFP
        $invoice = Invoice::firstOrCreate(
            ['folio' => 'BOL-DIC26-001'],
            [
                'service_id' => $serviceFinalizado->id,
                'reservation_id' => null,
                'issue_date' => '2026-12-05',
                'net_amount' => 1155462,
                'iva_amount' => 219538,
                'afp_discount' => 585000,
                'family_copay' => 790000,
                'total' => 790000,
                'email_sent' => false,
                'voided_at' => null,
                'void_reason' => null,
            ]
        );
        if ($invoice->items()->count() === 0) {
            $invoice->items()->createMany([
                ['description' => 'Servicio funerario completo (Temuco)', 'quantity' => 1, 'unit_price' => 890000, 'subtotal' => 890000],
                ['description' => 'Ataúd / urna según plan', 'quantity' => 1, 'unit_price' => 349000, 'subtotal' => 349000],
                ['description' => 'Trámites y sala velatoria', 'quantity' => 1, 'unit_price' => 136000, 'subtotal' => 136000],
            ]);
        }

        // 2) Reservas diciembre 2026 con abonos y saldo pendiente coherente
        $reservation1 = Reservation::firstOrCreate(
            ['folio' => 'RES-DIC26-001'],
            [
                'product_id' => $productA?->id ?? 1,
                'customer_name' => 'Claudia Beatriz Mella Oyarzún',
                'customer_email' => 'claudia.mella.demo@example.cl',
                'total_value' => 489000,
                'paid_amount' => 150000,
                'status' => 'Reservado/Abonado',
                'notes' => $marker.' Reserva diciembre 2026 con abono parcial (Temuco).',
            ]
        );
        $this->ensureReservationPayment($reservation1, [
            'amount' => 150000,
            'paid_on' => '2026-12-03',
            'note' => $marker.' Abono inicial reserva Temuco.',
        ]);
        $this->syncReservationPaidAmount($reservation1);

        $reservation2 = Reservation::firstOrCreate(
            ['folio' => 'RES-DIC26-002'],
            [
                'product_id' => $productB?->id ?? ($productA?->id ?? 1),
                'customer_name' => 'Mario Enrique Salazar Jara',
                'customer_email' => 'mario.salazar.demo@example.cl',
                'total_value' => 679000,
                'paid_amount' => 200000,
                'status' => 'Reservado/Abonado',
                'notes' => $marker.' Reserva diciembre 2026 con abono parcial (Temuco).',
            ]
        );
        $this->ensureReservationPayment($reservation2, [
            'amount' => 200000,
            'paid_on' => '2026-12-08',
            'note' => $marker.' Abono en efectivo reserva Temuco.',
        ]);
        $this->syncReservationPaidAmount($reservation2);

        // 3) Calendario: 3 eventos próximos 10-14 dic 2026
        $events = [
            [
                'title' => $marker.' Velatorio - Rosa Elena Fuentes Millán',
                'type' => 'Velatorio',
                'event_date' => '2026-12-10',
                'start_time' => '14:00',
                'end_time' => '20:00',
                'location' => 'Sala Velatoria 1, Funeraria Cristo Rey, Temuco',
                'service_id' => $serviceEnCurso->id,
                'notes' => $marker.' Velatorio en curso (Temuco).',
            ],
            [
                'title' => $marker.' Ceremonia - Rosa Elena Fuentes Millán',
                'type' => 'Ceremonia',
                'event_date' => '2026-12-11',
                'start_time' => '11:00',
                'end_time' => '12:30',
                'location' => 'Catedral San José, Temuco',
                'service_id' => $serviceEnCurso->id,
                'notes' => $marker.' Ceremonia programada (Temuco).',
            ],
            [
                'title' => $marker.' Traslado - Cementerio General de Temuco',
                'type' => 'Traslado',
                'event_date' => '2026-12-12',
                'start_time' => '09:30',
                'end_time' => '11:30',
                'location' => 'Cementerio General de Temuco, Av. Pablo Neruda, Temuco',
                'service_id' => $serviceEnCurso->id,
                'notes' => $marker.' Traslado posterior a ceremonia (Temuco).',
            ],
        ];

        foreach ($events as $event) {
            CalendarEvent::firstOrCreate(
                ['title' => $event['title'], 'event_date' => $event['event_date'], 'start_time' => $event['start_time']],
                $event
            );
        }

        // 4) Flota: 2 recorridos 10-12 dic 2026, sin solapamiento, choferes/vehículos reales
        $vehicle1 = $vehicles->get(0);
        $vehicle2 = $vehicles->get(1) ?? $vehicle1;
        $driver1 = $drivers->get(0);
        $driver2 = $drivers->get(1) ?? $driver1;

        $trips = [
            [
                'vehicle_id' => $vehicle1?->id,
                'fleet_driver_id' => $driver1?->id,
                'service_id' => $serviceEnCurso->id,
                'origin' => 'Funeraria Cristo Rey, Av. Alemania 0450, Temuco, Chile',
                'destination' => 'Cementerio General de Temuco, Av. Pablo Neruda, Temuco, Chile',
                'waypoints' => ['Catedral San José, Temuco, Chile'],
                'trip_date' => '2026-12-11',
                'start_time' => '09:30',
                'end_time' => '11:30',
                'status' => 'Programado',
                'notes' => $marker.' Recorrido ceremonial mañana (sin solapamiento).',
                'contact_name' => 'Jorge Luis Fuentes Millán',
                'contact_phone' => '+56 9 7123 4501',
            ],
            [
                'vehicle_id' => $vehicle2?->id,
                'fleet_driver_id' => $driver2?->id,
                'service_id' => $serviceUrgente->id,
                'origin' => 'Hospital Dr. Hernán Henríquez Aravena, Manuel Montt 115, Temuco, Chile',
                'destination' => 'Funeraria Cristo Rey, Av. Alemania 0450, Temuco, Chile',
                'waypoints' => [],
                'trip_date' => '2026-12-12',
                'start_time' => '15:00',
                'end_time' => '17:00',
                'status' => 'Programado',
                'notes' => $marker.' Retiro en hospital regional Temuco (sin solapamiento).',
                'contact_name' => 'Patricia Andrea Huenchual Mariqueo',
                'contact_phone' => '+56 9 7456 8820',
            ],
        ];

        foreach ($trips as $trip) {
            if (! $trip['vehicle_id']) {
                continue;
            }
            Trip::firstOrCreate(
                ['trip_date' => $trip['trip_date'], 'start_time' => $trip['start_time'], 'destination' => $trip['destination'], 'notes' => $trip['notes']],
                $trip
            );
        }

        // 5) Cotizaciones diciembre 2026 vigentes (listas para "Contratar")
        $quote1 = Quote::firstOrCreate(
            ['folio' => 'COT-DIC26-001'],
            [
                'customer_name' => 'Marcela Alejandra Toledo Pino',
                'customer_email' => 'marcela.toledo.demo@example.cl',
                'deceased_name' => 'Pendiente (cotización preventiva)',
                'service_date' => '2026-12-20',
                'funeral_package_id' => $packageA?->id,
                'status' => 'Cotizada',
                'total' => 890000,
                'notes' => $marker.' Cotización vigente diciembre 2026, lista para contratar (Temuco).',
                'contracted_at' => null,
            ]
        );
        $this->ensureQuoteItems($quote1, [
            ['description' => $packageA?->name ?? 'Servicio funerario completo', 'quantity' => 1, 'unit_price' => 890000, 'subtotal' => 890000],
        ], 890000);

        $quote2 = Quote::firstOrCreate(
            ['folio' => 'COT-DIC26-002'],
            [
                'customer_name' => 'Rodrigo Esteban Carrasco Vidal',
                'customer_email' => 'rodrigo.carrasco.demo@example.cl',
                'deceased_name' => 'Pendiente (cotización familiar)',
                'service_date' => '2026-12-22',
                'funeral_package_id' => $packageB?->id,
                'status' => 'Cotizada',
                'total' => 1250000,
                'notes' => $marker.' Cotización vigente diciembre 2026, lista para contratar (Temuco).',
                'contracted_at' => null,
            ]
        );
        $this->ensureQuoteItems($quote2, [
            ['description' => $packageB?->name ?? 'Plan integral', 'quantity' => 1, 'unit_price' => 980000, 'subtotal' => 980000],
            ['description' => 'Urna cineraria', 'quantity' => 1, 'unit_price' => 270000, 'subtotal' => 270000],
        ], 1250000);

        $this->command?->info('DecemberDemoSeeder: datos demo de diciembre 2026 cargados/verificados (idempotente).');
    }

    private function ensureServiceIntegrity(Service $service): void
    {
        // El modelo sella integridad en saved(); este toque asegura sello si faltara.
        if (empty($service->integrity_hash)) {
            $service->touch();
            $service->refresh();
        }
    }

    private function ensureReservationPayment(Reservation $reservation, array $payment): void
    {
        $exists = $reservation->payments()
            ->where('amount', $payment['amount'])
            ->whereDate('paid_on', $payment['paid_on'])
            ->where('note', $payment['note'])
            ->exists();

        if (! $exists) {
            $reservation->payments()->create($payment);
        }
    }

    private function syncReservationPaidAmount(Reservation $reservation): void
    {
        $paid = (int) $reservation->payments()->sum('amount');
        $paid = min($paid, (int) $reservation->total_value);
        $status = $paid >= (int) $reservation->total_value ? 'Pagado Total' : ($paid > 0 ? 'Reservado/Abonado' : 'Reservado/Abonado');

        $reservation->forceFill([
            'paid_amount' => $paid,
            'status' => $status,
        ])->save();
    }

    private function ensureQuoteItems(Quote $quote, array $items, int $total): void
    {
        if ($quote->items()->count() === 0) {
            foreach ($items as $item) {
                $quote->items()->create($item);
            }
            $quote->forceFill(['total' => $total])->save();
        }
    }
}
