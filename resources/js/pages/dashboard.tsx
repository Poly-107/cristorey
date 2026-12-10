import { Head, Link, usePage } from '@inertiajs/react';
import {
    Archive,
    CalendarDays,
    ClipboardList,
    FileText,
    HeartHandshake,
    Receipt,
    Truck,
    Users,
} from 'lucide-react';
import { Badge, Card, CardTitle, PageHeader, StatCard, clp, dateES, toneForStatus } from '@/components/funeraria/ui';
import { dashboard } from '@/routes';

type Props = {
    stats: { services: number; urgent: number; stock: number; reservations: number; invoices: number; quotes: number; trips_in_progress: number; trips_today: number; pending_reservations: number; pending_balance: number };
    byStatus: Record<string, number>;
    stockByCategory: Record<string, number>;
    criticalStock: Array<{ id: number; name: string; category: string; stock: number; min_stock: number }>;
    urgentServices: Array<{ id: number; code: string; deceased_name: string; service_date: string | null; status: string }>;
    financial: {
        invoices_total: number;
        payments_received: number;
        pending_balance: number;
        invoice_count: number;
        voided_count: number;
        active_users: number;
        low_stock: number;
        pending_absences: number;
        trips_in_progress: number;
        monthly: Record<string, number>;
        aging: Record<string, number>;
    } | null;
    donations: {
        total_count: number;
        active_count: number;
        total_amount: number;
        year_amount: number;
        teams_count: number;
        recent: Array<{ id: number; beneficiary_name: string; beneficiary_type: string; contribution_type: string; amount_clp: number; donated_on: string | null; status: string; active: boolean }>;
    } | null;
    upcoming: Array<{ id: number; title: string; type: string; event_date: string; start_time: string | null; location: string | null }>;
    myTrips: Array<{ id: number; destination: string; trip_date: string; start_time: string | null; status: string; vehicle: { name: string }; driver: { name: string } | null }>;
    recentServices: Array<{ id: number; code: string; deceased_name: string; service_date: string; status: string; viewing_room: string | null }>;
    constants: { statuses: string[]; categories: string[] };
};

