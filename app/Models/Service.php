<?php

namespace App\Models;

use App\Support\ServiceIntegrity;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Support\Str;

class Service extends Model
{
    protected $fillable = [
        'code', 'service_date', 'deceased_name', 'contractor_name',
        'contractor_email', 'product_id', 'funeral_package_id', 'quote_id',
        'viewing_room', 'status', 'notes',
    ];

    protected $appends = ['integrity'];

    protected function casts(): array
    {
        return [
            'service_date' => 'date',
            'integrity_sealed_at' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (Service $service): void {
            if (empty($service->uuid)) {
                $service->uuid = (string) Str::uuid();
            }
        });

        static::saved(function (Service $service): void {
            $hash = ServiceIntegrity::hash($service);

            if ($service->integrity_hash === $hash) {
                return;
            }

            $service->forceFill([
                'integrity_hash' => $hash,
                'integrity_sealed_at' => now(),
            ])->saveQuietly();
        });
    }

    public function getRouteKeyName(): string
    {
        return 'uuid';
    }

    /**
     * @return array<string, mixed>
     */
    public function getIntegrityAttribute(): array
    {
        return ServiceIntegrity::summary($this);
    }

    public function product(): BelongsTo
    {
        return $this->belongsTo(CatalogItem::class);
    }

    public function package(): BelongsTo
    {
        return $this->belongsTo(FuneralPackage::class, 'funeral_package_id');
    }

    public function quote(): BelongsTo
    {
        return $this->belongsTo(Quote::class);
    }

    public function invoices(): HasMany
    {
        return $this->hasMany(Invoice::class);
    }

    public function trips(): HasMany
    {
        return $this->hasMany(Trip::class);
    }

    public function events(): HasMany
    {
        return $this->hasMany(CalendarEvent::class);
    }
}
