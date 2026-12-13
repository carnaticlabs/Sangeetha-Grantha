import { initialExplorer, reveal } from '../utils/ragaNavigation';
import { useQueryClient } from '@tanstack/react-query';
import { useRagas, ragaKey } from '../hooks/useRagas';
import { classifyRagas, searchRagas } from '../utils/ragaFamilies';
import type { Raga } from '../types';
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useEntityCrud, EntityType } from '../hooks/useEntityCrud';
import { EntityList, RagaExplorer, ComposerForm, RagaForm, TalaForm, TempleForm, DeityForm } from '../components/reference-data';

type ViewMode = 'HOME' | 'LIST' | 'FORM';

const ReferenceData: React.FC = () => {
    const { loading, stats, loadStats, loadData, saveEntity, deleteEntity } = useEntityCrud();

    const [viewMode, setViewMode] = useState<ViewMode>('HOME');
    const [activeEntity, setActiveEntity] = useState<EntityType | null>(null);
    const [entityData, setEntityData] = useState<unknown[]>([]);
    const [selectedItem, setSelectedItem] = useState<{ id: string } | null>(null);

    const client = useQueryClient();
    const catalog = useRagas(activeEntity === 'Ragas');
    const families = useMemo(() => classifyRagas(catalog.data ?? []), [catalog.data]);
    const [navigation, setNavigation] = useState(initialExplorer);
    const [pending, setPending] = useState<{ id: string; deleted: boolean } | null>(null);
    const restore = useRef<string | null>(null);

    useEffect(() => {
        if (viewMode !== 'LIST' || activeEntity !== 'Ragas' || catalog.isFetching || catalog.isError) return;
        if (restore.current) {
            const target = restore.current === 'create'
                ? document.querySelector<HTMLElement>('.rw-create')
                : Array.from(document.querySelectorAll<HTMLElement>('.rw [data-edit-id]'))
                    .find(el => el.dataset.editId === restore.current);
            (target ?? document.querySelector<HTMLElement>('.rw select, .rw input'))?.focus();
            restore.current = null;
        }
    }, [viewMode, activeEntity, catalog.isFetching, catalog.isError, navigation]);

    const refreshRagas = async (id: string, deleted = false) => {
        setPending({ id, deleted });
        await client.invalidateQueries({ queryKey: ragaKey, exact: true, refetchType: 'none' });
        const result = await catalog.refetch();
        setViewMode('LIST');
        if (!result.isSuccess) return;
        const refreshed = classifyRagas(result.data);
        const entry = refreshed.byId.get(id);
        setNavigation(previous => {
            if (!entry) return { ...previous, id: undefined, notice: deleted ? 'Record deleted.' : 'Record unavailable after refresh.' };
            const match = !previous.query.trim() || searchRagas(refreshed, previous.query).some(hit =>
                'raga' in hit ? hit.raga.id === id : 'position' in entry && entry.position === hit.position);
            return { ...reveal(previous, entry), showEdited: !match, notice: match ? 'Catalogue refreshed.' : 'Saved record no longer matches your search.' };
        });
        setPending(null);
    };

    useEffect(() => {
        loadStats();
    }, [loadStats]);

    const handleEntityClick = async (type: EntityType) => {
        setPending(null);
        setActiveEntity(type);
        setViewMode('LIST');
        setSelectedItem(null);
        if (type === 'Ragas') return;
        const data = await loadData(type);
        setEntityData(data);
    };

    const handleBack = () => {
        if (viewMode === 'FORM') {
            setViewMode('LIST');
            setSelectedItem(null);
        } else {
            setViewMode('HOME');
            setActiveEntity(null);
            setSelectedItem(null);
        }
    };

    const handleCreate = () => {
        if (activeEntity === 'Ragas') restore.current = 'create';
        setSelectedItem(null);
        setViewMode('FORM');
    };

    const handleEdit = (item: { id: string }) => {
        if (activeEntity === 'Ragas') restore.current = item.id;
        setSelectedItem(item);
        setViewMode('FORM');
    };

    const handleDelete = async (item: { id: string }) => {
        if (activeEntity) {
            const success = await deleteEntity(activeEntity, item.id);
            if (!success && activeEntity === 'Ragas') {
                setNavigation(previous => ({ ...previous, notice: 'Delete failed. The record is still listed.' }));
            }
            if (success) {
                if (activeEntity === 'Ragas') {
                    loadStats();
                    await refreshRagas(item.id, true);
                    return;
                }
                const data = await loadData(activeEntity);
                setEntityData(data);
                loadStats(); // Refresh stats too
            }
        }
    };

    const handleSave = async (data: unknown) => {
        if (activeEntity) {
            const saved = await saveEntity(activeEntity, data, selectedItem?.id);
            if (activeEntity === 'Ragas') {
                loadStats();
                await refreshRagas((saved as Raga).id ?? selectedItem?.id);
                return;
            }
            // Refresh list and go back
            const refreshedData = await loadData(activeEntity);
            setEntityData(refreshedData);
            loadStats();
            setViewMode('LIST');
        }
    };

    const renderCard = (title: string, count: number, description: string, colorClass: string, type: EntityType) => (
        <button type="button"
            onClick={() => handleEntityClick(type)}
            className="text-left bg-surface-light border border-border-light rounded-xl p-6 hover:shadow-md transition-all cursor-pointer group relative overflow-hidden hover:-translate-y-1"
        >
            <div className={`absolute top-0 left-0 w-1 h-full ${colorClass}`}></div>
            <div className="flex justify-between items-start mb-4">
                <h3 className="font-display text-xl font-bold text-ink-900">{title}</h3>
                <span className="bg-slate-100 text-ink-600 text-xs font-bold px-2.5 py-1 rounded-full">{count}</span>
            </div>
            <p className="text-ink-500 text-sm leading-relaxed">{description}</p>
            <div className="mt-6 flex items-center text-primary text-sm font-bold opacity-0 group-hover:opacity-100 transition-opacity translate-y-2 group-hover:translate-y-0 duration-300">
                <span>Manage {title}</span>
                <span className="material-symbols-outlined text-[16px] ml-1">arrow_forward</span>
            </div>
        </button>
    );

    if (viewMode === 'HOME') {
        return (
            <div className="max-w-7xl mx-auto space-y-8 animate-fadeIn pb-12">
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                    <div>
                        <h1 className="font-display text-3xl font-bold text-ink-900 tracking-tight">Reference Data</h1>
                        <p className="text-ink-500 mt-2">Manage canonical datasets used across the archive.</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {renderCard('Composers', stats?.composerCount || 0, 'Vaggeyakaras and lyricists.', 'bg-saffron', 'Composers')}
                    {renderCard('Ragas', stats?.ragaCount || 0, 'Melakarta and Janya ragas.', 'bg-teal', 'Ragas')}
                    {renderCard('Talas', stats?.talaCount || 0, 'Suladi Sapta and other talas.', 'bg-gold', 'Talas')}
                    {renderCard('Temples', stats?.templeCount || 0, 'Kshetras and holy sites.', 'bg-cornice-green', 'Temples')}
                    {renderCard('Deities', stats?.deityCount || 0, 'Gods and Goddesses.', 'bg-coral', 'Deities')}
                </div>
            </div>
        );
    }

    if (viewMode === 'LIST' && activeEntity) {
        if (activeEntity === 'Ragas' && (catalog.isPending || catalog.isError || (pending && catalog.isFetching))) {
            return <div className="rw space-y-3">
                <button onClick={handleBack}>Reference Data</button>
                {catalog.isError ? <div role="alert">Could not {catalog.data ? 'refresh' : 'load'} the catalogue.
                    <button onClick={() => pending ? refreshRagas(pending.id, pending.deleted) : catalog.refetch()}>Retry</button>
                </div> : <p role="status">Loading ragas…</p>}
            </div>;
        }
        return (
            <div className={activeEntity === 'Ragas' ? 'max-w-7xl mx-auto pb-12' : 'max-w-5xl mx-auto pb-12'}>
                {activeEntity === 'Ragas' ? (
                    <RagaExplorer
                        families={families}
                        state={navigation}
                        update={patch => setNavigation(previous => ({ ...previous, notice: undefined, ...patch }))}
                        onEdit={handleEdit}
                        onDelete={handleDelete}
                        onCreate={handleCreate}
                        onBack={handleBack}
                    />
                ) : (
                    <EntityList
                        type={activeEntity}
                        data={entityData}
                        loading={loading && entityData.length === 0}
                        onEdit={handleEdit}
                        onDelete={handleDelete}
                        onCreate={handleCreate}
                        onBack={handleBack}
                    />
                )}
            </div>
        );
    }

    if (viewMode === 'FORM' && activeEntity) {
        const commonProps = {
            initialData: selectedItem,
            onSave: handleSave,
            onCancel: handleBack,
            saving: loading // useEntityCrud sets loading true during save
        };

        return (
            <div className="max-w-5xl mx-auto pb-12 animate-fadeIn">
                {/* Header */}
                <div className="space-y-4 mb-8">
                    <nav className="flex items-center gap-2 text-sm text-ink-500">
                        <span className="hover:text-primary transition-colors cursor-pointer" onClick={() => { setViewMode('HOME'); setActiveEntity(null); }}>Reference Data</span>
                        <span className="material-symbols-outlined text-base">chevron_right</span>
                        <span className="hover:text-primary transition-colors cursor-pointer" onClick={() => setViewMode('LIST')}>{activeEntity}</span>
                        <span className="material-symbols-outlined text-base">chevron_right</span>
                        <span className="text-ink-900 font-medium">{selectedItem ? 'Edit' : 'Create'} {activeEntity?.slice(0, -1)}</span>
                    </nav>
                    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                        <div>
                            <h2 className="text-3xl md:text-4xl font-display font-bold text-ink-900 tracking-tight">
                                {selectedItem ? 'Edit' : 'Create'} {activeEntity?.slice(0, -1)}
                            </h2>
                            <p className="text-ink-500 mt-2 text-base">Define canonical details for this entity.</p>
                        </div>
                    </div>
                </div>

                <div className="bg-surface-light rounded-xl shadow-sm border border-border-light overflow-hidden p-6 md:p-8">
                    {activeEntity === 'Composers' && <ComposerForm {...commonProps} />}
                    {activeEntity === 'Ragas' && <RagaForm {...commonProps} initialData={selectedItem as Raga | undefined} families={families} />}
                    {activeEntity === 'Talas' && <TalaForm {...commonProps} />}
                    {activeEntity === 'Temples' && <TempleForm {...commonProps} />}
                    {activeEntity === 'Deities' && <DeityForm {...commonProps} />}
                </div>
            </div>
        );
    }

    return null;
};

export default ReferenceData;
