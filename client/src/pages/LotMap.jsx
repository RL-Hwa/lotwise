import { useEffect, useMemo, useState } from 'react';
import { House, Trees, CheckCircle } from 'lucide-react';
import api from '../services/api';
import LoadingState from '../components/LoadingState';
import ErrorState from '../components/ErrorState';
import EmptyState from '../components/EmptyState';
import PropertyDetailsModal from '../components/PropertyDetailsModal';
import PropertyFormModal from '../components/PropertyFormModal';

// Tile colors per status. The text status is ALSO rendered inside every
// tile, so color is never the only indicator.
const STATUS_TILE_STYLES = {
  Available:
    'bg-emerald-50 border-emerald-300 text-emerald-900 hover:border-emerald-500 hover:bg-emerald-100',
  Reserved:
    'bg-amber-50 border-amber-300 text-amber-900 hover:border-amber-500 hover:bg-amber-100',
  Sold:
    'bg-rose-50 border-rose-300 text-rose-900 hover:border-rose-500 hover:bg-rose-100',
};

const FALLBACK_TILE_STYLES =
  'bg-slate-50 border-slate-300 text-slate-800 hover:border-slate-500 hover:bg-slate-100';

const LEGEND = [
  { label: 'Available', dot: 'bg-emerald-100 border-emerald-400' },
  { label: 'Reserved', dot: 'bg-amber-100 border-amber-400' },
  { label: 'Sold', dot: 'bg-rose-100 border-rose-400' },
];

function PropertyTile({ property, onClick }) {
  const Icon = property.property_type === 'House & Lot' ? House : Trees;
  const styles = STATUS_TILE_STYLES[property.status] || FALLBACK_TILE_STYLES;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={`${property.property_code}, ${property.status}, ${property.property_type}. Click to view details.`}
      className={`flex flex-col items-center justify-center gap-1 rounded-md border-2 px-2 py-3 min-h-[88px] text-center transition focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-1 ${styles}`}
    >
      <Icon size={20} aria-hidden="true" />
      <span className="font-semibold text-sm leading-tight">
        {property.property_code}
      </span>
      <span className="text-[11px] font-medium leading-tight">
        {property.status}
      </span>
    </button>
  );
}

function Legend() {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
      <span className="font-medium text-slate-700">Legend</span>
      {LEGEND.map((item) => (
        <span key={item.label} className="inline-flex items-center gap-1">
          <span
            className={`inline-block h-3 w-3 rounded-sm border-2 ${item.dot}`}
            aria-hidden="true"
          />
          {item.label}
        </span>
      ))}
    </div>
  );
}

export default function LotMap() {
  const [properties, setProperties] = useState([]);
  const [blocks, setBlocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0);

  // Modals + feedback
  const [detailPropertyId, setDetailPropertyId] = useState(null);
  const [editingProperty, setEditingProperty] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');

  // Fetch blocks + properties on mount and after edits.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const [blocksRes, propsRes] = await Promise.all([
          api.get('/blocks'),
          api.get('/properties'),
        ]);
        if (!cancelled) {
          setBlocks(blocksRes.data.blocks || []);
          setProperties(propsRes.data.properties || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.message || 'Failed to load lot map.'
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  // Auto-clear the success banner.
  useEffect(() => {
    if (!successMessage) return;
    const t = setTimeout(() => setSuccessMessage(''), 4000);
    return () => clearTimeout(t);
  }, [successMessage]);

  // Group properties by block_id and sort each group by lot_number.
  const propertiesByBlock = useMemo(() => {
    const map = {};
    for (const block of blocks) map[block.id] = [];
    for (const p of properties) {
      if (!map[p.block_id]) map[p.block_id] = [];
      map[p.block_id].push(p);
    }
    for (const arr of Object.values(map)) {
      arr.sort((a, b) => a.lot_number - b.lot_number);
    }
    return map;
  }, [properties, blocks]);

  function handleEditSuccess(property) {
    setEditingProperty(null);
    setSuccessMessage(
      property?.property_code
        ? `Property ${property.property_code} updated.`
        : 'Property updated.'
    );
    setReloadKey((k) => k + 1);
  }

  // First-load states. After blocks are loaded, refresh errors appear as an
  // inline banner (see below), so the map stays visible during refetches.
  if (loading && blocks.length === 0) {
    return <LoadingState message="Loading lot map…" />;
  }
  if (error && blocks.length === 0) {
    return (
      <ErrorState
        message={error}
        onRetry={() => setReloadKey((k) => k + 1)}
      />
    );
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-900">Lot Map</h1>
          <p className="text-sm text-slate-500 mt-1">
            Block-based overview of the subdivision. Click a tile for details.
          </p>
        </div>
        <Legend />
      </div>

      {successMessage && (
        <div className="flex items-center gap-2 text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md px-3 py-2">
          <CheckCircle size={16} />
          {successMessage}
        </div>
      )}

      {error && blocks.length > 0 && (
        <div className="text-sm text-rose-700 bg-rose-50 border border-rose-200 rounded-md px-3 py-2">
          {error}
        </div>
      )}

      {blocks.length === 0 ? (
        <EmptyState
          title="No blocks found"
          description="Add blocks in the database or run the setup SQL script."
        />
      ) : (
        <div className="space-y-8">
          {blocks.map((block) => {
            const items = propertiesByBlock[block.id] || [];
            return (
              <div key={block.id}>
                <div className="flex items-center gap-3 mb-3">
                  <h2 className="text-lg font-semibold text-slate-900">
                    {block.block_name}
                  </h2>
                  <span className="text-xs text-slate-500">
                    {items.length}{' '}
                    {items.length === 1 ? 'property' : 'properties'}
                  </span>
                  <div className="flex-1 h-px bg-slate-200" aria-hidden="true" />
                </div>

                {items.length === 0 ? (
                  <p className="text-sm italic text-slate-500">
                    No properties in this block yet.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
                    {items.map((p) => (
                      <PropertyTile
                        key={p.id}
                        property={p}
                        onClick={() => setDetailPropertyId(p.id)}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <PropertyDetailsModal
        open={detailPropertyId !== null}
        propertyId={detailPropertyId}
        onClose={() => setDetailPropertyId(null)}
        onEdit={(property) => {
          setDetailPropertyId(null);
          setEditingProperty(property);
        }}
      />

      <PropertyFormModal
        open={Boolean(editingProperty)}
        mode="edit"
        initialValues={editingProperty || undefined}
        blocks={blocks}
        onClose={() => setEditingProperty(null)}
        onSuccess={handleEditSuccess}
      />
    </section>
  );
}