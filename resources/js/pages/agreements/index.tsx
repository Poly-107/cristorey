import { Head, router } from '@inertiajs/react';
import { Handshake, Pencil, Plus, Power } from 'lucide-react';
import { useState } from 'react';
import {
    Badge,
    Button,
    Card,
    EmptyState,
    Field,
    Modal,
    PageHeader,
    StatCard,
    TableShell,
    Td,
    Th,
    dateES,
} from '@/components/funeraria/ui';

type Agreement = {
    id: number;
    institution_name: string;
    beneficiaries: string | null;
    discount_percent: number;
    benefit_description: string | null;
    contact_name: string | null;
    contact_phone: string | null;
    status: string;
    starts_on: string | null;
    ends_on: string | null;
    notes: string | null;
    active: boolean;
};

type Props = {
    agreements: Agreement[];
    filters: { q: string; status: string; active: string };
    summary: { total_count: number; active_count: number; avg_discount: number };
    statuses: string[];
};

type FormState = {
    institution_name: string;
    beneficiaries: string;
    discount_percent: string;
    benefit_description: string;
    contact_name: string;
    contact_phone: string;
    status: string;
    starts_on: string;
    ends_on: string;
    notes: string;
    active: boolean;
};

const emptyForm = (statuses: string[]): FormState => ({
    institution_name: '',
    beneficiaries: 'Socios y sus familias',
    discount_percent: '10',
    benefit_description: 'Descuento en planes y servicios funerarios',
    contact_name: '',
    contact_phone: '',
    status: statuses[0] ?? 'Activo',
    starts_on: '',
    ends_on: '',
    notes: '',
    active: true,
});

function tone(status: string, active: boolean): string {
    if (!active) return 'gray';
    if (status === 'Activo') return 'green';
    if (status === 'Suspendido') return 'red';
    return 'amber';
}

