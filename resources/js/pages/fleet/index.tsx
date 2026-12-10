import { Head, router, usePage } from '@inertiajs/react';
import { CarFront, CirclePlay, ExternalLink, Flag, MapPinned, Navigation, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
    Badge,
    Button,
    Card,
    CardTitle,
    EmptyState,
    Field,
    Modal,
    PageHeader,
    StatCard,
    TableShell,
    Td,
    Th,
    dateES,
    deleteRecord,
    toneForStatus,
} from '@/components/funeraria/ui';
import { RouteMapPanel, googleMapsDirectionsUrl } from '@/components/funeraria/route-map';

type Vehicle = { id: number; name: string; plate: string; type: string; capacity: number; status: string };
type Trip = {
    id: number;
    vehicle_id: number;
    driver_id: number | null;
    origin: string | null;
    destination: string;
    waypoints: string[] | null;
    trip_date: string;
    start_time: string | null;
    end_time: string | null;
    status: string;
    notes: string | null;
    contact_name: string | null;
    contact_phone: string | null;
    vehicle: Vehicle;
    driver: { id: number; name: string } | null;
    service: { id: number; code: string; deceased_name: string } | null;
};

type Props = {
    vehicles: Vehicle[];
    trips: Trip[];
    drivers: Array<{ id: number; name: string; role: string }>;
    services: Array<{ id: number; code: string; deceased_name: string }>;
    date: string;
    statuses: string[];
    isDriver: boolean;
    baseOrigin: string;
};

