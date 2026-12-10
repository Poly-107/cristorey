<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('drivers', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('license_number')->nullable();
            $table->boolean('active')->default(true);
            $table->timestamps();
        });

        Schema::table('trips', function (Blueprint $table) {
            $table->unsignedBigInteger('fleet_driver_id')->nullable()->after('driver_id');
        });
    }

    public function down(): void
    {
        Schema::table('trips', function (Blueprint $table) {
            $table->dropColumn('fleet_driver_id');
        });
        Schema::dropIfExists('drivers');
    }
};
