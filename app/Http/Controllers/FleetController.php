<?php

namespace App\Http\Controllers;

use App\Models\Driver;
use App\Models\Service;
use App\Models\Trip;
use App\Models\User;
use App\Models\Vehicle;
use App\Support\Funeraria;
use Illuminate\Http\Request;
use Inertia\Inertia;

class FleetController extends Controller
{
    public function index(Request $request)
    {
        $date = $request->input('date', now()->toDateString());
        $user = $request->user();
        $isDriver = $user->role === 'chofer';

        $trips = Trip::with(['vehicle', 'driver', 'fleetDriver', 'service'])
            ->whereDate('trip_date', $date);

        if ($isDriver) {
            $trips->where('driver_id', $user->id);
        }

        return Inertia::render('fleet/index', [
            'vehicles' => Vehicle::orderBy('name')->get(),
            'trips' => $trips->orderBy('start_time')->get(),
            'drivers' => Driver::orderBy('name')->get(['id', 'name', 'license_number', 'active']),
            'services' => Service::orderByDesc('service_date')->limit(50)->get(['id', 'code', 'deceased_name']),
            'date' => $date,
            'statuses' => Funeraria::TRIP_STATUSES,
            'isDriver' => $isDriver,
            'baseOrigin' => config('funeraria.base_address'),
        ]);
    }

    public function storeVehicle(Request $request)
    {
        $this->authorizeFleetManagement($request);

        $data = $request->validate([
            'name' => 'required|string|max:255',
            'plate' => 'required|string|max:30|unique:vehicles,plate',
            'type' => 'required|string|max:100',
            'capacity' => 'required|integer|min:1',
        ]);

        Vehicle::create($data);

        return back()->with('success', 'Vehículo agregado a la flota.');
    }

    public function storeTrip(Request $request)
    {
        $this->authorizeFleetManagement($request);

        $data = $this->validateTrip($request);

        $conflict = $this->findOverlap($data);
        if ($conflict) {
            return back()->withErrors(['schedule' => $conflict])->with('error', $conflict);
        }

        Trip::create($this->tripPayload($data));

        return back()->with('success', 'Recorrido programado.');
    }

    public function updateTrip(Request $request, Trip $trip)
    {
        $this->authorizeFleetManagement($request);

        $data = $this->validateTrip($request);

        $conflict = $this->findOverlap($data, $trip->id);
        if ($conflict) {
            return back()->withErrors(['schedule' => $conflict])->with('error', $conflict);
        }

        $trip->update($this->tripPayload($data));

        return back()->with('success', 'Recorrido actualizado.');
    }

    public function start(Request $request, Trip $trip)
    {
        $this->authorizeTrip($request, $trip);

        if ($trip->status === 'Finalizado') {
            return back()->with('error', 'El recorrido ya está finalizado.');
        }

        $trip->update([
            'status' => 'En curso',
            'start_time' => $trip->start_time ?? now()->format('H:i'),
        ]);
        $trip->vehicle->update(['status' => 'En ruta']);

        return back()->with('success', 'Recorrido iniciado.');
    }

    public function finish(Request $request, Trip $trip)
    {
        $this->authorizeTrip($request, $trip);

        if ($trip->status !== 'En curso') {
            return back()->with('error', 'El recorrido debe estar en curso para finalizarlo.');
        }

        $trip->update(['status' => 'Finalizado', 'end_time' => now()->format('H:i')]);
        $trip->vehicle->update(['status' => 'Disponible']);

        return back()->with('success', 'Recorrido finalizado.');
    }

    public function destroyTrip(Request $request, Trip $trip)
    {
        $this->authorizeFleetManagement($request);

        if ($trip->status === 'En curso') {
            return back()->with('error', 'No se puede eliminar un recorrido en curso.');
        }

        $trip->delete();

        return back()->with('success', 'Recorrido eliminado.');
    }

    public function storeDriver(Request $request)
    {
        $this->authorizeFleetManagement($request);

        $data = $this->validateDriver($request);
        Driver::create($data);

        return back()->with('success', 'Chofer registrado.');
    }

    public function updateDriver(Request $request, Driver $driver)
    {
        $this->authorizeFleetManagement($request);

        $data = $this->validateDriver($request);
        $driver->update($data);

        return back()->with('success', 'Chofer actualizado.');
    }

    public function toggleDriver(Request $request, Driver $driver)
    {
        $this->authorizeFleetManagement($request);

        $driver->update(['active' => ! $driver->active]);

        return back()->with('success', $driver->active ? 'Chofer activado.' : 'Chofer desactivado. Se mantiene en el historial.');
    }