export default function Fleet({ vehicles, trips, drivers, services, date, isDriver, baseOrigin }: Props) {
    const page = usePage<{ auth: { user: { id: number } }; errors: Record<string, string> }>();
    const auth = (page.props as any).auth;
    const errors = (page.props as any).errors ?? {};
    const [vehicleOpen, setVehicleOpen] = useState(false);
    const [tripOpen, setTripOpen] = useState(false);
    const [selectedTripId, setSelectedTripId] = useState<number | null>(trips[0]?.id ?? null);
    const [vehicleForm, setVehicleForm] = useState({ name: '', plate: '', type: 'Carroza', capacity: '4' });
    const [tripForm, setTripForm] = useState({
        vehicle_id: vehicles[0] ? String(vehicles[0].id) : '',
        driver_id: drivers[0] ? String(drivers[0].id) : '',
        service_id: '',
        origin: baseOrigin,
        destination: '',
        waypoint1: '',
        waypoint2: '',
        trip_date: date,
        start_time: '',
        end_time: '',
        contact_name: '',
        contact_phone: '',
        notes: '',
    });

    const selectedTrip = useMemo(() => trips.find((t) => t.id === selectedTripId) ?? trips[0] ?? null, [trips, selectedTripId]);
    const inProgress = trips.filter((trip) => trip.status === 'En curso').length;

    const saveVehicle = () => {
        router.post('/flota/vehiculos', vehicleForm, { preserveScroll: true, onSuccess: () => setVehicleOpen(false) });
    };

    const saveTrip = () => {
        router.post('/flota/recorridos', {
            vehicle_id: tripForm.vehicle_id,
            driver_id: tripForm.driver_id || null,
            service_id: tripForm.service_id || null,
            origin: tripForm.origin || null,
            destination: tripForm.destination,
            waypoints: [tripForm.waypoint1, tripForm.waypoint2].filter((v) => v.trim()),
            trip_date: tripForm.trip_date,
            start_time: tripForm.start_time || null,
            end_time: tripForm.end_time || null,
            contact_name: tripForm.contact_name || null,
            contact_phone: tripForm.contact_phone || null,
            notes: tripForm.notes || null,
        }, {
            preserveScroll: true,
            onSuccess: () => {
                setTripOpen(false);
                setTripForm((f) => ({ ...f, destination: '', waypoint1: '', waypoint2: '', notes: '', contact_name: '', contact_phone: '', service_id: '', start_time: '', end_time: '' }));
            },
        });
    };

    return (
        <>
            <Head title="Hoja de Ruta de Flota" />
            <div className="p-4 sm:p-6 lg:p-8">
                <PageHeader
                    title="Hoja de Ruta de Flota"
                    subtitle={isDriver
                        ? 'Sus recorridos asignados: revise la ruta en Google Maps e inicie/finalice cada traslado.'
                        : 'Planifique traslados, visualice rutas en mapa y abra el seguimiento en Google Maps para el equipo.'}
                    actions={
                        <>
                            <input
                                type="date"
                                className="funeraria-input w-auto"
                                value={date}
                                onChange={(e) => router.get('/flota', { date: e.target.value }, { preserveState: true })}
                            />
                            {!isDriver && (
                                <>
                                    <Button variant="light" onClick={() => setVehicleOpen(true)}><Plus className="size-4" /> Vehículo</Button>
                                    <Button onClick={() => setTripOpen(true)}><Plus className="size-4" /> Recorrido</Button>
                                </>
                            )}
                        </>
                    }
                />

                <div className="mb-5 grid gap-4 sm:grid-cols-3">
                    <StatCard label="Vehículos en flota" value={vehicles.length} icon={<CarFront className="size-5" />} />
                    <StatCard label="Recorridos del día" value={trips.length} tone="blue" icon={<Flag className="size-5" />} />
                    <StatCard label="Recorridos en curso" value={inProgress} tone="amber" icon={<CirclePlay className="size-5" />} />
                </div>

                <div className="grid gap-5 xl:grid-cols-5">
                    <Card className="xl:col-span-3">
                        <CardTitle subtitle={selectedTrip ? `Ruta seleccionada: ${selectedTrip.origin || baseOrigin} → ${selectedTrip.destination}` : 'Visualización de ruta y seguimiento'}>
                            Mapa y seguimiento de ruta
                        </CardTitle>
                        <RouteMapPanel trip={selectedTrip} baseOrigin={baseOrigin} />
                    </Card>

                    <Card className="xl:col-span-2">
                        <CardTitle subtitle="Estado actual de carrozas y vehículos">Flota disponible</CardTitle>
                        <div className="space-y-3">
                            {vehicles.length === 0 && <EmptyState message="No hay vehículos registrados." />}
                            {vehicles.map((vehicle) => (
                                <div key={vehicle.id} className="flex items-center justify-between rounded-lg border border-[#e5dfd5] p-3">
                                    <div>
                                        <p className="text-sm font-medium">{vehicle.name}</p>
                                        <p className="text-xs text-[#8b8495]">{vehicle.plate} · {vehicle.type} · {vehicle.capacity} pasajeros</p>
                                    </div>
                                    <Badge tone={toneForStatus(vehicle.status)}>{vehicle.status}</Badge>
                                </div>
                            ))}
                        </div>
                    </Card>
                </div>

                <Card padded={false} className="mt-5">
                    <div className="px-5 pt-5">
                        <CardTitle subtitle={`Recorridos programados para ${dateES(date)}. Selecciona uno para ver su mapa.`}>Detalle de recorridos</CardTitle>
                    </div>
                    {trips.length === 0 ? (
                        <div className="p-5"><EmptyState message="No hay recorridos para la fecha seleccionada." /></div>
                    ) : (
                        <TableShell>
                            <thead>
                                <tr>
                                    <Th>Vehículo / Chofer</Th>
                                    <Th>Ruta</Th>
                                    <Th>Horas</Th>
                                    <Th>Estado</Th>
                                    <Th>Acciones</Th>
                                </tr>
                            </thead>
                            <tbody>
                                {trips.map((trip) => {
                                    const selected = selectedTrip?.id === trip.id;
                                    const canOperate = !isDriver || trip.driver_id === auth.user.id;
                                    return (
                                        <tr key={trip.id} className={selected ? 'bg-[#f7f3fb]' : ''}>
                                            <Td className="font-medium">
                                                <button type="button" className="text-left" onClick={() => setSelectedTripId(trip.id)}>
                                                    <div>{trip.vehicle.name}</div>
                                                    <div className="text-xs font-normal text-[#8b8495]">{trip.driver?.name ?? 'Sin asignar'}{trip.service ? ` · ${trip.service.code}` : ''}</div>
                                                </button>
                                            </Td>
                                            <Td>
                                                <div className="max-w-[340px]">
                                                    <p className="text-xs text-[#8b8495]">{trip.origin || baseOrigin}</p>
                                                    <p className="font-medium text-[#2d2542]">→ {trip.destination}</p>
                                                    {(trip.waypoints ?? []).length > 0 && <p className="text-xs text-[#8b8495]">Paradas: {(trip.waypoints ?? []).join(' · ')}</p>}
                                                </div>
                                            </Td>
                                            <Td className="text-[#7a7285]">{trip.start_time ?? '-'} / {trip.end_time ?? '-'}</Td>
                                            <Td><Badge tone={toneForStatus(trip.status)}>{trip.status}</Badge></Td>
                                            <Td>
                                                <div className="flex flex-wrap gap-1">
                                                    <Button variant="ghost" title="Ver ruta en mapa" onClick={() => setSelectedTripId(trip.id)}><MapPinned className="size-4" /></Button>
                                                    <a className="inline-flex items-center justify-center rounded-lg border border-transparent px-2 py-2 text-[#6f6878] hover:bg-[#f1ecf8]" title="Abrir en Google Maps" href={googleMapsDirectionsUrl(trip, baseOrigin)} target="_blank" rel="noreferrer">
                                                        <ExternalLink className="size-4" />
                                                    </a>
                                                    {canOperate && trip.status !== 'En curso' && trip.status !== 'Finalizado' && (
                                                        <Button variant="light" title="Iniciar recorrido" onClick={() => router.post(`/flota/recorridos/${trip.id}/iniciar`, {}, { preserveScroll: true })}>
                                                            <CirclePlay className="size-4" /> Iniciar
                                                        </Button>
                                                    )}
                                                    {canOperate && trip.status === 'En curso' && (
                                                        <Button title="Finalizar recorrido" onClick={() => router.post(`/flota/recorridos/${trip.id}/finalizar`, {}, { preserveScroll: true })}>
                                                            <Flag className="size-4" /> Finalizar
                                                        </Button>
                                                    )}
                                                    {!isDriver && (
                                                        <Button variant="ghost" title="Eliminar" onClick={() => deleteRecord(`/flota/recorridos/${trip.id}`, '¿Eliminar este recorrido?')}><Trash2 className="size-4" /></Button>
                                                    )}
                                                </div>
                                            </Td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </TableShell>
                    )}
                </Card>

                {selectedTrip && (
                    <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-[#7a7285]">
                        <Navigation className="size-3.5" />
                        <span>Ruta seleccionada: <strong className="text-[#2d2542]">{selectedTrip.origin || baseOrigin} → {selectedTrip.destination}</strong></span>
                        <a className="font-medium text-[#5a4a86] underline" href={googleMapsDirectionsUrl(selectedTrip, baseOrigin)} target="_blank" rel="noreferrer">Abrir seguimiento en Google Maps</a>
                    </div>
                )}
            </div>

            <Modal open={vehicleOpen} onClose={() => setVehicleOpen(false)} title="Agregar vehículo a la flota">
                <form onSubmit={(e) => { e.preventDefault(); saveVehicle(); }} className="space-y-4">
                    <Field label="Nombre"><input className="funeraria-input" value={vehicleForm.name} onChange={(e) => setVehicleForm({ ...vehicleForm, name: e.target.value })} required /></Field>
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Patente"><input className="funeraria-input" value={vehicleForm.plate} onChange={(e) => setVehicleForm({ ...vehicleForm, plate: e.target.value })} required /></Field>
                        <Field label="Tipo"><input className="funeraria-input" value={vehicleForm.type} onChange={(e) => setVehicleForm({ ...vehicleForm, type: e.target.value })} required /></Field>
                        <Field label="Capacidad"><input type="number" min={1} className="funeraria-input" value={vehicleForm.capacity} onChange={(e) => setVehicleForm({ ...vehicleForm, capacity: e.target.value })} required /></Field>
                    </div>
                    <div className="flex justify-end gap-2 border-t border-[#e5dfd5] pt-4">
                        <Button variant="light" onClick={() => setVehicleOpen(false)}>Cancelar</Button>
                        <Button type="submit">Agregar vehículo</Button>
                    </div>
                </form>
            </Modal>

            <Modal open={tripOpen} onClose={() => setTripOpen(false)} title="Programar recorrido" wide>
                <form onSubmit={(e) => { e.preventDefault(); saveTrip(); }} className="space-y-4">
                    {errors.schedule && <p className="rounded-lg border border-[#f0cccc] bg-[#fbeaea] px-3 py-2 text-sm text-[#9b4148]">{errors.schedule}</p>}
                    {errors.start_time && <p className="rounded-lg border border-[#f0cccc] bg-[#fbeaea] px-3 py-2 text-sm text-[#9b4148]">{errors.start_time}</p>}
                    {errors.end_time && <p className="rounded-lg border border-[#f0cccc] bg-[#fbeaea] px-3 py-2 text-sm text-[#9b4148]">{errors.end_time}</p>}
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Vehículo">
                            <select className="funeraria-input" value={tripForm.vehicle_id} onChange={(e) => setTripForm({ ...tripForm, vehicle_id: e.target.value })} required>
                                <option value="">Seleccione vehículo</option>
                                {vehicles.map((vehicle) => <option key={vehicle.id} value={vehicle.id}>{vehicle.name} · {vehicle.plate}</option>)}
                            </select>
                        </Field>
                        <Field label="Chofer">
                            <select className="funeraria-input" value={tripForm.driver_id} onChange={(e) => setTripForm({ ...tripForm, driver_id: e.target.value })}>
                                <option value="">Sin asignar</option>
                                {drivers.map((driver) => <option key={driver.id} value={driver.id}>{driver.name}</option>)}
                            </select>
                        </Field>
                        <Field label="Expediente (opcional)">
                            <select className="funeraria-input" value={tripForm.service_id} onChange={(e) => setTripForm({ ...tripForm, service_id: e.target.value })}>
                                <option value="">Sin vincular</option>
                                {services.map((service) => <option key={service.id} value={service.id}>{service.code} · {service.deceased_name}</option>)}
                            </select>
                        </Field>
                        <Field label="Fecha">
                            <input type="date" className="funeraria-input" value={tripForm.trip_date} onChange={(e) => setTripForm({ ...tripForm, trip_date: e.target.value })} required />
                        </Field>
                        <Field label="Origen (punto de salida)">
                            <input className="funeraria-input" value={tripForm.origin} onChange={(e) => setTripForm({ ...tripForm, origin: e.target.value })} placeholder="Funeraria, domicilio, hospital..." />
                        </Field>
                        <Field label="Destino">
                            <input className="funeraria-input" value={tripForm.destination} onChange={(e) => setTripForm({ ...tripForm, destination: e.target.value })} placeholder="Cementerio, iglesia, domicilio..." required />
                        </Field>
                        <Field label="Parada intermedia 1 (opcional)">
                            <input className="funeraria-input" value={tripForm.waypoint1} onChange={(e) => setTripForm({ ...tripForm, waypoint1: e.target.value })} placeholder="Iglesia / velatorio / domicilio" />
                        </Field>
                        <Field label="Parada intermedia 2 (opcional)">
                            <input className="funeraria-input" value={tripForm.waypoint2} onChange={(e) => setTripForm({ ...tripForm, waypoint2: e.target.value })} placeholder="Otra parada" />
                        </Field>
                        <Field label="Hora de inicio">
                            <input type="time" className="funeraria-input" value={tripForm.start_time} onChange={(e) => setTripForm({ ...tripForm, start_time: e.target.value })} required />
                        </Field>
                        <Field label="Hora de término estimada">
                            <input type="time" className="funeraria-input" value={tripForm.end_time} onChange={(e) => setTripForm({ ...tripForm, end_time: e.target.value })} required />
                        </Field>
                        <Field label="Contacto / responsable">
                            <input className="funeraria-input" value={tripForm.contact_name} onChange={(e) => setTripForm({ ...tripForm, contact_name: e.target.value })} placeholder="Nombre de contacto" />
                        </Field>
                        <Field label="Teléfono contacto">
                            <input className="funeraria-input" value={tripForm.contact_phone} onChange={(e) => setTripForm({ ...tripForm, contact_phone: e.target.value })} placeholder="+56 9 ..." />
                        </Field>
                        <Field label="Notas (opcional)" className="sm:col-span-2">
                            <textarea rows={2} className="funeraria-input" value={tripForm.notes} onChange={(e) => setTripForm({ ...tripForm, notes: e.target.value })} placeholder="Indicaciones de ruta, acceso, horario de ceremonia, etc." />
                        </Field>
                    </div>
                    <p className="text-xs text-[#8b8495]">Las horas de inicio y término se usan para evitar asignar el mismo vehículo o chofer en horarios que se solapen.</p>
                    <div className="flex justify-end gap-2 border-t border-[#e5dfd5] pt-4">
                        <Button variant="light" onClick={() => setTripOpen(false)}>Cancelar</Button>
                        <Button type="submit">Programar recorrido</Button>
                    </div>
                </form>
            </Modal>
        </>
    );
}
