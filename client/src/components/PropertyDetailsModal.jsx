import { useEffect, useState } from 'react';
import { X, Pencil } from 'lucide-react';
import api from '../services/api';
import StatusBadge from './StatusBadge';
import LoadingState from './LoadingState';
import ErrorState from './ErrorState';

const pesoFormatter = new Intl.NumberFormat('en-PH', {
  style: 'currency',
  currency: 'PHP',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

function formatPrice(value) {
  if (value === null || value === undefined || value === '') return '—';
  const num = typeof value === 'number' ? value : Number(value);
  if (Number.isNaN(num)) return String(value);
  return pesoFormatter.format(num);
}

function formatArea(value) {
  if (value === null || value === undefined || value === '') return '—';
  const num = typeof value === 'number' ? value : Number(value);
  if (Number.isNaN(num)) return String(value);
  return `${num.toFixed(2)} sqm`;
}

function formatDateTime(value) {
  if (!value) return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleString('en-PH', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function Field({ label, children }) {
  return (
    <div>
      <div className="text-xs font-medium text-slate-500 uppercase tracking-wide">
        {label}
      </div>
      <div className="mt-1 text-sm text-slate-800">{children}</div>
    </div>
  );
}

export default function PropertyDetailsModal({
  open,
  propertyId,
  onClose,
  onEdit,
}) {
  const [property, setProperty] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    if (!open || !propertyId) return;
    let cancelled = false;
    setLoading(true);
    setError('');
    setProperty(null);
    (async () => {
      try {
        const res = await api.get(`/properties/${propertyId}`);
        if (!cancelled) setProperty(res.data.property);
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.message || 'Failed to load property details.'
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [open, propertyId, reloadKey]);

  useEffect(() => {
    if (!open) return;
    function onKey(e) {
      if (e.key === 'Escape') onClose?.();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const isVacant = property?.property_type === 'Vacant Lot';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4 py-8"
      role="dialog"
      aria-modal="true"
      aria-labelledby="property-details-title"
    >
      <div className="w-full max-w-2xl bg-white rounded-lg shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
          <h2
            id="property-details-title"
            className="text-lg font-semibold text-slate-900"
          >
            Property Details
            {property?.property_code && (
              <span className="ml-2 text-slate-500 font-normal">
                {property.property_code}
              </span>
            )}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-md hover:bg-slate-100 text-slate-500"
            aria-label="Close"
          >
            <X size={18} />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-4">
          {loading && <LoadingState message="Loading details…" />}
          {!loading && error && (
            <ErrorState
              message={error}
              onRetry={() => setReloadKey((k) => k + 1)}
            />
          )}
          {!loading && !error && property && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Field label="Property Code">{property.property_code}</Field>
                <Field label="Block">{property.block_name || '—'}</Field>
                <Field label="Lot Number">{property.lot_number}</Field>
                <Field label="Type">{property.property_type}</Field>
                <Field label="Lot Area">{formatArea(property.lot_area_sqm)}</Field>
                <Field label="Floor Area">
                  {isVacant
                    ? 'Not applicable'
                    : formatArea(property.floor_area_sqm)}
                </Field>
                <Field label="Bedrooms">
                  {isVacant ? 'Not applicable' : property.bedrooms ?? '—'}
                </Field>
                <Field label="Bathrooms">
                  {isVacant ? 'Not applicable' : property.bathrooms ?? '—'}
                </Field>
                <Field label="Status">
                  <StatusBadge status={property.status} />
                </Field>
                <Field label="Price">{formatPrice(property.price)}</Field>
                <Field label="Owner Name">
                  {property.owner_name || 'Not assigned'}
                </Field>
              </div>

              <Field label="Description">
                {property.description || '—'}
              </Field>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                <Field label="Created">
                  {formatDateTime(property.created_at)}
                </Field>
                <Field label="Last Updated">
                  {formatDateTime(property.updated_at)}
                </Field>
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-4 border-t border-slate-200 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700"
          >
            Close
          </button>
          {onEdit && property && (
            <button
              type="button"
              onClick={() => onEdit(property)}
              className="inline-flex items-center gap-1 px-4 py-2 text-sm font-medium rounded-md bg-emerald-600 text-white hover:bg-emerald-700"
            >
              <Pencil size={14} />
              Edit
            </button>
          )}
        </div>
      </div>
    </div>
  );
}