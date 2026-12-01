'use client';

import { useState } from 'react';
import { formatTimestamp, getRowSubtitle, getRowTitle } from './section-config';

export default function CollectionManager({
  table,
  label,
  rows,
  onCreate,
  onEdit,
  onDuplicate,
  onDelete,
  onTogglePublish,
  onReorder
}) {
  const [search, setSearch] = useState('');
  const [dragId, setDragId] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(null);

  const filtered = rows.filter((row) => {
    if (!search.trim()) return true;
    const hay = `${getRowTitle(table, row)} ${getRowSubtitle(table, row)} ${JSON.stringify(row)}`.toLowerCase();
    return hay.includes(search.trim().toLowerCase());
  });

  const moveByOffset = (id, offset) => {
    const idx = rows.findIndex((r) => r.id === id);
    const nextIdx = idx + offset;
    if (idx < 0 || nextIdx < 0 || nextIdx >= rows.length) return;
    const copy = [...rows];
    const [item] = copy.splice(idx, 1);
    copy.splice(nextIdx, 0, item);
    onReorder(table, copy.map((r) => r.id));
  };

  const handleDrop = (targetId) => {
    if (!dragId || dragId === targetId) return;
    const fromIdx = rows.findIndex((r) => r.id === dragId);
    const toIdx = rows.findIndex((r) => r.id === targetId);
    setDragId(null);
    if (fromIdx < 0 || toIdx < 0) return;
    const copy = [...rows];
    const [moved] = copy.splice(fromIdx, 1);
    copy.splice(toIdx, 0, moved);
    onReorder(table, copy.map((r) => r.id));
  };

  const requestDelete = async (row, force = false) => {
    const res = await onDelete(table, row.id, force);
    if (res?.warning) {
      setConfirmDelete({ row, warningMessage: res.message, force: true });
      return;
    }
    setConfirmDelete(null);
  };

  return (
    <div className="admin-collection-box">
      <div className="admin-collection-toolbar">
        <div>
          <h3>{label}</h3>
          <small>{rows.length} item{rows.length === 1 ? '' : 's'}</small>
        </div>

        <div className="admin-toolbar-actions">
          <input
            type="search"
            className="admin-search-input"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={`Search ${label.toLowerCase()}…`}
            aria-label={`Search ${label}`}
          />
          <button type="button" className="button button-primary admin-accent-btn" onClick={() => onCreate(table)}>
            + Add New
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <p className="admin-empty">No items match your filter.</p>
      ) : (
        <ul className="admin-list" aria-label={label}>
          {filtered.map((row, idx) => (
            <li
              key={row.id}
              draggable={!search.trim()}
              onDragStart={() => setDragId(row.id)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleDrop(row.id)}
              className={`admin-list-row ${dragId === row.id ? 'is-dragging' : ''} ${row.published === false ? 'is-draft' : ''}`}
            >
              <div className="admin-list-drag" title="Drag to reorder" aria-hidden="true">
                ⋮⋮
              </div>

              <div className="admin-list-main">
                <div className="admin-list-title-row">
                  <strong>{getRowTitle(table, row)}</strong>
                  <span className={`admin-pill-badge ${row.published === false ? 'is-draft' : 'is-live'}`}>
                    {row.published === false ? 'Draft' : 'Published'}
                  </span>
                </div>
                {getRowSubtitle(table, row) && <p>{getRowSubtitle(table, row)}</p>}
                <small>Updated: {formatTimestamp(row.updated_at)}</small>
              </div>

              <div className="admin-list-actions">
                <button
                  type="button"
                  className="button button-ghost"
                  aria-label="Move item up"
                  disabled={Boolean(search.trim()) || idx === 0}
                  onClick={() => moveByOffset(row.id, -1)}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="button button-ghost"
                  aria-label="Move item down"
                  disabled={Boolean(search.trim()) || idx === rows.length - 1}
                  onClick={() => moveByOffset(row.id, 1)}
                >
                  ↓
                </button>
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={() => onTogglePublish(table, row.id, row.published === false)}
                >
                  {row.published === false ? 'Publish' : 'Set Draft'}
                </button>
                <button type="button" className="button button-secondary" onClick={() => onDuplicate(table, row.id)}>
                  Duplicate
                </button>
                <button type="button" className="button button-secondary" onClick={() => onEdit(table, row)}>
                  Edit
                </button>
                <button
                  type="button"
                  className="button button-ghost"
                  onClick={() => setConfirmDelete({ row, warningMessage: '', force: false })}
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {confirmDelete && (
        <div className="admin-dialog-backdrop" role="dialog" aria-modal="true" aria-labelledby="delete-confirm-title">
          <div className="admin-dialog-card">
            <h4 id="delete-confirm-title">Confirm Delete</h4>
            <p>
              {confirmDelete.warningMessage ||
                `Delete "${getRowTitle(table, confirmDelete.row)}" permanently?`}
            </p>
            <div className="admin-dialog-actions">
              <button type="button" className="button button-secondary" onClick={() => setConfirmDelete(null)}>
                Cancel
              </button>
              <button
                type="button"
                className="button button-primary admin-accent-btn"
                onClick={() => requestDelete(confirmDelete.row, confirmDelete.force)}
              >
                {confirmDelete.force ? 'Delete Anyway' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
