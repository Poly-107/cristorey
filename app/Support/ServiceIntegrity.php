<?php

namespace App\Support;

use App\Models\Service;

final class ServiceIntegrity
{
    public const ALGORITHM = 'SHA-256';

    /**
     * Datos canónicos que forman la huella del expediente.
     * El orden es intencional para que el hash sea reproducible.
     *
     * @return array<string, mixed>
     */
    public static function payload(Service $service): array
    {
        return [
            'id' => $service->id,
            'code' => $service->code,
            'service_date' => $service->service_date?->format('Y-m-d'),
            'deceased_name' => $service->deceased_name,
            'contractor_name' => $service->contractor_name,
            'contractor_email' => $service->contractor_email,
            'product_id' => $service->product_id,
            'funeral_package_id' => $service->funeral_package_id,
            'quote_id' => $service->quote_id,
            'viewing_room' => $service->viewing_room,
            'status' => $service->status,
            'notes' => $service->notes,
        ];
    }

    public static function hash(Service $service): string
    {
        return hash(
            'sha256',
            json_encode(self::payload($service), JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)
        );
    }

    /**
     * @return array{
     *     algorithm: string,
     *     state: string,
     *     hash: string,
     *     stored_hash: string|null,
     *     short_hash: string,
     *     sealed_at: string|null,
     *     fields: array<int, string>
     * }
     */
    public static function summary(Service $service): array
    {
        $current = self::hash($service);
        $stored = $service->integrity_hash;

        $state = match (true) {
            $stored === null => 'sin_sello',
            hash_equals($stored, $current) => 'protegido',
            default => 'alterado',
        };

        return [
            'algorithm' => self::ALGORITHM,
            'state' => $state,
            'hash' => $current,
            'stored_hash' => $stored,
            'short_hash' => substr($current, 0, 12),
            'sealed_at' => $service->integrity_sealed_at?->toIso8601String(),
            'fields' => array_keys(self::payload($service)),
        ];
    }
}
