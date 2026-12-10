<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('donations', function (Blueprint $table) {
            $table->id();
            $table->string('beneficiary_name');
            $table->string('beneficiary_type')->default('Equipo deportivo');
            $table->string('contribution_type')->default('Auspicio');
            $table->unsignedInteger('amount_clp')->default(0);
            $table->date('donated_on');
            $table->string('status')->default('Entregado');
            $table->string('contact_name')->nullable();
            $table->string('contact_phone', 30)->nullable();
            $table->text('description')->nullable();
            $table->text('notes')->nullable();
            $table->boolean('active')->default(true);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('donations');
    }
};
