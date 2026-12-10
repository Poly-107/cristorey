<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Donation extends Model
{
    protected $fillable = [
        'beneficiary_name',
        'beneficiary_type',
        'contribution_type',
        'amount_clp',
        'donated_on',
        'status',
        'contact_name',
        'contact_phone',
        'description',
        'notes',
        'active',
    ];

    protected function casts(): array
    {
        return [
            'donated_on' => 'date',
            'amount_clp' => 'integer',
            'active' => 'boolean',
        ];
    }
}
