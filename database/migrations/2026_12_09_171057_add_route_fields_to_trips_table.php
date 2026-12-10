<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('trips', function (Blueprint $table) {
            $table->string('origin')->nullable()->after('service_id');
            $table->json('waypoints')->nullable()->after('destination');
            $table->string('contact_name')->nullable()->after('notes');
            $table->string('contact_phone', 30)->nullable()->after('contact_name');
            $table->decimal('origin_lat', 10, 7)->nullable()->after('contact_phone');
            $table->decimal('origin_lng', 10, 7)->nullable()->after('origin_lat');
            $table->decimal('destination_lat', 10, 7)->nullable()->after('origin_lng');
            $table->decimal('destination_lng', 10, 7)->nullable()->after('destination_lat');
        });
    }

    public function down(): void
    {
        Schema::table('trips', function (Blueprint $table) {
            $table->dropColumn([
                'origin',
                'waypoints',
                'contact_name',
                'contact_phone',
                'origin_lat',
                'origin_lng',
                'destination_lat',
                'destination_lng',
            ]);
        });
    }
};
