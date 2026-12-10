<?php

return [
    /*
    |--------------------------------------------------------------------------
    | Valores de referencia de la funeraria
    |--------------------------------------------------------------------------
    */

    'uf_value' => (int) env('FUNERARIA_UF_VALUE', 39000),

    'afp_uf' => (int) env('FUNERARIA_AFP_UF', 15),

    // Punto base usado como origen por defecto al planificar traslados.
    'base_address' => env('FUNERARIA_BASE_ADDRESS', 'Funeraria Cristo Rey, Temuco, Chile'),
];
