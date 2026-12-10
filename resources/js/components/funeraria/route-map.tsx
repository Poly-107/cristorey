import { ExternalLink, MapPin, Navigation } from 'lucide-react';

type TripLike = {
    origin?: string | null;
    destination: string;
    waypoints?: string[] | null;
    status?: string;
    start_time?: string | null;
    end_time?: string | null;
    origin_lat?: number | null;
    origin_lng?: number | null;
    destination_lat?: number | null;
    destination_lng?: number | null;
};

function coord(value: number | null | undefined, fallback: string): string {
    return typeof value === 'number' && !Number.isNaN(value) ? `${value},${value === 0 ? 0 : value}` : fallback;
}

function pointToParam(lat: number | null | undefined, lng: number | null | undefined, address: string | null | undefined): string {
    if (typeof lat === 'number' && typeof lng === 'number' && !Number.isNaN(lat) && !Number.isNaN(lng)) {
        return `${lat},${lng}`;
    }
    return (address ?? '').trim();
}

export function googleMapsDirectionsUrl(trip: TripLike, fallbackOrigin = 'Funeraria Cristo Rey, Temuco, Chile'): string {
    const origin = pointToParam(trip.origin_lat, trip.origin_lng, trip.origin || fallbackOrigin);
    const destination = pointToParam(trip.destination_lat, trip.destination_lng, trip.destination);
    const waypoints = (trip.waypoints ?? []).map((w) => w.trim()).filter(Boolean);
    const params = new URLSearchParams({
        api: '1',
        origin,
        destination,
        travelmode: 'driving',
    });
    if (waypoints.length > 0) params.set('waypoints', waypoints.join('|'));
    return `https://www.google.com/maps/dir/?${params.toString()}`;
}

export function googleMapsEmbedUrl(trip: TripLike, fallbackOrigin = 'Funeraria Cristo Rey, Temuco, Chile'): string {
    const origin = pointToParam(trip.origin_lat, trip.origin_lng, trip.origin || fallbackOrigin);
    const destination = pointToParam(trip.destination_lat, trip.destination_lng, trip.destination);
    const waypoints = (trip.waypoints ?? []).map((w) => w.trim()).filter(Boolean);
    // Public embed output (no API key) — sufficient for route preview in admin panel.
    const q = waypoints.length > 0
        ? `${origin} to ${waypoints.join(' to ')} to ${destination}`
        : `${origin} to ${destination}`;
    const params = new URLSearchParams({ output: 'embed', q });
    // Use the legacy embed-friendly query format.
    return `https://www.google.com/maps?${params.toString()}`;
}

export function googleMapsSearchUrl(place: string): string {
    return `https://www.google.com/maps/search/?${new URLSearchParams({ api: '1', query: place }).toString()}`;
}

export function RouteMapPanel({
    trip,
    baseOrigin,
}: {
    trip: TripLike | null;
    baseOrigin: string;
}) {
    if (!trip) {
        return (
            <div className="flex h-full min-h-[320px] items-center justify-center rounded-xl border border-dashed border-[#d8d0c5] bg-[#faf8f5] p-6 text-center text-sm text-[#8b8495]">
                Selecciona un recorrido para ver su ruta y seguimiento en el mapa.
            </div>
        );
    }

    const origin = trip.origin || baseOrigin;
    const directionsUrl = googleMapsDirectionsUrl(trip, baseOrigin);
    const embedUrl = googleMapsEmbedUrl(trip, baseOrigin);
    const waypoints = (trip.waypoints ?? []).filter((w) => w.trim());

    return (
        <div className="space-y-3">
            <div className="overflow-hidden rounded-xl border border-[#e5dfd5] bg-[#f7f4ef]">
                <iframe
                    title={`Mapa ruta ${trip.destination}`}
                    src={embedUrl}
                    className="h-[340px] w-full border-0"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-[#e5dfd5] bg-[#faf8f5] p-3 text-sm">
                    <p className="flex items-center gap-2 font-medium text-[#2d2542]"><MapPin className="size-4 text-[#7b68ae]" /> Ruta</p>
                    <div className="mt-2 space-y-1.5 text-[#5f576e]">
                        <p><span className="font-medium text-[#2d2542]">Origen:</span> {origin}</p>
                        {waypoints.map((point, i) => (
                            <p key={`${point}-${i}`}><span className="font-medium text-[#2d2542]">Parada {i + 1}:</span> {point}</p>
                        ))}
                        <p><span className="font-medium text-[#2d2542]">Destino:</span> {trip.destination}</p>
                    </div>
                </div>
                <div className="rounded-lg border border-[#e5dfd5] bg-[#faf8f5] p-3 text-sm">
                    <p className="flex items-center gap-2 font-medium text-[#2d2542]"><Navigation className="size-4 text-[#7b68ae]" /> Seguimiento</p>
                    <div className="mt-2 space-y-1.5 text-[#5f576e]">
                        <p><span className="font-medium text-[#2d2542]">Estado:</span> {trip.status ?? 'Programado'}</p>
                        <p><span className="font-medium text-[#2d2542]">Salida:</span> {trip.start_time ?? 'Por definir'}</p>
                        <p><span className="font-medium text-[#2d2542]">Llegada:</span> {trip.end_time ?? (trip.status === 'En curso' ? 'En ruta' : 'Pendiente')}</p>
                        <p className="text-xs text-[#8b8495]">El seguimiento operativo se actualiza con los estados del recorrido (Programado / En curso / Finalizado).</p>
                    </div>
                </div>
            </div>

            <div className="flex flex-wrap gap-2">
                <a
                    href={directionsUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg border border-[#7b68ae] bg-[#7b68ae] px-3 py-2 text-sm font-medium text-white hover:bg-[#69579b]"
                >
                    <Navigation className="size-4" /> Abrir ruta en Google Maps
                </a>
                <a
                    href={googleMapsSearchUrl(trip.destination)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 rounded-lg border border-[#e5dfd5] bg-white px-3 py-2 text-sm font-medium text-[#5a4a86] hover:bg-[#f1ecf8]"
                >
                    <ExternalLink className="size-4" /> Ver destino en mapa
                </a>
            </div>
        </div>
    );
}
