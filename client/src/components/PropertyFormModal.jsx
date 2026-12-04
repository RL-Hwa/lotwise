import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import api from '../services/api';

const PROPERTY_TYPES = ['Vacant Lot', 'House & Lot'];
const STATUSES = ['Available', 'Reserved', 'Sold'];

// Blank form used for "create". Edit mode overrides via initialValues.
const EMPTY_FORM = {
  block_id: '',
  lot_number: '',
  property_type: 'Vacant Lot',
  lot_area_sqm: '',
  floor_area_sqm: '',
  bedrooms: '',
  bathrooms: '',
  price: '',
  status: 'Available',
  owner_name: '',
  description: '',
};

function toFormValues(property) {
  if (!property) return { ...EMPTY_FORM };
  return {
    block_id: property.block_id ?? '',
    lot_number: property.lot_number ?? '',
    property_type: property.property_type ?? 'Vacant Lot',
    lot_area_sqm: property.lot_area_sqm ?? '',
    floor_area_sqm: property.floor_area_sqm ?? '',
    bedrooms: property.bedrooms ?? '',
    bathrooms: property.bathrooms ?? '',
    price: property.price ?? '',
    status: property.status ?? 'Available',
    owner_name: property.owner_name ?? '',
    description: property.description ?? '',
  };
}

function isBlank(v) {
  return v === '' || v === null || v === undefined;
}