    public function seedDemoDrivers(Request $request)
    {
        $this->authorizeFleetManagement($request);

        $demo = [
            ['name' => 'Juan Carlos Muñoz Soto', 'license_number' => 'A3-9.842.115-3', 'active' => true],
            ['name' => 'Pedro Alejandro Herrera Díaz', 'license_number' => 'A3-10.337.624-8', 'active' => true],
            ['name' => 'Luis Andrés Contreras Vega', 'license_number' => 'A2-8.775.903-1', 'active' => true],
            ['name' => 'Cristóbal Ignacio Sepúlveda Rojas', 'license_number' => 'A3-11.204.558-6', 'active' => true],
        ];

        $created = 0;
        foreach ($demo as $row) {
            $driver = Driver::where('name', $row['name'])->first();
            if (! $driver) {
                Driver::create($row);
                $created++;
            }
        }

        return back()->with('success', $created > 0
            ? "Se cargaron {$created} choferes de demostración."
            : 'Los choferes de demostración ya estaban registrados.');
    }

    private function validateTrip(Request $request): array
    {
        return $request->validate([
            'vehicle_id' => 'required|exists:vehicles,id',
            'fleet_driver_id' => 'nullable|exists:drivers,id',
            'service_id' => 'nullable|exists:services,id',
            'origin' => 'nullable|string|max:255',
            'destination' => 'required|string|max:255',
            'waypoints' => 'nullable|array|max:8',
            'waypoints.*' => 'nullable|string|max:255',
            'trip_date' => 'required|date',
            'start_time' => 'required|date_format:H:i',
            'end_time' => 'required|date_format:H:i|after:start_time',
            'notes' => 'nullable|string|max:1000',
            'contact_name' => 'nullable|string|max:255',
            'contact_phone' => 'nullable|string|max:30',
        ]);
    }

    private function tripPayload(array $data): array
    {
        $waypoints = collect($data['waypoints'] ?? [])
            ->map(fn ($v) => trim((string) $v))
            ->filter()
            ->values()
            ->all();

        return [
            ...$data,
            'origin' => $data['origin'] ?: config('funeraria.base_address'),
            'waypoints' => $waypoints ?: null,
            'status' => 'Programado',
        ];
    }

    private function validateDriver(Request $request): array
    {
        return $request->validate([
            'name' => 'required|string|max:255',
            'license_number' => 'nullable|string|max:50',
            'active' => 'sometimes|boolean',
        ]);
    }

    private function findOverlap(array $data, ?int $ignoreTripId = null): ?string
    {
        $base = Trip::query()
            ->with(['vehicle', 'fleetDriver'])
            ->whereDate('trip_date', $data['trip_date'])
            ->where('status', '!=', 'Finalizado')
            ->whereNotNull('start_time')
            ->whereNotNull('end_time')
            ->where('start_time', '<', $data['end_time'])
            ->where('end_time', '>', $data['start_time']);

        if ($ignoreTripId) {
            $base->where('id', '!=', $ignoreTripId);
        }

        $vehicleConflict = (clone $base)
            ->where('vehicle_id', $data['vehicle_id'])
            ->first();

        if ($vehicleConflict) {
            $vehicleName = $vehicleConflict->vehicle?->name ?? 'el vehículo seleccionado';
            return "Conflicto de horario: {$vehicleName} ya tiene un recorrido programado entre {$vehicleConflict->start_time} y {$vehicleConflict->end_time} en esa fecha. Elige otro horario o vehículo.";
        }

        if (! empty($data['fleet_driver_id'])) {
            $driverConflict = (clone $base)
                ->where('fleet_driver_id', $data['fleet_driver_id'])
                ->first();

            if ($driverConflict) {
                $driverName = $driverConflict->fleetDriver?->name ?? 'El chofer seleccionado';
                return "Conflicto de horario: {$driverName} ya tiene un recorrido asignado entre {$driverConflict->start_time} y {$driverConflict->end_time} en esa fecha. Elige otro horario o chofer.";
            }
        }

        return null;
    }

    private function authorizeFleetManagement(Request $request): void
    {
        abort_unless(
            in_array($request->user()->role, ['dueno', 'encargado'], true),
            403,
            'Su rol no puede gestionar vehículos ni recorridos.'
        );
    }

    private function authorizeTrip(Request $request, Trip $trip): void
    {
        if ($request->user()->role === 'chofer' && $trip->driver_id !== $request->user()->id) {
            abort(403, 'Este recorrido no está asignado a su persona.');
        }
    }
}
