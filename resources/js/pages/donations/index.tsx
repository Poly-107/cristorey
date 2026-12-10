import { Head, router } from '@inertiajs/react';
import { HeartHandshake, Pencil, Plus, Power } from 'lucide-react';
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
    clp,
    dateES,
} from '@/components/funeraria/ui';

type Donation = {
    id: number;
    beneficiary_name: string;
    beneficiary_type: string;
    contribution_type: string;
    amount_clp: number;
    donated_on: string;
    status: string;
    contact_name: string | null;
    contact_phone: string | null;
    description: string | null;
    notes: string | null;
    active: boolean;
};

type Props = {
    donations: Donation[];
    filters: { q: string; status: string; beneficiary_type: string; from: string; to: string; active: string };
    summary: { total_count: number; active_count: number; total_amount: number; year_amount: number; teams_count: number };
    statuses: string[];
    beneficiaryTypes: string[];
    contributionTypes: string[];
};

type FormState = {
    beneficiary_name: string;
    beneficiary_type: string;
    contribution_type: string;
    amount_clp: string;
    donated_on: string;
    status: string;
    contact_name: string;
    contact_phone: string;
    description: string;
    notes: string;
    active: boolean;
};

const emptyForm = (beneficiaryTypes: string[], contributionTypes: string[], statuses: string[]): FormState => ({
    beneficiary_name: '',
    beneficiary_type: beneficiaryTypes[0] ?? 'Equipo deportivo',
    contribution_type: contributionTypes[0] ?? 'Auspicio',
    amount_clp: '',
    donated_on: new Date().toISOString().slice(0, 10),
    status: statuses[1] ?? statuses[0] ?? 'Entregado',
    contact_name: '',
    contact_phone: '',
    description: '',
    notes: '',
    active: true,
});

function toneForDonationStatus(status: string, active: boolean): string {
    if (!active) return 'gray';
    if (status === 'Entregado') return 'green';
    if (status === 'Pendiente') return 'amber';
    return 'lavender';
}