export default function PropertyFormModal({
  open,
  mode = 'create',
  initialValues,
  blocks,
  onClose,
  onSuccess,
}) {
  const [form, setForm] = useState(() => toFormValues(initialValues));
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [serverError, setServerError] = useState('');
  const [editingId, setEditingId] = useState(null);

  // Reset every time the modal opens. We deliberately depend only on `open`
  // so ongoing edits are not clobbered if the parent re-renders.
  useEffect(() => {
    if (!open) return;
    setForm(toFormValues(initialValues));
    setEditingId(initialValues?.id ?? null);
    setFormError('');
    setServerError('');
    setSubmitting(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialValues?.id]);

  // Escape closes the modal (unless a save is in flight).
  useEffect(() => {
    if (!open) return;
    function onKey(e) {
      if (e.key === 'Escape' && !submitting) onClose?.();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, submitting, onClose]);

  if (!open) return null;

  const isVacant = form.property_type === 'Vacant Lot';

  function update(field, value) {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field === 'property_type' && value === 'Vacant Lot') {
        // Server rejects these three fields for Vacant Lot; clear them.
        next.floor_area_sqm = '';
        next.bedrooms = '';
        next.bathrooms = '';
      }
      return next;
    });
  }

  function validate() {
    const errors = [];

    if (!form.block_id) errors.push('Block is required.');

    if (isBlank(form.lot_number)) {
      errors.push('Lot number is required.');
    } else {
      const v = Number(form.lot_number);
      if (!Number.isInteger(v) || v <= 0) {
        errors.push('Lot number must be a positive whole number.');
      }
    }

    if (!PROPERTY_TYPES.includes(form.property_type)) {
      errors.push('Property type is required.');
    }

    if (isBlank(form.lot_area_sqm)) {
      errors.push('Lot area is required.');
    } else {
      const v = Number(form.lot_area_sqm);
      if (!Number.isFinite(v) || v <= 0) {
        errors.push('Lot area must be a positive number.');
      }
    }

    if (isBlank(form.price)) {
      errors.push('Price is required.');
    } else {
      const v = Number(form.price);
      if (!Number.isFinite(v) || v < 0) {
        errors.push('Price must be a non-negative number.');
      }
    }

    if (!STATUSES.includes(form.status)) {
      errors.push('Status is required.');
    }

    if (form.property_type === 'House & Lot') {
      if (!isBlank(form.floor_area_sqm)) {
        const v = Number(form.floor_area_sqm);
        if (!Number.isFinite(v) || v <= 0) {
          errors.push('Floor area must be a positive number when provided.');
        }
      }
      if (!isBlank(form.bedrooms)) {
        const v = Number(form.bedrooms);
        if (!Number.isInteger(v) || v < 0 || v > 255) {
          errors.push('Bedrooms must be a whole number between 0 and 255.');
        }
      }
      if (!isBlank(form.bathrooms)) {
        const v = Number(form.bathrooms);
        if (!Number.isInteger(v) || v < 0 || v > 255) {
          errors.push('Bathrooms must be a whole number between 0 and 255.');
        }
      }
    }

    return errors;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');
    setServerError('');

    const errors = validate();
    if (errors.length) {
      setFormError(errors[0]);
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        block_id: Number(form.block_id),
        lot_number: Number(form.lot_number),
        property_type: form.property_type,
        lot_area_sqm: Number(form.lot_area_sqm),
        floor_area_sqm: null,
        bedrooms: null,
        bathrooms: null,
        price: Number(form.price),
        status: form.status,
        owner_name: form.owner_name.trim() || null,
        description: form.description.trim() || null,
      };

      if (form.property_type === 'House & Lot') {
        if (!isBlank(form.floor_area_sqm))
          payload.floor_area_sqm = Number(form.floor_area_sqm);
        if (!isBlank(form.bedrooms))
          payload.bedrooms = Number(form.bedrooms);
        if (!isBlank(form.bathrooms))
          payload.bathrooms = Number(form.bathrooms);
      }

      let res;
      if (mode === 'edit') {
        if (!editingId) {
          setServerError('No property is selected for editing.');
          return;
        }
        res = await api.put(`/properties/${editingId}`, payload);
      } else {
        res = await api.post('/properties', payload);
      }
      onSuccess?.(res.data.property);
    } catch (err) {
      setServerError(
        err.response?.data?.message ||
          'Failed to save property. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4 py-8"
      role="dialog"
      aria-modal="true"
      aria-labelledby="property-form-title"
    >
      <div className="w-full max-w-2xl bg-white rounded-lg shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2
            id="property-form-title"
            className="text-lg font-semibold text-slate-900"
          >
            {mode === 'edit'
              ? `Edit Property${
                  initialValues?.property_code ? ` ${initialValues.property_code}` : ''
                }`
              : 'Add Property'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="p-1.5 rounded-md hover:bg-slate-100 text-slate-500 disabled:opacity-50"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="overflow-y-auto px-6 py-4 space-y-4"
          noValidate
        >
          {formError && (
            <div className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">
              {formError}
            </div>
          )}
          {serverError && (
            <div className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">
              {serverError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Block
              </label>
              <select
                value={form.block_id}
                onChange={(e) => update('block_id', e.target.value)}
                disabled={submitting}
                className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                <option value="">Select a block</option>
                {blocks.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.block_name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Lot Number
              </label>
              <input
                type="number"
                min="1"
                step="1"
                value={form.lot_number}
                onChange={(e) => update('lot_number', e.target.value)}
                disabled={submitting}
                className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Property Type
              </label>
              <select
                value={form.property_type}
                onChange={(e) => update('property_type', e.target.value)}
                disabled={submitting}
                className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {PROPERTY_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Status
              </label>
              <select
                value={form.status}
                onChange={(e) => update('status', e.target.value)}
                disabled={submitting}
                className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Lot Area (sqm)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.lot_area_sqm}
                onChange={(e) => update('lot_area_sqm', e.target.value)}
                disabled={submitting}
                className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Price (PHP)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.price}
                onChange={(e) => update('price', e.target.value)}
                disabled={submitting}
                className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Floor Area (sqm)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={form.floor_area_sqm}
                onChange={(e) => update('floor_area_sqm', e.target.value)}
                disabled={submitting || isVacant}
                placeholder={isVacant ? 'Not applicable for Vacant Lot' : 'Optional'}
                className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:bg-slate-100 disabled:text-slate-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Bedrooms
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={form.bedrooms}
                onChange={(e) => update('bedrooms', e.target.value)}
                disabled={submitting || isVacant}
                placeholder={isVacant ? 'Not applicable for Vacant Lot' : 'Optional'}
                className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:bg-slate-100 disabled:text-slate-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Bathrooms
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={form.bathrooms}
                onChange={(e) => update('bathrooms', e.target.value)}
                disabled={submitting || isVacant}
                placeholder={isVacant ? 'Not applicable for Vacant Lot' : 'Optional'}
                className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:bg-slate-100 disabled:text-slate-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Owner Name
              </label>
              <input
                type="text"
                value={form.owner_name}
                onChange={(e) => update('owner_name', e.target.value)}
                disabled={submitting}
                placeholder="Optional"
                className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Description
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) => update('description', e.target.value)}
              disabled={submitting}
              placeholder="Optional notes about the property"
              className="w-full px-3 py-2 border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {isVacant && (
            <p className="text-xs text-slate-500">
              Floor area, bedrooms, and bathrooms are not applicable to
              Vacant Lot properties and will be stored as blank.
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 text-sm rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium rounded-md bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {submitting
                ? 'Saving…'
                : mode === 'edit'
                ? 'Save Changes'
                : 'Add Property'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}