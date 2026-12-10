<?php

namespace App\Http\Controllers;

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

        $trips = Trip::with(['vehicle', 'driver', 'service'])
            ->whereDate('trip_date', $date);

        if ($isDriver) {
            $trips->where('driver_id', $user->id);
        }

        return Inertia::render('fleet/index', [
            'vehicles' => Vehicle::orderBy('name')->get(),
            'trips' => $trips->orderBy('start_time')->get(),
            'drivers' => User::where('is_active', true)
                ->whereIn('role', ['chofer', 'encargado', 'dueno'])
                ->orderBy('name')->get(['id', 'name', 'role']),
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

        $data = $request->validate([
            'vehicle_id' => 'required|exists:vehicles,id',
            'driver_id' => 'nullable|exists:users,id',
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

        $conflict = $this->findOverlap($data);
        if ($conflict) {
            return back()->withErrors(['schedule' => $conflict])->with('error', $conflict);
        }

        $waypoints = collect($data['waypoints'] ?? [])
            ->map(fn ($v) => trim((string) $v))
            ->filter()
            ->values()
            ->all();

        Trip::create([
            ...$data,
            'origin' => $data['origin'] ?: config('funeraria.base_address'),
            'waypoints' => $waypoints ?: null,
            'status' => 'Programado',
        ]);

        return back()->with('success', 'Recorrido programado.');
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

    public function updateTrip(Request $request, Trip $trip)
    {
        $this->authorizeFleetManagement($request);

        $data = $request->validate([
            'vehicle_id' => 'required|exists:vehicles,id',
            'driver_id' => 'nullable|exists:users,id',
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

        $conflict = $this->findOverlap($data, $trip->id);
        if ($conflict) {
            return back()->withErrors(['schedule' => $conflict])->with('error', $conflict);
        }

        $waypoints = collect($data['waypoints'] ?? [])
            ->map(fn ($v) => trim((string) $v))
            ->filter()
            ->values()
            ->all();

        $trip->update([
            ...$data,
            'origin' => $data['origin'] ?: config('funeraria.base_address'),
            'waypoints' => $waypoints ?: null,
        ]);

        return back()->with('success', 'Recorrido actualizado.');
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

    private function findOverlap(array $data, ?int $ignoreTripId = null): ?string
    {
        $base = Trip::query()
            ->with(['vehicle', 'driver'])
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

        if (! empty($data['driver_id'])) {
            $driverConflict = (clone $base)
                ->where('driver_id', $data['driver_id'])
                ->first();

            if ($driverConflict) {
                $driverName = $driverConflict->driver?->name ?? 'El chofer seleccionado';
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
