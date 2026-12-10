import { Head, router } from '@inertiajs/react';
import { Copy, Pencil, Plus, Printer, Search, Shield, ShieldAlert, ShieldCheck, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import {
    Badge,
    Button,
    Card,
    Checkbox,
    EmptyState,
    Field,
    Modal,
    PageHeader,
    Td,
    Th,
    TableShell,
    dateES,
    deleteRecord,
    toneForStatus,
} from '@/components/funeraria/ui';

type IntegrityState = 'protegido' | 'alterado' | 'sin_sello';

type Integrity = {
    algorithm: string;
    state: IntegrityState;
    hash: string;
    stored_hash: string | null;
    short_hash: string;
    sealed_at: string | null;
    fields: string[];
};

type Service = {
    id: number;
    uuid: string;
    print_url?: string;
    code: string;
    service_date: string;
    deceased_name: string;
    contractor_name: string | null;
    contractor_email: string | null;
    product_id: number | null;
    funeral_package_id: number | null;
    quote_id: number | null;
    package: { id: number; name: string; code: string } | null;
    quote: { id: number; folio: string } | null;
    viewing_room: string | null;
    status: string;
    notes: string | null;
    product: { id: number; name: string } | null;
    integrity: Integrity;
};

type Props = {
    services: Service[];
    products: Array<{ id: number; name: string; category: string; stock: number }>;
    statuses: string[];
    rooms: string[];
    filters: { search?: string; status?: string };
};

type FormState = {
    service_date: string;
    deceased_name: string;
    contractor_name: string;
    contractor_email: string;
    product_id: string;
    viewing_room: string;
    status: string;
    notes: string;
    send_email: boolean;
};

const emptyForm = (statuses: string[], rooms: string[]): FormState => ({
    service_date: new Date().toISOString().slice(0, 10),
    deceased_name: '',
    contractor_name: '',
    contractor_email: '',
    product_id: '',
    viewing_room: rooms[0] ?? '',
    status: statuses[0] ?? 'En curso',
    notes: '',
    send_email: false,
});

function IntegrityBadge({ state }: { state: IntegrityState }) {
    const meta = {
        protegido: { label: 'Protegido', tone: 'green', Icon: ShieldCheck },
        alterado: { label: 'Alterado', tone: 'red', Icon: ShieldAlert },
        sin_sello: { label: 'Sin sello', tone: 'gray', Icon: Shield },
    }[state];

    return (
        <Badge tone={meta.tone}>
            <meta.Icon className="mr-1 size-3" />
            {meta.label}
        </Badge>
    );
}

export default function Services({ services, products, statuses, rooms, filters }: Props) {
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState<Service | null>(null);
    const [integrityService, setIntegrityService] = useState<Service | null>(null);
    const [form, setForm] = useState<FormState>(emptyForm(statuses, rooms));
    const [search, setSearch] = useState(filters.search ?? '');
    const [status, setStatus] = useState(filters.status ?? '');

    const copyHash = async (hash: string) => {
        try {
            await navigator.clipboard.writeText(hash);
            toast.success('Hash SHA-256 copiado al portapapeles.');
        } catch {
            toast.error('No se pudo copiar el hash.');
        }
    };

    const openCreate = () => {
        setEditing(null);
        setForm(emptyForm(statuses, rooms));
        setOpen(true);
    };

    const openEdit = (service: Service) => {
        setEditing(service);
        setForm({
            service_date: service.service_date.slice(0, 10),
            deceased_name: service.deceased_name,
            contractor_name: service.contractor_name ?? '',
            contractor_email: service.contractor_email ?? '',
            product_id: service.product_id ? String(service.product_id) : '',
            viewing_room: service.viewing_room ?? rooms[0] ?? '',
            status: service.status,
            notes: service.notes ?? '',
            send_email: false,
        });
        setOpen(true);
    };

    const submit = () => {
        const data = {
            ...form,
            product_id: form.product_id || null,
            send_email: form.send_email,
        };
        const options = { preserveScroll: true, onSuccess: () => setOpen(false) };
        if (editing) router.put(`/expedientes/${editing.uuid}`, data, options);
        else router.post('/expedientes', data, options);
    };

    const applyFilters = () => {
        router.get('/expedientes', { search, status: status || undefined }, { preserveState: true });
    };

    return (
        <>
            <Head title="Expedientes" />
            <div className="p-4 sm:p-6 lg:p-8">
                <PageHeader
                    title="Expedientes de Servicios Funerarios"
                    subtitle="Folio correlativo, fecha, fallecido/a, contratante, producto y estado del servicio."
                    actions={<Button onClick={openCreate}><Plus className="size-4" /> Nuevo expediente</Button>}
                />

                                <div className="mb-5 rounded-lg border border-[#e5dfd5] bg-[#faf8f5] p-3 text-sm text-[#6f6878]">
                    Para facturar, emita la boleta desde este expediente o desde la reserva correspondiente. El orden es reserva → abonos → pago total → emisión de boleta.
                </div>

                <Card className="mb-5">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                        <Field label="Buscar por folio, fallecido o contratante" className="flex-1">
                            <div className="relative">
                                <Search className="absolute top-2.5 left-3 size-4 text-[#a49cac]" />
                                <input
                                    className="funeraria-input pl-9"
                                    value={search}
                                    onChange={(e) => setSearch(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && applyFilters()}
                                    placeholder="Ej.: SRV-00001 o nombre"
                                />
                            </div>
                        </Field>
                        <Field label="Estado" className="sm:w-64">
                            <select className="funeraria-input" value={status} onChange={(e) => setStatus(e.target.value)}>
                                <option value="">Todos los estados</option>
                                {statuses.map((item) => <option key={item}>{item}</option>)}
                            </select>
                        </Field>
                        <Button onClick={applyFilters}>Filtrar</Button>
                    </div>
                </Card>

                <Card padded={false}>
                    {services.length === 0 ? (
                        <div className="p-5"><EmptyState message="No hay expedientes que coincidan con la búsqueda." /></div>
                    ) : (
                        <TableShell>
                            <thead>
                                <tr>
                                    <Th>Folio</Th>
                                    <Th>Fecha</Th>
                                    <Th>Fallecido/a</Th>
                                    <Th>Contratante</Th>
                                    <Th>Producto</Th>
                                    <Th>Origen</Th>
                                    <Th>Sala</Th>
                                    <Th>Estado</Th>
                                    <Th>Integridad</Th>
                                    <Th>Acciones</Th>
                                </tr>
                            </thead>
                            <tbody>
                                {services.map((service) => (
                                    <tr key={service.uuid}>
                                        <Td className="font-medium text-[#5a4a86]">{service.code}</Td>
                                        <Td>{dateES(service.service_date)}</Td>
                                        <Td className="font-medium">{service.deceased_name}</Td>
                                        <Td className="text-[#7a7285]">{service.contractor_name ?? 'â€”'}</Td>
                                        <Td className="text-[#7a7285]">{service.product?.name ?? 'â€”'}</Td>
                                        <Td className="text-[#7a7285]">
                                            {service.package?.name ?? service.quote?.folio ?? 'â€”'}
                                        </Td>
                                        <Td className="text-[#7a7285]">{service.viewing_room ?? 'â€”'}</Td>
                                        <Td><Badge tone={toneForStatus(service.status)}>{service.status}</Badge></Td>
                                        <Td>
                                            <div className="flex items-center gap-1">
                                                <button
                                                    type="button"
                                                    onClick={() => setIntegrityService(service)}
                                                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-md px-1 py-0.5 hover:bg-[#f1ecf8]"
                                                    title="Ver detalle de integridad"
                                                >
                                                    <IntegrityBadge state={service.integrity.state} />
                                                    <code className="font-mono text-[11px] text-[#7a7285]">
                                                        {service.integrity.short_hash}â€¦
                                                    </code>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => copyHash(service.integrity.hash)}
                                                    className="cursor-pointer rounded-md p-1 text-[#8b8495] hover:bg-[#f1ecf8] hover:text-[#5a4a86]"
                                                    title="Copiar hash completo"
                                                >
                                                    <Copy className="size-3.5" />
                                                </button>
                                            </div>
                                        </Td>
                                        <Td>
                                            <div className="flex gap-1">
                                                <Button variant="ghost" title="Ver orden imprimible" onClick={() => window.open(service.print_url ?? `/expedientes/${service.uuid}/imprimir`, '_blank')}><Printer className="size-4" /></Button>
                                                <Button variant="ghost" title="Editar" onClick={() => openEdit(service)}><Pencil className="size-4" /></Button>
                                                <Button variant="ghost" title="Eliminar" onClick={() => deleteRecord(`/expedientes/${service.uuid}`, '¿Eliminar este expediente?')}><Trash2 className="size-4" /></Button>
                                            </div>
                                        </Td>
                                    </tr>
                                ))}
                            </tbody>
                        </TableShell>
                    )}
                </Card>
            </div>

            <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Editar expediente' : 'Nuevo expediente'} wide>
                <form onSubmit={(event) => { event.preventDefault(); submit(); }} className="space-y-5">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Fecha de servicio">
                            <input type="date" className="funeraria-input" value={form.service_date} onChange={(e) => setForm({ ...form, service_date: e.target.value })} required />
                        </Field>
                        <Field label="Estado">
                            <select className="funeraria-input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                                {statuses.map((item) => <option key={item}>{item}</option>)}
                            </select>
                        </Field>
                        <Field label="Nombre del fallecido/a" className="sm:col-span-2">
                            <input className="funeraria-input" value={form.deceased_name} onChange={(e) => setForm({ ...form, deceased_name: e.target.value })} required />
                        </Field>
                        <Field label="Nombre del contratante (opcional)">
                            <input className="funeraria-input" value={form.contractor_name} onChange={(e) => setForm({ ...form, contractor_name: e.target.value })} />
                        </Field>
                        <Field label="Correo del contratante (opcional)">
                            <input type="email" className="funeraria-input" value={form.contractor_email} onChange={(e) => setForm({ ...form, contractor_email: e.target.value })} />
                        </Field>
                        <Field label="Producto asignado">
                            <select className="funeraria-input" value={form.product_id} onChange={(e) => setForm({ ...form, product_id: e.target.value })}>
                                <option value="">Sin producto asignado</option>
                                {products.map((product) => <option key={product.id} value={product.id}>{product.name} · stock {product.stock}</option>)}
                            </select>
                        </Field>
                        <Field label="Sala velatoria">
                            <select className="funeraria-input" value={form.viewing_room} onChange={(e) => setForm({ ...form, viewing_room: e.target.value })}>
                                <option value="">Sin sala</option>
                                {rooms.map((room) => <option key={room}>{room}</option>)}
                            </select>
                        </Field>
                        <Field label="Observaciones (opcional)" className="sm:col-span-2">
                            <textarea rows={3} className="funeraria-input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
                        </Field>
                    </div>
                    <div className="rounded-lg border border-[#e5dfd5] bg-[#faf8f5] p-3">
                        <Checkbox
                            checked={form.send_email}
                            onChange={(value) => setForm({ ...form, send_email: value })}
                            label="Enviar copia de la orden de servicio al correo del contratante (opcional)"
                        />
                        <p className="mt-1 pl-6 text-xs text-[#8b8495]">Si el correo falla, el expediente igualmente se guarda.</p>
                    </div>
                    <div className="flex justify-end gap-2 border-t border-[#e5dfd5] pt-4">
                        <Button variant="light" onClick={() => setOpen(false)}>Cancelar</Button>
                        <Button type="submit">{editing ? 'Guardar cambios' : 'Crear expediente'}</Button>
                    </div>
                </form>
            </Modal>

            <Modal
                open={Boolean(integrityService)}
                onClose={() => setIntegrityService(null)}
                title={integrityService ? `Integridad del expediente ${integrityService.code}` : 'Integridad del expediente'}
                wide
            >
                {integrityService && (
                    <div className="space-y-5">
                        <div className="flex flex-wrap items-center gap-3">
                            <IntegrityBadge state={integrityService.integrity.state} />
                            <span className="text-xs text-[#8b8495]">Algoritmo {integrityService.integrity.algorithm}</span>
                            {integrityService.integrity.sealed_at && (
                                <span className="text-xs text-[#8b8495]">
                                    Último sellado: {dateES(integrityService.integrity.sealed_at)}
                                </span>
                            )}
                        </div>

                        <div>
                            <p className="mb-1.5 text-xs font-medium text-[#5f576e]">Huella SHA-256 completa</p>
                            <div className="flex items-start gap-2 rounded-lg border border-[#e5dfd5] bg-[#faf8f5] p-3">
                                <code className="min-w-0 flex-1 break-all font-mono text-xs leading-relaxed text-[#2d2542]">
                                    {integrityService.integrity.hash}
                                </code>
                                <Button
                                    variant="ghost"
                                    title="Copiar hash completo"
                                    onClick={() => copyHash(integrityService.integrity.hash)}
                                >
                                    <Copy className="size-4" />
                                </Button>
                            </div>
                        </div>

                        {integrityService.integrity.state === 'alterado' && integrityService.integrity.stored_hash && (
                            <div className="rounded-lg border border-[#f0cccc] bg-[#fbeaea] p-4 text-sm text-[#9b4148]">
                                <p className="font-semibold">La huella almacenada no coincide con los datos actuales.</p>
                                <p className="mt-2 text-xs">Sello original:</p>
                                <code className="mt-1 block break-all font-mono text-[11px]">
                                    {integrityService.integrity.stored_hash}
                                </code>
                            </div>
                        )}

                        <div className="rounded-lg border border-[#ddd3ef] bg-[#fcfbfe] p-4 text-sm text-[#5f576e]">
                            <p className="font-semibold text-[#5a4a86]">¿Cómo protege este sello al expediente?</p>
                            <p className="mt-2 leading-relaxed">
                                El sistema calcula una huella SHA-256 con los datos clave del expediente. Si un registro
                                se modifica fuera del sistema, la huella deja de coincidir y el expediente se marca como{' '}
                                <strong>Alterado</strong>. Los cambios realizados desde el sistema renuevan el sello
                                automáticamente.
                            </p>
                            <p className="mt-2 text-xs leading-relaxed text-[#8b8495]">
                                El hash no cifra el contenido: verifica su integridad. Campos incluidos:{' '}
                                {integrityService.integrity.fields.join(', ')}.
                            </p>
                        </div>
                    </div>
                )}
            </Modal>
        </>
    );
}



