'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import CollectionManager from './components/CollectionManager';
import RecordEditor from './components/RecordEditor';
import {
  ADMIN_SIDEBAR_SECTIONS,
  createEmptyRecord,
  formatTimestamp
} from './components/section-config';

export default function AdminPanel({ initialEmail = '' }) {
  const router = useRouter();
  const [activeKey, setActiveKey] = useState('hero');
  const [loading, setLoading] = useState(true);
  const [configured, setConfigured] = useState(true);
  const [dbData, setDbData] = useState({});
  const [editing, setEditing] = useState(null); // { table, row, isNew }
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = useCallback((type, text) => {
    setToast({ type, text });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  }, []);

  const loadContent = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/content', { cache: 'no-store' });
      if (res.status === 401 || res.status === 403) {
        router.replace('/admin/login');
        return;
      }
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to load CMS content.');
      setConfigured(Boolean(json.configured));
      setDbData(json.data || {});
    } catch (err) {
      showToast('error', err?.message || 'Unable to load content.');
    } finally {
      setLoading(false);
    }
  }, [router, showToast]);

  useEffect(() => {
    loadContent();
  }, [loadContent]);

  useEffect(() => {
    const onBeforeUnload = (e) => {
      if (!dirty) return;
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [dirty]);

  const handleSelectSection = (key) => {
    if (dirty && !window.confirm('You have unsaved changes. Discard and switch section?')) {
      return;
    }
    setDirty(false);
    setEditing(null);
    setActiveKey(key);
  };

  const handleSaveRecord = async (table, cleanData, existingId) => {
    setSaving(true);
    try {
      const isCreate = !existingId;
      const res = await fetch('/api/admin/content', {
        method: isCreate ? 'POST' : 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(isCreate ? { table, data: cleanData } : { table, id: existingId, data: cleanData })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        showToast('error', json.error || 'Failed to save changes.');
        return { ok: false, fieldErrors: json.fieldErrors };
      }

      setDbData((prev) => {
        const list = prev[table] || [];
        const updatedList = isCreate
          ? [...list, json.row]
          : list.map((r) => (r.id === existingId ? json.row : r));
        return { ...prev, [table]: updatedList };
      });

      setEditing(null);
      setDirty(false);
      showToast('success', 'Saved and revalidated live portfolio routes.');
      return { ok: true };
    } catch (err) {
      showToast('error', err?.message || 'Save request failed.');
      return { ok: false };
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRecord = async (table, id, force = false) => {
    try {
      const res = await fetch(`/api/admin/content?table=${encodeURIComponent(table)}&id=${encodeURIComponent(id)}${force ? '&force=1' : ''}`, {
        method: 'DELETE'
      });
      const json = await res.json().catch(() => ({}));
      if (res.status === 409 && json.warning) {
        return { warning: true, message: json.message };
      }
      if (!res.ok) {
        showToast('error', json.error || 'Delete failed.');
        return { ok: false };
      }
      setDbData((prev) => ({
        ...prev,
        [table]: (prev[table] || []).filter((r) => r.id !== id)
      }));
      showToast('success', 'Item deleted and site revalidated.');
      return { ok: true };
    } catch (err) {
      showToast('error', err?.message || 'Delete failed.');
      return { ok: false };
    }
  };

  const handleDuplicateRecord = async (table, id) => {
    try {
      const res = await fetch('/api/admin/content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'duplicate', table, id })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Duplicate failed.');
      setDbData((prev) => ({ ...prev, [table]: [...(prev[table] || []), json.row] }));
      showToast('success', 'Duplicated as draft.');
    } catch (err) {
      showToast('error', err?.message || 'Duplicate failed.');
    }
  };

  const handleTogglePublish = async (table, id, published) => {
    try {
      const res = await fetch('/api/admin/content', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'togglePublish', table, id, published })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || 'Status update failed.');
      setDbData((prev) => ({
        ...prev,
        [table]: (prev[table] || []).map((r) => (r.id === id ? json.row : r))
      }));
      showToast('success', published ? 'Published to live site.' : 'Moved to draft.');
    } catch (err) {
      showToast('error', err?.message || 'Unable to change status.');
    }
  };

  const handleReorder = async (table, orderedIds) => {
    setDbData((prev) => {
      const map = new Map((prev[table] || []).map((r) => [r.id, r]));
      const reordered = orderedIds.map((id, i) => ({ ...map.get(id), order_index: i })).filter(Boolean);
      return { ...prev, [table]: reordered };
    });
    try {
      const res = await fetch('/api/admin/content', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reorder', table, orderedIds })
      });
      if (!res.ok) throw new Error('Reorder save failed.');
      showToast('success', 'Order updated.');
    } catch (err) {
      showToast('error', err?.message || 'Reorder failed.');
      loadContent();
    }
  };

  const handleMarkInquiryRead = async (id, is_read) => {
    try {
      const res = await fetch('/api/admin/content', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'markRead', table: 'contact_inquiries', id, is_read })
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error('Unable to update inquiry.');
      setDbData((prev) => ({
        ...prev,
        contact_inquiries: (prev.contact_inquiries || []).map((r) => (r.id === id ? json.row : r))
      }));
    } catch (err) {
      showToast('error', err?.message || 'Failed updating inquiry.');
    }
  };

  const handleLogout = async () => {
    await fetch('/api/admin/auth/logout', { method: 'POST' });
    router.replace('/admin/login');
    router.refresh();
  };

  const activeSection = ADMIN_SIDEBAR_SECTIONS.find((s) => s.key === activeKey) || ADMIN_SIDEBAR_SECTIONS[0];
  const primarySections = ADMIN_SIDEBAR_SECTIONS.filter((s) => !s.pinnedBottom);
  const pinnedSections = ADMIN_SIDEBAR_SECTIONS.filter((s) => s.pinnedBottom);

  return (
    <div className="admin-shell">
      <header className="admin-topbar">
        <div>
          <p className="eyebrow">Portfolio CMS · {initialEmail}</p>
          <h1>Content Studio.</h1>
        </div>

        <div className="admin-topbar-actions">
          <a
            className="button button-secondary"
            href={`/${activeSection.anchor}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            View on site ↗
          </a>
          <a
            className="button button-secondary"
            href={`/?preview=1${activeSection.anchor}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            Draft preview ↗
          </a>
          <button type="button" className="button button-ghost" onClick={handleLogout}>
            Sign Out
          </button>
        </div>
      </header>

      {!configured && !loading && (
        <div className="admin-status error" role="status">
          Read-only fallback active: connect Vercel Postgres / Neon (`DATABASE_URL`) or add Supabase env vars in Vercel Project Settings, then redeploy to enable Save Changes.
        </div>
      )}

      {toast && (
        <div className={`admin-status ${toast.type}`} role="status" aria-live="polite">
          {toast.text}
        </div>
      )}

      <div className="admin-grid">
        <aside className="admin-sidebar" aria-label="Portfolio Sections">
          <nav className="admin-nav">
            {primarySections.map((sec) => (
              <button
                key={sec.key}
                type="button"
                className={activeKey === sec.key ? 'active' : ''}
                onClick={() => handleSelectSection(sec.key)}
              >
                {sec.label}
              </button>
            ))}
          </nav>

          <nav className="admin-nav admin-nav-bottom" aria-label="Settings">
            {pinnedSections.map((sec) => (
              <button
                key={sec.key}
                type="button"
                className={activeKey === sec.key ? 'active' : ''}
                onClick={() => handleSelectSection(sec.key)}
              >
                {sec.label}
              </button>
            ))}
          </nav>
        </aside>

        <section className="admin-workspace" aria-labelledby="admin-section-heading">
          <div className="admin-section-head">
            <div>
              <p className="eyebrow">Section Editor</p>
              <h2 id="admin-section-heading">{activeSection.label}.</h2>
            </div>
          </div>

          {loading ? (
            <p className="admin-empty">Loading content from Postgres…</p>
          ) : editing ? (
            <RecordEditor
              table={editing.table}
              initialValue={editing.row}
              isNew={editing.isNew}
              isSingleton={false}
              saving={saving}
              onSave={handleSaveRecord}
              onCancel={() => { setDirty(false); setEditing(null); }}
              onDirtyChange={setDirty}
            />
          ) : (
            <div className="admin-section-stack">
              {activeSection.tables.map((cfg) => {
                const rows = dbData[cfg.table] || [];

                if (cfg.singleton) {
                  const row = rows[0];
                  return row ? (
                    <div key={cfg.table} className="admin-card">
                      <h3>{cfg.label}</h3>
                      <RecordEditor
                        table={cfg.table}
                        initialValue={row}
                        isSingleton
                        saving={saving}
                        onSave={handleSaveRecord}
                        onDirtyChange={setDirty}
                      />
                    </div>
                  ) : null;
                }

                if (cfg.isInbox) {
                  return (
                    <div key={cfg.table} className="admin-card">
                      <h3>{cfg.label}</h3>
                      {rows.length === 0 ? (
                        <p className="admin-empty">No contact form submissions yet.</p>
                      ) : (
                        <ul className="admin-list">
                          {rows.map((msg) => (
                            <li key={msg.id} className={`admin-list-row ${msg.is_read ? '' : 'is-unread'}`}>
                              <div className="admin-list-main">
                                <div className="admin-list-title-row">
                                  <strong>{msg.name} ({msg.email})</strong>
                                  <span className={`admin-pill-badge ${msg.is_read ? 'is-draft' : 'is-live'}`}>
                                    {msg.is_read ? 'Read' : 'Unread'}
                                  </span>
                                </div>
                                <p>{msg.project_type ? `[${msg.project_type}] ` : ''}{msg.message}</p>
                                <small>{msg.phone || 'No phone'} · {formatTimestamp(msg.created_at)}</small>
                              </div>
                              <div className="admin-list-actions">
                                <button
                                  type="button"
                                  className="button button-secondary"
                                  onClick={() => handleMarkInquiryRead(msg.id, !msg.is_read)}
                                >
                                  {msg.is_read ? 'Mark Unread' : 'Mark Read'}
                                </button>
                                <button
                                  type="button"
                                  className="button button-ghost"
                                  onClick={() => handleDeleteRecord('contact_inquiries', msg.id, true)}
                                >
                                  Delete
                                </button>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                }

                if (cfg.isAudit) {
                  return (
                    <div key={cfg.table} className="admin-card">
                      <h3>{cfg.label}</h3>
                      {rows.length === 0 ? (
                        <p className="admin-empty">No audit entries recorded yet.</p>
                      ) : (
                        <ul className="admin-audit-list">
                          {rows.slice(-25).reverse().map((log) => (
                            <li key={log.id}>
                              <strong>{log.actor_email}</strong> · <span>{log.action}</span> · <em>{log.section_key}</em> — {log.summary} <small>({formatTimestamp(log.created_at)})</small>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  );
                }

                return (
                  <div key={cfg.table} className="admin-card">
                    <CollectionManager
                      table={cfg.table}
                      label={cfg.label}
                      rows={rows}
                      onCreate={(tableName) => setEditing({ table: tableName, row: createEmptyRecord(tableName), isNew: true })}
                      onEdit={(tableName, row) => setEditing({ table: tableName, row, isNew: false })}
                      onDuplicate={handleDuplicateRecord}
                      onDelete={handleDeleteRecord}
                      onTogglePublish={handleTogglePublish}
                      onReorder={handleReorder}
                    />
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
