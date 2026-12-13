import type { RagaFamilies } from '../../../utils/ragaFamilies';
import type { Raga } from '../../../types';
import React, { useState } from 'react';
import { EntityFormProps } from '../types';
import { FormInput, FormTextarea, FormSelect } from '../../form';

export const RagaForm: React.FC<Omit<EntityFormProps, 'initialData'> & { initialData?: Raga; families: RagaFamilies }> = ({ families, initialData, onSave, onCancel, saving }) => {
    const [formData, setFormData] = useState({
        name: initialData?.name || '',
        normalizedName: initialData?.nameNormalized || '',
        melakartaNumber: String(initialData?.melakartaNumber ?? ''),
        parentRaga: initialData?.parentRagaId || '',
        arohanam: initialData?.arohanam || '',
        avarohanam: initialData?.avarohanam || '',
        notes: initialData?.notes || '',
    });

    const handleChange = (field: string, value: string) => {
        setFormData(prev => ({ ...prev, [field]: value }));
    };

    const [error, setError] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const number = formData.melakartaNumber.trim() ? Number(formData.melakartaNumber) : null;
    const parents = families.slots.flatMap(({ parent, position }) =>
        parent && parent.id !== initialData?.id ? [{ value: parent.id, label: `${position} · ${parent.name}` }] : []);
    const original = initialData?.parentRagaId;
    if (original && !parents.some(option => option.value === original)) {
        parents.unshift({ value: original, label: `Unresolved · ${original}` });
    }
    function validate() {
        if (number !== null && formData.parentRaga) return 'Choose a parent or a number, never both.';
        if ((initialData?.melakartaNumber != null && number === null) || (original && !formData.parentRaga)) {
            return 'The API cannot clear an existing number or parent. Reassignment is supported.';
        }
        if (number !== null && (!Number.isInteger(number) || number < 1 || number > 72)) return 'Enter a whole number from 1 to 72.';
        if (number !== null && number !== initialData?.melakartaNumber) {
            const slot = families.slots[number - 1];
            if (slot.parent || slot.conflicts.length) return 'That position is already claimed.';
        }
        return '';
    }
    const warning = validate();
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!formData.name.trim() || warning || submitting) return;
        setSubmitting(true);
        setError('');
        try {

            await onSave({
                name: formData.name,
                nameNormalized: formData.normalizedName || null,
                melakartaNumber: number,
                parentRagaId: formData.parentRaga || null,
                arohanam: formData.arohanam || null,
                avarohanam: formData.avarohanam || null,
                notes: formData.notes || null,
            });
        } catch {
            setError('Save failed. Your changes are still here.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 md:gap-8">
                <FormInput name="name" label="Name" placeholder="e.g. Mayamalavagowla" value={formData.name} onChange={(e) => handleChange('name', e.target.value)} required />

                <FormSelect name="parentRaga" label="Parent Raga" options={[{ value: '', label: 'No parent' }, ...parents]}
                    value={formData.parentRaga} onChange={e => handleChange('parentRaga', e.target.value)} />

                <FormInput name="melakartaNumber" label="Melakarta Number" placeholder="1-72" value={formData.melakartaNumber} onChange={(e) => handleChange('melakartaNumber', e.target.value)} />
                <FormInput name="normalizedName" label="Normalized Name" placeholder="e.g. mayamulavagowla" value={formData.normalizedName} onChange={(e) => handleChange('normalizedName', e.target.value)} />
            </div>
            <div className="space-y-6">
                <FormInput name="arohanam" label="Arohanam" placeholder="Format: S R1 G3 M1 P D1 N3 S" value={formData.arohanam} onChange={(e) => handleChange('arohanam', e.target.value)} />
                <FormInput name="avarohanam" label="Avarohanam" placeholder="Format: S N3 D1 P M1 G3 R1 S" value={formData.avarohanam} onChange={(e) => handleChange('avarohanam', e.target.value)} />
            </div>
            <FormTextarea name="notes" label="Musicological Notes" value={formData.notes} onChange={(e) => handleChange('notes', e.target.value)} />

            {(warning || error) && <p role="alert">{warning || error}</p>}
            <div className="pt-6 border-t border-border-light flex flex-col-reverse sm:flex-row items-center justify-end gap-4">
                <button
                    type="button"
                    onClick={onCancel} disabled={saving || submitting}
                    className="w-full sm:w-auto px-6 py-2.5 rounded-lg border border-border-light text-ink-700 bg-white hover:bg-slate-50 text-sm font-medium transition-colors"
                >
                    Cancel
                </button>
                <button
                    type="submit"
                    disabled={saving || submitting || !!warning}
                    className="w-full sm:w-auto px-6 py-2.5 rounded-lg bg-primary hover:bg-primary-dark text-white text-sm font-medium shadow-md shadow-blue-500/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                    <span className="material-symbols-outlined text-lg">save</span>
                    {saving ? 'Saving...' : 'Save Changes'}
                </button>
            </div>
        </form>
    );
};
