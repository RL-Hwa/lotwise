import { useEffect, useState } from 'react';
import {
  Search,
  X,
  Plus,
  CheckCircle,
  Eye,
  Pencil,
  Trash2,
} from 'lucide-react';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';
import LoadingState from '../components/LoadingState';
import ErrorState from '../components/ErrorState';
import EmptyState from '../components/EmptyState';
import PropertyFormModal from '../components/PropertyFormModal';
import PropertyDetailsModal from '../components/PropertyDetailsModal';
import ConfirmDialog from '../components/ConfirmDialog';

const PROPERTY_TYPES = ['Vacant Lot', 'House & Lot'];
const STATUSES = ['Available', 'Reserved', 'Sold'];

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

export default function Properties() {
  const [properties, setProperties] = useState([]);
  const [blocks, setBlocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  // Filters
  const [search, setSearch] = useState('');
  const [blockName, setBlockName] = useState('');
  const [type, setType] = useState('');
  const [status, setStatus] = useState('');

  // Create / edit / details
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editingProperty, setEditingProperty] = useState(null);
  const [detailPropertyId, setDetailPropertyId] = useState(null);

  // Delete
  const [deletingProperty, setDeletingProperty] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  // Feedback
  const [successMessage, setSuccessMessage] = useState('');

  // Load blocks once.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await api.get('/blocks');
        if (!cancelled) setBlocks(res.data.blocks || []);
      } catch {
        if (!cancelled) setBlocks([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Debounced fetch on filter change and after mutations (reloadKey).
  useEffect(() => {
    let cancelled = false;
    const timeoutId = setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        const params = {};
        if (search.trim()) params.search = search.trim();
        if (blockName) params.block = blockName;
        if (type) params.type = type;
        if (status) params.status = status;

        const res = await api.get('/properties', { params });
        if (!cancelled) setProperties(res.data.properties || []);
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.message || 'Failed to load properties.'
          );
          setProperties([]);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timeoutId);
    };
  }, [search, blockName, type, status, reloadKey]);

  // Auto-clear success banner.
  useEffect(() => {
    if (!successMessage) return;
    const t = setTimeout(() => setSuccessMessage(''), 4000);
    return () => clearTimeout(t);
  }, [successMessage]);

  const hasFilters = Boolean(search || blockName || type || status);

  function handleClear() {
    setSearch('');
    setBlockName('');
    setType('');
    setStatus('');
  }

  function openCreateModal() {
    setSuccessMessage('');
    setCreateModalOpen(true);
  }

  function handleCreateSuccess(property) {
    setCreateModalOpen(false);
    setSuccessMessage(
      property?.property_code
        ? `Property ${property.property_code} added.`
        : 'Property added.'
    );
    setReloadKey((k) => k + 1);
  }

  function handleEditSuccess(property) {
    setEditingProperty(null);
    setSuccessMessage(
      property?.property_code
        ? `Property ${property.property_code} updated.`
        : 'Property updated.'
    );
    setReloadKey((k) => k + 1);
  }

  function openDeleteConfirm(property) {
    setSuccessMessage('');
    setDeleteError('');
    setDeletingProperty(property);
  }

  function closeDeleteConfirm() {
    if (deleting) return; // ignore Cancel / X during an in-flight request
    setDeletingProperty(null);
    setDeleting(false);
    setDeleteError('');
  }

  async function handleDeleteConfirm() {
    if (!deletingProperty || deleting) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await api.delete(`/properties/${deletingProperty.id}`);
      handleDeleteSuccess(deletingProperty);
    } catch (err) {
      setDeleteError(
        err.response?.data?.message ||
          'Failed to delete property. Please try again.'
      );
    } finally {
      setDeleting(false);
    }
  }

  function handleDeleteSuccess(property) {
    setDeletingProperty(null);
    setDeleting(false);
    setDeleteError('');
    setSuccessMessage(
      property?.property_code
        ? `Property ${property.property_code} deleted.`
        : 'Property deleted.'
    );
    setReloadKey((k) => k + 1);
  }

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-semibold text-slate-900">
          Property Records
        </h1>
        <div className="flex items-center gap-2">
          {hasFilters && (
            <button
              type="button"
              onClick={handleClear}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-sm bg-slate-100 hover:bg-slate-200 text-slate-700"
            >
              <X size={14} />
              Clear Filters
            </button>
          )}
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-sm font-medium bg-emerald-600 text-white hover:bg-emerald-700"
          >
            <Plus size={16} />
            Add Property
          </button>
        </div>
      </div>

      {successMessage && (
        <div className="flex items-center gap-2 text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md px-3 py-2">
          <CheckCircle size={16} />
          {successMessage}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            size={16}
          />
          <input
            type="text"
            placeholder="Search code, lot number, or owner"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-md text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
          />
        </div>

        <select
          value={blockName}
          onChange={(e) => setBlockName(e.target.value)}
          className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          <option value="">All Blocks</option>
          {blocks.map((b) => (
            <option key={b.id} value={b.block_name}>
              {b.block_name}
            </option>
          ))}
        </select>

        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          <option value="">All Types</option>
          {PROPERTY_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>

        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="w-full px-3 py-2 border border-slate-300 rounded-md text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
        >
          <option value="">All Statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <LoadingState message="Loading properties…" />
      ) : error ? (
        <ErrorState
          message={error}
          onRetry={() => setReloadKey((k) => k + 1)}
        />
      ) : properties.length === 0 ? (
        <EmptyState
          title="No properties match your filters"
          description={
            hasFilters
              ? 'Try adjusting your search or filters.'
              : 'No properties have been added yet.'
          }
          action={
            hasFilters ? (
              <button
                type="button"
                onClick={handleClear}
                className="px-4 py-2 text-sm font-medium rounded-md bg-slate-900 text-white hover:bg-slate-800"
              >
                Clear filters
              </button>
            ) : null
          }
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="text-left px-4 py-3 font-medium">Property Code</th>
                  <th className="text-left px-4 py-3 font-medium">Block</th>
                  <th className="text-left px-4 py-3 font-medium">Type</th>
                  <th className="text-right px-4 py-3 font-medium">Lot Area</th>
                  <th className="text-right px-4 py-3 font-medium">Price</th>
                  <th className="text-left px-4 py-3 font-medium">Owner</th>
                  <th className="text-left px-4 py-3 font-medium">Status</th>
                  <th className="text-right px-4 py-3 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {properties.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">
                      {p.property_code}
                    </td>
                    <td className="px-4 py-3 text-slate-700">{p.block_name}</td>
                    <td className="px-4 py-3 text-slate-700">{p.property_type}</td>
                    <td className="px-4 py-3 text-slate-700 text-right">
                      {formatArea(p.lot_area_sqm)}
                    </td>
                    <td className="px-4 py-3 text-slate-700 text-right">
                      {formatPrice(p.price)}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {p.owner_name || '—'}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => setDetailPropertyId(p.id)}
                          className="p-1.5 rounded-md hover:bg-slate-100 text-slate-600"
                          title="View details"
                          aria-label={`View ${p.property_code}`}
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingProperty(p)}
                          className="p-1.5 rounded-md hover:bg-slate-100 text-slate-600"
                          title="Edit property"
                          aria-label={`Edit ${p.property_code}`}
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => openDeleteConfirm(p)}
                          className="p-1.5 rounded-md hover:bg-rose-50 text-rose-600"
                          title="Delete property"
                          aria-label={`Delete ${p.property_code}`}
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <PropertyFormModal
        open={createModalOpen || Boolean(editingProperty)}
        mode={editingProperty ? 'edit' : 'create'}
        initialValues={editingProperty || undefined}
        blocks={blocks}
        onClose={() => {
          setCreateModalOpen(false);
          setEditingProperty(null);
        }}
        onSuccess={editingProperty ? handleEditSuccess : handleCreateSuccess}
      />

      <PropertyDetailsModal
        open={detailPropertyId !== null}
        propertyId={detailPropertyId}
        onClose={() => setDetailPropertyId(null)}
        onEdit={(property) => {
          setDetailPropertyId(null);
          setEditingProperty(property);
        }}
      />

      <ConfirmDialog
        open={Boolean(deletingProperty)}
        title="Delete property?"
        message={
          deletingProperty ? (
            <>
              You are about to delete{' '}
              <strong className="font-semibold text-slate-900">
                {deletingProperty.property_code}
              </strong>
              . The record will be removed from the inventory. This action
              cannot be undone.
            </>
          ) : null
        }
        confirmLabel="Delete"
        confirmLabelBusy="Deleting…"
        variant="danger"
        busy={deleting}
        error={deleteError}
        onConfirm={handleDeleteConfirm}
        onClose={closeDeleteConfirm}
      />
    </section>
  );
}