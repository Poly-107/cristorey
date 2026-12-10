<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Str;

class Quote extends Model
{
    protected $fillable = [
        'folio', 'customer_name', 'customer_email', 'deceased_name',
        'service_date', 'funeral_package_id', 'status', 'total',
        'notes', 'contracted_at',
    ];

    protected function casts(): array
    {
        return [
            'service_date' => 'date',
            'total' => 'integer',
            'contracted_at' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        static::creating(function (Quote $quote): void {
            if (empty($quote->uuid)) {
                $quote->uuid = (string) Str::uuid();
            }
        });
    }

    public function getRouteKeyName(): string
    {
        return 'uuid';
    }

    public function items(): HasMany
    {
        return $this->hasMany(QuoteItem::class);
    }

    public function package(): BelongsTo
    {
        return $this->belongsTo(FuneralPackage::class, 'funeral_package_id');
    }

    public function service(): HasOne
    {
        return $this->hasOne(Service::class);
    }
}