export default function Donations({ donations, filters, summary, statuses, beneficiaryTypes, contributionTypes }: Props) {
    const [open, setOpen] = useState(false);
    const [editing, setEditing] = useState<Donation | null>(null);
    const [form, setForm] = useState<FormState>(emptyForm(beneficiaryTypes, contributionTypes, statuses));
    const [query, setQuery] = useState(filters);

    const openCreate = () => {
        setEditing(null);
        setForm(emptyForm(beneficiaryTypes, contributionTypes, statuses));
        setOpen(true);
    };

    const openEdit = (item: Donation) => {
        setEditing(item);
        setForm({
            beneficiary_name: item.beneficiary_name,
            beneficiary_type: item.beneficiary_type,
            contribution_type: item.contribution_type,
            amount_clp: item.amount_clp ? String(item.amount_clp) : '',
            donated_on: item.donated_on.slice(0, 10),
            status: item.status,
            contact_name: item.contact_name ?? '',
            contact_phone: item.contact_phone ?? '',
            description: item.description ?? '',
            notes: item.notes ?? '',
            active: item.active,
        });
        setOpen(true);
    };

    const submit = () => {
        const data = { ...form, amount_clp: form.amount_clp === '' ? 0 : Number(form.amount_clp) };
        const options = { preserveScroll: true, onSuccess: () => setOpen(false) };
        if (editing) router.put(`/donaciones/${editing.id}`, data, options);
        else router.post('/donaciones', data, options);
    };

    const applyFilters = () => {
        router.get('/donaciones', query, { preserveState: true, preserveScroll: true, replace: true });
    };

    const toggleActive = (item: Donation) => {
        if (!window.confirm(item.active ? '¿Desactivar este donativo/auspicio? Se mantendrá en el historial.' : '¿Reactivar este donativo/auspicio?')) return;
        router.patch(`/donaciones/${item.id}/estado`, {}, { preserveScroll: true });
    };

    return (
        <>
            <Head title="Donativos y Auspicios" />
            <div className="p-4 sm:p-6 lg:p-8">
                <PageHeader
                    title="Donativos y Auspicios"
                    subtitle="Registro del apoyo realizado por la gerencia a equipos y organizaciones (auspicios del Sr. Osses)."
                    actions={<Button onClick={openCreate}><Plus className="size-4" /> Registrar aporte</Button>}
                />

                <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <StatCard label="Aportes registrados" value={summary.total_count} icon={<HeartHandshake className="size-5" />} hint={`${summary.active_count} activos`} />
                    <StatCard label="Monto total histórico" value={clp(summary.total_amount)} tone="green" icon={<HeartHandshake className="size-5" />} />
                    <StatCard label="Aporte del año" value={clp(summary.year_amount)} tone="amber" icon={<HeartHandshake className="size-5" />} />
                    <StatCard label="Equipos / beneficiarios" value={summary.teams_count} tone="blue" icon={<HeartHandshake className="size-5" />} />
                </div>

                <Card className="mb-5">
                    <div className="grid gap-3 md:grid-cols-6">
                        <Field label="Buscar" className="md:col-span-2">
                            <input className="funeraria-input" value={query.q} onChange={(e) => setQuery({ ...query, q: e.target.value })} placeholder="Equipo, contacto o tipo..." />
                        </Field>
                        <Field label="Tipo beneficiario">
                            <select className="funeraria-input" value={query.beneficiary_type} onChange={(e) => setQuery({ ...query, beneficiary_type: e.target.value })}>
                                <option value="">Todos</option>
                                {beneficiaryTypes.map((t) => <option key={t} value={t}>{t}</option>)}
                            </select>
                        </Field>
                        <Field label="Estado">
                            <select className="funeraria-input" value={query.status} onChange={(e) => setQuery({ ...query, status: e.target.value })}>
                                <option value="">Todos</option>
                                {statuses.map((s) => <option key={s} value={s}>{s}</option>)}
                            </select>
                        </Field>
                        <Field label="Desde">
                            <input type="date" className="funeraria-input" value={query.from} onChange={(e) => setQuery({ ...query, from: e.target.value })} />
                        </Field>
                        <Field label="Hasta">
                            <input type="date" className="funeraria-input" value={query.to} onChange={(e) => setQuery({ ...query, to: e.target.value })} />
                        </Field>
                    </div>
                    <div className="mt-3 flex flex-wrap items-end gap-3">
                        <Field label="Registro">
                            <select className="funeraria-input w-auto" value={query.active} onChange={(e) => setQuery({ ...query, active: e.target.value })}>
                                <option value="">Activos e inactivos</option>
                                <option value="1">Solo activos</option>
                                <option value="0">Solo inactivos</option>
                            </select>
                        </Field>
                        <Button onClick={applyFilters}>Filtrar</Button>
                        <Button variant="light" onClick={() => { const clean = { q: '', status: '', beneficiary_type: '', from: '', to: '', active: '' }; setQuery(clean); router.get('/donaciones', clean, { preserveState: true, preserveScroll: true, replace: true }); }}>Limpiar</Button>
                    </div>
                </Card>

                <Card padded={false}>
                    {donations.length === 0 ? (
                        <div className="p-5"><EmptyState message="No hay donativos/auspicios registrados con los filtros seleccionados." /></div>
                    ) : (
                        <TableShell>
                            <thead>
                                <tr>
                                    <Th>Beneficiario / Equipo</Th>
                                    <Th>Tipo de aporte</Th>
                                    <Th>Monto / detalle</Th>
                                    <Th>Fecha</Th>
                                    <Th>Estado</Th>
                                    <Th>Contacto</Th>
                                    <Th>Acciones</Th>
                                </tr>
                            </thead>
                            <tbody>
                                {donations.map((item) => (
                                    <tr key={item.id} className={!item.active ? 'opacity-60' : ''}>
                                        <Td className="font-medium">
                                            {item.beneficiary_name}
                                            <p className="text-xs font-normal text-[#8b8495]">{item.beneficiary_type}{!item.active ? ' · Inactivo' : ''}</p>
                                        </Td>
                                        <Td>{item.contribution_type}</Td>
                                        <Td>
                                            <div>{item.amount_clp > 0 ? clp(item.amount_clp) : <span className="text-[#8b8495]">Aporte en especie / sin monto</span>}</div>
                                            {item.description && <p className="max-w-[260px] truncate text-xs text-[#8b8495]">{item.description}</p>}
                                        </Td>
                                        <Td>{dateES(item.donated_on)}</Td>
                                        <Td><Badge tone={toneForDonationStatus(item.status, item.active)}>{item.active ? item.status : 'Inactivo'}</Badge></Td>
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

            <Modal open={open} onClose={() => setOpen(false)} title={editing ? 'Editar donativo / auspicio' : 'Registrar donativo / auspicio'} wide>
                <form onSubmit={(e) => { e.preventDefault(); submit(); }} className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Equipo / beneficiario" className="sm:col-span-2">
                            <input className="funeraria-input" value={form.beneficiary_name} onChange={(e) => setForm({ ...form, beneficiary_name: e.target.value })} placeholder="Ej.: Club Deportivo Cristo Rey" required />
                        </Field>
                        <Field label="Tipo de beneficiario">
                            <select className="funeraria-input" value={form.beneficiary_type} onChange={(e) => setForm({ ...form, beneficiary_type: e.target.value })}>
                                {beneficiaryTypes.map((t) => <option key={t}>{t}</option>)}
                            </select>
                        </Field>
                        <Field label="Tipo de aporte">
                            <select className="funeraria-input" value={form.contribution_type} onChange={(e) => setForm({ ...form, contribution_type: e.target.value })}>
                                {contributionTypes.map((t) => <option key={t}>{t}</option>)}
                            </select>
                        </Field>
                        <Field label="Monto (CLP)" hint="Déjalo en 0 si fue aporte en especie.">
                            <input type="number" min={0} className="funeraria-input" value={form.amount_clp} onChange={(e) => setForm({ ...form, amount_clp: e.target.value })} />
                        </Field>
                        <Field label="Fecha">
                            <input type="date" className="funeraria-input" value={form.donated_on} onChange={(e) => setForm({ ...form, donated_on: e.target.value })} required />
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
                        <Field label="Contacto">
                            <input className="funeraria-input" value={form.contact_name} onChange={(e) => setForm({ ...form, contact_name: e.target.value })} placeholder="Nombre referente" />
                        </Field>
                        <Field label="Teléfono contacto">
                            <input className="funeraria-input" value={form.contact_phone} onChange={(e) => setForm({ ...form, contact_phone: e.target.value })} placeholder="+56 9 ..." />
                        </Field>
                        <Field label="Detalle del aporte" className="sm:col-span-2">
                            <textarea rows={2} className="funeraria-input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Ej.: Implementación deportiva, aporte económico mensual, traslado, etc." />
                        </Field>
                        <Field label="Observaciones internas" className="sm:col-span-2">
                            <textarea rows={2} className="funeraria-input" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
                        </Field>
                    </div>
                    <div className="flex justify-end gap-2 border-t border-[#e5dfd5] pt-4">
                        <Button variant="light" onClick={() => setOpen(false)}>Cancelar</Button>
                        <Button type="submit">{editing ? 'Guardar cambios' : 'Registrar aporte'}</Button>
                    </div>
                </form>
            </Modal>
        </>
    );
}
