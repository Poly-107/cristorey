<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Agreement extends Model
{
    protected $fillable = [
        'institution_name',
        'beneficiaries',
        'discount_percent',
        'benefit_description',
        'contact_name',
        'contact_phone',
        'status',
        'starts_on',
        'ends_on',
        'notes',
        'active',
    ];

    protected function casts(): array
    {
        return [
            'discount_percent' => 'integer',
            'starts_on' => 'date',
            'ends_on' => 'date',
            'active' => 'boolean',
        ];
    }
}