export default function Agreements({ agreements, filters, summary, statuses }: Props) {
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState<Agreement | null>(null);
    const [form, setForm] = useState<FormState>(emptyForm(statuses));
    const [query, setQuery] = useState(filters);

    const openCreate = () => {
        setEditing(null);
        setForm(emptyForm(statuses));
        setOpen(true);
    };

    const openEdit = (item: Agreement) => {
        setEditing(item);
        setForm({
            institution_name: item.institution_name,
            beneficiaries: item.beneficiaries ?? '',
            discount_percent: String(item.discount_percent ?? 0),
            benefit_description: item.benefit_description ?? '',
            contact_name: item.contact_name ?? '',
            contact_phone: item.contact_phone ?? '',
            status: item.status,
            starts_on: item.starts_on?.slice(0, 10) ?? '',
            ends_on: item.ends_on?.slice(0, 10) ?? '',
            notes: item.notes ?? '',
            active: item.active,
        });
        setOpen(true);
    };

    const submit = () => {
        const data = {
            ...form,
            discount_percent: form.discount_percent === '' ? 0 : Number(form.discount_percent),
            starts_on: form.starts_on || null,
            ends_on: form.ends_on || null,
        };
        const options = { preserveScroll: true, onSuccess: () => setOpen(false) };
        if (editing) router.put(`/convenios/${editing.id}`, data, options);
        else router.post('/convenios', data, options);
    };

    const applyFilters = () => {
        router.get('/convenios', query, { preserveState: true, preserveScroll: true, replace: true });
    };

    const toggleActive = (item: Agreement) => {
        if (!window.confirm(item.active ? '¿Desactivar este convenio? Se mantendrá en el historial.' : '¿Reactivar este convenio?')) return;
        router.patch(`/convenios/${item.id}/estado`, {}, { preserveScroll: true });
    };

    return (
        <>
            <Head title="Convenios" />
            <div className="p-4 sm:p-6 lg:p-8">
                <PageHeader
                    title="Convenios"
                    subtitle="Convenios institucionales con descuento para socios y sus familias (Funeraria Cristo Rey, Temuco)."
                    actions={<Button onClick={openCreate}><Plus className="size-4" /> Nuevo convenio</Button>}
                />

                <div className="mb-5 grid gap-4 sm:grid-cols-3">
                    <StatCard label="Convenios registrados" value={summary.total_count} icon={<Handshake className="size-5" />} hint={`${summary.active_count} activos`} />
                    <StatCard label="Convenios activos" value={summary.active_count} tone="green" icon={<Handshake className="size-5" />} />
                    <StatCard label="Descuento promedio (activos)" value={`${summary.avg_discount}%`} tone="amber" icon={<Handshake className="size-5" />} />
                </div>

                <Card className="mb-5">
                    <div className="grid gap-3 md:grid-cols-4">
                        <Field label="Buscar" className="md:col-span-2">
                            <input className="funeraria-input" value={query.q} onChange={(e) => setQuery({ ...query, q: e.target.value })} placeholder="Institución, beneficiarios..." />
                        </Field>
                        <Field label="Estado">
                            <select className="funeraria-input" value={query.status} onChange={(e) => setQuery({ ...query, status: e.target.value })}>
                                <option value="">Todos</option>
                                {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
                            </select>
                        </Field>
                        <Field label="Registro">
                            <select className="funeraria-input" value={query.active} onChange={(e) => setQuery({ ...query, active: e.target.value })}>
                                <option value="">Activos e inactivos</option>
                                <option value="1">Solo activos</option>
                                <option value="0">Solo inactivos</option>
                            </select>
                        </Field>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                        <Button onClick={applyFilters}>Filtrar</Button>
                        <Button variant="light" onClick={() => { const clean = { q: '', status: '', active: '' }; setQuery(clean); router.get('/convenios', clean, { preserveState: true, preserveScroll: true, replace: true }); }}>Limpiar</Button>
                    </div>
                </Card>

                <Card padded={false}>
                    {agreements.length === 0 ? (
                        <div className="p-5"><EmptyState message="No hay convenios registrados con los filtros seleccionados." /></div>
                    ) : (
                        <TableShell>
                            <thead>
                                <tr>
                                    <Th>Institución / convenio</Th>
                                    <Th>Beneficiarios</Th>
                                    <Th>Beneficio</Th>
                                    <Th>Vigencia</Th>
                                    <Th>Estado</Th>
                                    <Th>Contacto</Th>
                                    <Th>Acciones</Th>
                                </tr>
                            </thead>
                            <tbody>
                                {agreements.map((item) => (
                                    <tr key={item.id} className={!item.active ? 'opacity-60' : ''}>
                                        <Td className="font-medium">
                                            {item.institution_name}
                                            {!item.active && <p className="text-xs font-normal text-[#8b8495]">Inactivo (historial)</p>}
                                        </Td>
                                        <Td className="text-[#5f576e]">{item.beneficiaries || '—'}</Td>
                                        <Td>
                                            <div className="font-medium text-[#2f6b45]">{item.discount_percent}% de descuento</div>
                                            <p className="max-w-[280px] text-xs text-[#8b8495]">{item.benefit_description || 'Planes y servicios funerarios'}</p>
                                        </Td>
                                        <Td className="text-[#7a7285]">
                                            {item.starts_on || item.ends_on
                                                ? <>{item.starts_on ? dateES(item.starts_on) : '—'} {item.ends_on ? `→ ${dateES(item.ends_on)}` : '(vigente)'}</>
                                                : 'Vigente'}
                                        </Td>
                                        <Td><Badge tone={tone(item.status, item.active)}>{item.active ? item.status : 'Inactivo'}</Badge></Td>
                                        <Td className="text-[#7a7285]">
                                            {item.contact_name || item.contact_phone
                                                ? <><div>{item.contact_name ?? '—'}</div><div className="text-xs text-[#8b8495]">{item.contact_phone ?? ''}</div></>
                                                : '—'}
                                        </Td>
                                        <Td>
                                            <div className="flex gap-1">
                                                <Button variant="ghost" title="Editar" onClick={() => openEdit(item)}><Pencil className="size-4" /></Button>
                                                <Button variant="ghost" title={item.active ? 'Desactivar' : 'Reactivar'} onClick={() => toggleActive(item)}><Power className="size-4" /></Button>
                                            </div>
                                        </Td>
                                    </tr>
                                ))}
                            </tbody>
                        </TableShell>
                    )}
                </Card>
            </div>

            <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Editar convenio' : 'Nuevo convenio'} wide>
                <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Institución / organización" className="sm:col-span-2">
                            <input className="funeraria-input" value={form.institution_name} onChange={(e) => setForm({ ...form, institution_name: e.target.value })} placeholder="Ej.: Liga Locomoción Mayor Coopeserau (LLM)" required />
                        </Field>
                        <Field label="Beneficiarios">
                            <input className="funeraria-input" value={form.beneficiaries} onChange={(e) => setForm({ ...form, beneficiaries: e.target.value })} placeholder="Socios y sus familias" />
                        </Field>
                        <Field label="Descuento (%)">
                            <input type="number" min={0} max={100} className="funeraria-input" value={form.discount_percent} onChange={(e) => setForm({ ...form, discount_percent: e.target.value })} required />
                        </Field>
                        <Field label="Descripción del beneficio" className="sm:col-span-2">
                            <input className="funeraria-input" value={form.benefit_description} onChange={(e) => setForm({ ...form, benefit_description: e.target.value })} placeholder="Descuento en planes y servicios funerarios" />
                        </Field>
                        <Field label="Estado">
                            <select className="funeraria-input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                                {statuses.map((s) => <option key={s}>{s}</option>)}
                            </select>
                        </Field>
                        <Field label="Registro">
                            <select className="funeraria-input" value={form.active ? '1' : '0'} onChange={(e) => setForm({ ...form, active: e.target.value === '1' })}>
                                <option value="1">Activo</option>
                                <option value="0">Inactivo (historial)</option>
                            </select>
                        </Field>
                        <Field label="Vigencia desde (opcional)">
                            <input type="date" className="funeraria-input" value={form.starts_on} onChange={(e) => setForm({ ...form, starts_on: e.target.value })} />
                        </Field>
                        <Field label="Vigencia hasta (opcional)">
                            <input type="date" className="funeraria-input" value={form.ends_on} onChange={(e) => setForm({ ...form, ends_on: e.target.value })} />
                        </Field>
                        <Field label="Nombre contacto">
                            <input className="funeraria-input" value={form.contact_name} onChange={(e) => setForm({ ...form, contact_name: e.target.value })} />
                        </Field>
                        <Field label="Teléfono contacto">
                            <input className="funeraria-input" value={form.contact_phone} onChange={(e) => setForm({ ...form, contact_phone: e.target.value })} />
                        </Field>
                        <Field label="Observaciones internas" className="sm:col-span-2">
                            <textarea rows={2} className="funeraria-input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
                        </Field>
                    </div>
                    <div className="flex justify-end gap-2 border-t border-[#e5dfd5] pt-4">
                        <Button variant="light" onClick={() => setOpen(false)}>Cancelar</Button>
                        <Button type="submit">{editing ? 'Guardar cambios' : 'Registrar convenio'}</Button>
                    </div>
                </form>
            </Modal>
        </>
    );
}