function Bars({ data, total }: { data: Record<string, number | string>; total: number }) {
    const entries = Object.entries(data).map(([label, value]) => ({
        label,
        value,
        numeric: typeof value === 'number' ? value : Number(String(value).replace(/[^0-9.-]/g, '')) || 0,
    }));
    const max = Math.max(1, ...entries.map((entry) => entry.numeric));

    return (
        <div className="space-y-4">
            {entries.map(({ label, value, numeric }) => (
                <div key={label}>
                    <div className="mb-1.5 flex items-center justify-between text-sm">
                        <span className="text-[#5f576e]">{label}</span>
                        <span className="font-medium text-[#2d2542]">{value}</span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-[#f1ecf8]">
                        <div
                            className="h-full rounded-full bg-gradient-to-r from-[#7b68ae] to-[#a493ce]"
                            style={{ width: `${Math.max(3, (numeric / max) * 100)}%` }}
                        />
                    </div>
                </div>
            ))}
            {entries.length === 0 && <p className="text-sm text-[#8b8495]">Sin datos registrados.</p>}
            <p className="pt-1 text-xs text-[#8b8495]">Total considerado: {total}</p>
        </div>
    );
}

function monthLabel(key: string): string {
    return new Date(`${key}-01T12:00:00`).toLocaleDateString('es-CL', { month: 'short', year: '2-digit' });
}

export default function Dashboard({
    stats,
    byStatus,
    stockByCategory,
    criticalStock,
    urgentServices,
    financial,
    donations,
    upcoming,
    myTrips,
    recentServices,
}: Props) {
    const { roleLabel, can } = usePage().props;
    const isDriver = usePage().props.role === 'chofer';

    return (
        <>
            <Head title="Panel General" />
            <div className="p-4 sm:p-6 lg:p-8">
                <PageHeader
                    title={isDriver ? 'Mi hoja de ruta' : 'Panel General'}
                    subtitle={`Bienvenido/a al sistema de gestión — Perfil: ${roleLabel}`}
                    actions={
                        can.flota ? (
                            <Link
                                href="/flota"
                                className="inline-flex items-center gap-2 rounded-lg border border-[#e5dfd5] bg-white px-3 py-2 text-sm font-medium text-[#5a4a86] hover:bg-[#f1ecf8]"
                            >
                                <Truck className="size-4" /> Ver hoja de ruta
                            </Link>
                        ) : undefined
                    }
                />

                {!isDriver && (
                    <>
                        {/* 1) ARRIBA: alertas críticas y métricas operativas urgentes */}
                        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                            <StatCard label="Expedientes urgentes" value={stats.urgent} tone="amber" icon={<ClipboardList className="size-5" />} hint="Requieren atención inmediata" />
                            <StatCard label="Productos con stock crítico" value={criticalStock.length} tone="amber" icon={<Archive className="size-5" />} hint="En o bajo mínimo" />
                            <StatCard label="Traslados en curso" value={stats.trips_in_progress} tone="blue" icon={<Truck className="size-5" />} hint={`${stats.trips_today} programados hoy`} />
                            <StatCard label="Expedientes activos" value={stats.services} icon={<FileText className="size-5" />} hint={`${stats.pending_reservations} reservas en gestión`} />
                        </div>

                        <div className="mt-5 grid gap-5 lg:grid-cols-2">
                            <Card className="border-[#f0dfb5] bg-[#fffdfa]">
                                <CardTitle subtitle="Lo que necesita atención ahora">Alertas operativas</CardTitle>
                                <div className="space-y-3">
                                    {urgentServices.length === 0 && criticalStock.length === 0 && (
                                        <p className="text-sm text-[#8b8495]">No hay alertas críticas en este momento.</p>
                                    )}
                                    {urgentServices.map((service) => (
                                        <div key={`s-${service.id}`} className="flex items-center justify-between gap-3 rounded-lg border border-[#f0dfb5] bg-white p-3">
                                            <div>
                                                <p className="text-sm font-medium text-[#2d2542]">{service.deceased_name}</p>
                                                <p className="mt-0.5 text-xs text-[#8b8495]">{service.code} · {service.service_date ? dateES(service.service_date) : 'Sin fecha'}</p>
                                            </div>
                                            <Badge tone={toneForStatus(service.status)}>{service.status}</Badge>
                                        </div>
                                    ))}
                                    {criticalStock.map((item) => (
                                        <div key={`p-${item.id}`} className="flex items-center justify-between gap-3 rounded-lg border border-[#f0dfb5] bg-white p-3">
                                            <div>
                                                <p className="text-sm font-medium text-[#2d2542]">{item.name}</p>
                                                <p className="mt-0.5 text-xs text-[#8b8495]">{item.category} · mínimo {item.min_stock}</p>
                                            </div>
                                            <Badge tone={item.stock <= 0 ? 'red' : 'amber'}>Stock {item.stock}</Badge>
                                        </div>
                                    ))}
                                </div>
                            </Card>

                            <Card>
                                <CardTitle subtitle="Próximos velatorios, ceremonias y traslados">Agenda próxima</CardTitle>
                                <div className="space-y-3">
                                    {upcoming.length === 0 && <p className="text-sm text-[#8b8495]">No hay eventos próximos.</p>}
                                    {upcoming.map((event) => (
                                        <div key={event.id} className="flex items-center justify-between gap-3 rounded-lg border border-[#e5dfd5] p-3">
                                            <div>
                                                <p className="text-sm font-medium">{event.title}</p>
                                                <p className="mt-0.5 text-xs text-[#8b8495]">
                                                    {dateES(event.event_date)} · {event.start_time ?? '—'} · {event.location ?? 'Sin sala'}
                                                </p>
                                            </div>
                                            <Badge>{event.type}</Badge>
                                        </div>
                                    ))}
                                </div>
                            </Card>
                        </div>

                        {/* 2) AL MEDIO: gestión operativa y financiera principal */}
                        {financial && (
                            <Card className="mt-5 border-[#ddd3ef] bg-[#fcfbfe]">
                                <div className="mb-4 flex items-center gap-2">
                                    <Users className="size-5 text-[#7b68ae]" />
                                    <div>
                                        <h2 className="text-base font-semibold">Gestión financiera y operativa</h2>
                                        <p className="text-xs text-[#8b8495]">Resumen principal para gerencia</p>
                                    </div>
                                </div>
                                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                                    <StatCard label="Recaudación total" value={clp(financial.invoices_total)} icon={<Receipt className="size-5" />} hint={`${financial.invoice_count} boletas emitidas`} />
                                    <StatCard label="Abonos recibidos" value={clp(financial.payments_received)} tone="green" icon={<ClipboardList className="size-5" />} />
                                    <StatCard label="Saldos por cobrar" value={clp(financial.pending_balance)} tone="amber" icon={<FileText className="size-5" />} />
                                    <StatCard label="Colaboradores activos" value={financial.active_users} tone="blue" icon={<Users className="size-5" />} />
                                </div>
                                <div className="mt-4 grid gap-3 text-sm text-[#5f576e] sm:grid-cols-4">
                                    <p>Productos con stock bajo: <strong className="text-[#2d2542]">{financial.low_stock}</strong></p>
                                    <p>Ausencias pendientes: <strong className="text-[#2d2542]">{financial.pending_absences}</strong></p>
                                    <p>Recorridos en curso: <strong className="text-[#2d2542]">{financial.trips_in_progress}</strong></p>
                                    <p>Boletas anuladas: <strong className="text-[#2d2542]">{financial.voided_count}</strong></p>
                                </div>
                                <div className="mt-6 grid gap-5 lg:grid-cols-2">
                                    <Card>
                                        <CardTitle subtitle="Facturación de los últimos 6 meses">Evolución mensual</CardTitle>
                                        <Bars
                                            data={Object.fromEntries(Object.entries(financial.monthly).map(([key, value]) => [monthLabel(key), clp(value)]))}
                                            total={financial.invoices_total}
                                        />
                                    </Card>
                                    <Card>
                                        <CardTitle subtitle="Saldos por cobrar según antigüedad">Antigüedad de deuda</CardTitle>
                                        <Bars
                                            data={Object.fromEntries(Object.entries(financial.aging).map(([key, value]) => [key, clp(value)]))}
                                            total={financial.pending_balance}
                                        />
                                    </Card>
                                </div>
                            </Card>
                        )}

                        <div className="mt-5 grid gap-5 lg:grid-cols-2">
                            <Card>
                                <CardTitle subtitle="Distribución de los expedientes registrados">Expedientes por estado</CardTitle>
                                <Bars data={byStatus} total={stats.services} />
                            </Card>
                            <Card>
                                <CardTitle subtitle="Unidades disponibles por línea de producto">Stock por categoría</CardTitle>
                                <Bars data={stockByCategory} total={stats.stock} />
                            </Card>
                        </div>

                        {/* 3) ABAJO: información secundaria y complementaria */}
                        <div className="mt-5 grid gap-5 lg:grid-cols-2">
                            <Card>
                                <CardTitle subtitle="Últimos servicios registrados">Expedientes recientes</CardTitle>
                                <div className="space-y-3">
                                    {recentServices.length === 0 && <p className="text-sm text-[#8b8495]">No hay expedientes recientes.</p>}
                                    {recentServices.map((service) => (
                                        <div key={service.id} className="flex items-center justify-between gap-3 rounded-lg border border-[#e5dfd5] p-3">
                                            <div>
                                                <p className="text-sm font-medium">{service.deceased_name}</p>
                                                <p className="mt-0.5 text-xs text-[#8b8495]">
                                                    {service.code} · {dateES(service.service_date)} · {service.viewing_room ?? 'Sin sala'}
                                                </p>
                                            </div>
                                            <Badge tone={toneForStatus(service.status)}>{service.status}</Badge>
                                        </div>
                                    ))}
                                </div>
                            </Card>

                            {donations ? (
                                <Card>
                                    <div className="mb-4 flex items-start justify-between gap-3">
                                        <CardTitle subtitle="Auspicios y aportes a equipos/organizaciones">Donativos / Auspicios</CardTitle>
                                        {can.donaciones && <Link href="/donaciones" className="text-sm font-medium text-[#5a4a86] underline">Ver módulo</Link>}
                                    </div>
                                    <div className="mb-4 grid gap-3 sm:grid-cols-3">
                                        <div className="rounded-lg border border-[#e5dfd5] bg-[#faf8f5] p-3">
                                            <p className="text-xs text-[#8b8495]">Aporte del año</p>
                                            <p className="mt-1 text-lg font-semibold text-[#2d2542]">{clp(donations.year_amount)}</p>
                                        </div>
                                        <div className="rounded-lg border border-[#e5dfd5] bg-[#faf8f5] p-3">
                                            <p className="text-xs text-[#8b8495]">Total histórico</p>
                                            <p className="mt-1 text-lg font-semibold text-[#2d2542]">{clp(donations.total_amount)}</p>
                                        </div>
                                        <div className="rounded-lg border border-[#e5dfd5] bg-[#faf8f5] p-3">
                                            <p className="text-xs text-[#8b8495]">Equipos apoyados</p>
                                            <p className="mt-1 text-lg font-semibold text-[#2d2542]">{donations.teams_count}</p>
                                        </div>
                                    </div>
                                    <div className="space-y-3">
                                        {donations.recent.length === 0 && <p className="text-sm text-[#8b8495]">Aún no hay donativos/auspicios registrados.</p>}
                                        {donations.recent.map((d) => (
                                            <div key={d.id} className="flex items-center justify-between gap-3 rounded-lg border border-[#e5dfd5] p-3">
                                                <div>
                                                    <p className="text-sm font-medium">{d.beneficiary_name}</p>
                                                    <p className="mt-0.5 text-xs text-[#8b8495]">{d.contribution_type} · {d.donated_on ? dateES(d.donated_on) : '—'}</p>
                                                </div>
                                                <div className="text-right">
                                                    <p className="text-sm font-medium text-[#2d2542]">{d.amount_clp > 0 ? clp(d.amount_clp) : 'En especie'}</p>
                                                    <Badge tone={!d.active ? 'gray' : toneForStatus(d.status)}>{d.active ? d.status : 'Inactivo'}</Badge>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </Card>
                            ) : (
                                <Card>
                                    <CardTitle subtitle="Accesos de consulta rápida">Módulos disponibles</CardTitle>
                                    <div className="grid gap-2 text-sm sm:grid-cols-2">
                                        {can.calendario && <Link className="rounded-lg border border-[#e5dfd5] p-3 hover:bg-[#f8f6fb]" href="/calendario"><CalendarDays className="mb-1 size-4 text-[#7b68ae]" />Calendario</Link>}
                                        {can.flota && <Link className="rounded-lg border border-[#e5dfd5] p-3 hover:bg-[#f8f6fb]" href="/flota"><Truck className="mb-1 size-4 text-[#7b68ae]" />Hoja de ruta</Link>}
                                        {can.reservas && <Link className="rounded-lg border border-[#e5dfd5] p-3 hover:bg-[#f8f6fb]" href="/reservas"><ClipboardList className="mb-1 size-4 text-[#7b68ae]" />Reservas</Link>}
                                        {can.servicios && <Link className="rounded-lg border border-[#e5dfd5] p-3 hover:bg-[#f8f6fb]" href="/servicios"><HeartHandshake className="mb-1 size-4 text-[#7b68ae]" />Servicios</Link>}
                                    </div>
                                </Card>
                            )}
                        </div>
                    </>
                )}

                {isDriver && (
                    <div className="mt-5 grid gap-5 lg:grid-cols-2">
                        <Card>
                            <CardTitle subtitle="Traslados programados para hoy">Mis recorridos de hoy</CardTitle>
                            <div className="space-y-3">
                                {myTrips.length === 0 && <p className="text-sm text-[#8b8495]">No hay recorridos para hoy.</p>}
                                {myTrips.map((trip) => (
                                    <div key={trip.id} className="flex items-center justify-between gap-3 rounded-lg border border-[#e5dfd5] p-3">
                                        <div>
                                            <p className="text-sm font-medium">{trip.destination}</p>
                                            <p className="mt-0.5 text-xs text-[#8b8495]">
                                                {trip.vehicle.name} · {trip.start_time ?? 'Hora por definir'} · {trip.driver?.name ?? 'Sin chofer'}
                                            </p>
                                        </div>
                                        <Badge tone={toneForStatus(trip.status)}>{trip.status}</Badge>
                                    </div>
                                ))}
                            </div>
                        </Card>
                    </div>
                )}
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [{ title: 'Panel General', href: dashboard().url }],
};
