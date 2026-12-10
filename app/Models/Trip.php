<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Trip extends Model
{
    protected $fillable = [
        'vehicle_id', 'driver_id', 'fleet_driver_id', 'service_id', 'origin', 'destination', 'waypoints',
        'trip_date', 'start_time', 'end_time', 'status', 'notes', 'contact_name', 'contact_phone',
        'origin_lat', 'origin_lng', 'destination_lat', 'destination_lng',
    ];

    protected function casts(): array
    {
        return [
            'trip_date' => 'date',
            'waypoints' => 'array',
            'origin_lat' => 'float',
            'origin_lng' => 'float',
            'destination_lat' => 'float',
            'destination_lng' => 'float',
        ];
    }

    public function vehicle(): BelongsTo
    {
        return $this->belongsTo(Vehicle::class);
    }

    public function driver(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function fleetDriver(): BelongsTo
    {
        return $this->belongsTo(Driver::class, 'fleet_driver_id');
    }

    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class);
    }
}
