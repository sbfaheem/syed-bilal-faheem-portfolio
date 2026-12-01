'use client';

import { useEffect, useState } from 'react';
import ImageUploadField from './ImageUploadField';
import LinkField from './LinkField';
import { formatTimestamp, validateTableDraft } from './section-config';

function TextInput({ label, value, onChange, multiline = false, error, placeholder = '' }) {
  const Tag = multiline ? 'textarea' : 'input';
  return (
    <label className="admin-field">
      <span>{label}</span>
      <Tag
        type={multiline ? undefined : 'text'}
        rows={multiline ? 4 : undefined}
        value={value ?? ''}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
      {error && <em className="admin-field-error" role="alert">{error}</em>}
    </label>
  );
}

function StringListField({ label, items = [], onChange, placeholder = 'Add item' }) {
  const updateAt = (index, val) => {
    const next = [...items];
    next[index] = val;
    onChange(next);
  };
  const removeAt = (index) => onChange(items.filter((_, i) => i !== index));
  const add = () => onChange([...items, '']);

  return (
    <fieldset className="admin-fieldset">
      <legend>{label}</legend>
      <div className="admin-array-stack">
        {items.map((item, idx) => (
          <div key={idx} className="admin-array-row">
            <input
              type="text"
              value={item}
              placeholder={placeholder}
              onChange={(e) => updateAt(idx, e.target.value)}
            />
            <button type="button" className="button button-ghost" onClick={() => removeAt(idx)}>
              Remove
            </button>
          </div>
        ))}
        <button type="button" className="button button-secondary" onClick={add}>
          + Add Entry
        </button>
      </div>
    </fieldset>
  );
}

export default function RecordEditor({
  table,
  initialValue,
  isSingleton = false,
  isNew = false,
  saving = false,
  onSave,
  onCancel,
  onDirtyChange
}) {
  const [draft, setDraft] = useState(initialValue);
  const [errors, setErrors] = useState({});
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setDraft(initialValue);
    setErrors({});
    setDirty(false);
    onDirtyChange?.(false);
  }, [initialValue, table, onDirtyChange]);

  const patch = (key, val) => {
    setDraft((prev) => ({ ...prev, [key]: val }));
    if (!dirty) {
      setDirty(true);
      onDirtyChange?.(true);
    }
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validation = validateTableDraft(table, draft);
    if (!validation.ok) {
      setErrors(validation.errors);
      return;
    }
    const serverRes = await onSave(table, validation.data, isNew ? null : draft.id);
    if (serverRes?.fieldErrors) {
      setErrors(serverRes.fieldErrors);
      return;
    }
    if (serverRes?.ok) {
      setDirty(false);
      onDirtyChange?.(false);
    }
  };

  return (
    <form className="admin-editor-form" onSubmit={handleSubmit} noValidate>
      <div className="admin-editor-header">
        <div>
          <h4>{isNew ? 'Create Item' : isSingleton ? 'Edit Section' : 'Edit Item'}</h4>
          {draft?.updated_at && <small>Last updated: {formatTimestamp(draft.updated_at)}</small>}
        </div>
        <div className="admin-editor-badges">
          {dirty && <span className="admin-pill-badge is-dirty">Unsaved changes</span>}
          {!isSingleton && (
            <label className="admin-checkbox">
              <input
                type="checkbox"
                checked={draft?.published !== false}
                onChange={(e) => patch('published', e.target.checked)}
              />
              <span>Published</span>
            </label>
          )}
        </div>
      </div>

      {errors._form && <div className="admin-status error" role="alert">{errors._form}</div>}

      {table === 'hero_section' && (
        <div className="admin-fields-grid">
          <TextInput label="Location Badge" value={draft.location_badge} onChange={(v) => patch('location_badge', v)} error={errors.location_badge} />
          <TextInput label="Role Pill Text" value={draft.role_pill_text} onChange={(v) => patch('role_pill_text', v)} error={errors.role_pill_text} />
          <TextInput label="Headline Prefix" value={draft.headline_prefix} onChange={(v) => patch('headline_prefix', v)} error={errors.headline_prefix} />
          <TextInput label="Highlight Word" value={draft.highlight_word} onChange={(v) => patch('highlight_word', v)} error={errors.highlight_word} />
          <TextInput label="Headline Suffix" value={draft.headline_suffix} onChange={(v) => patch('headline_suffix', v)} error={errors.headline_suffix} />
          <TextInput label="Scroll Cue Text" value={draft.scroll_cue_text} onChange={(v) => patch('scroll_cue_text', v)} error={errors.scroll_cue_text} />
          <div className="admin-span-2">
            <TextInput label="Hero Paragraph" multiline value={draft.paragraph} onChange={(v) => patch('paragraph', v)} error={errors.paragraph} />
          </div>
          <div className="admin-span-2">
            <LinkField
              title="Primary CTA (Let's Talk)"
              label={draft.cta_primary_label}
              url={draft.cta_primary_url}
              openInNewTab={draft.cta_primary_new_tab}
              onLabelChange={(v) => patch('cta_primary_label', v)}
              onUrlChange={(v) => patch('cta_primary_url', v)}
              onNewTabChange={(v) => patch('cta_primary_new_tab', v)}
              labelError={errors.cta_primary_label}
              urlError={errors.cta_primary_url}
            />
          </div>
          <div className="admin-span-2">
            <LinkField
              title="Secondary CTA (Explore Solutions)"
              label={draft.cta_secondary_label}
              url={draft.cta_secondary_url}
              openInNewTab={draft.cta_secondary_new_tab}
              onLabelChange={(v) => patch('cta_secondary_label', v)}
              onUrlChange={(v) => patch('cta_secondary_url', v)}
              onNewTabChange={(v) => patch('cta_secondary_new_tab', v)}
              labelError={errors.cta_secondary_label}
              urlError={errors.cta_secondary_url}
            />
          </div>
          <div className="admin-span-2">
            <LinkField
              title="Demo CTA (Try AI Receptionist Demo)"
              label={draft.cta_demo_label}
              url={draft.cta_demo_url}
              openInNewTab={draft.cta_demo_new_tab}
              onLabelChange={(v) => patch('cta_demo_label', v)}
              onUrlChange={(v) => patch('cta_demo_url', v)}
              onNewTabChange={(v) => patch('cta_demo_new_tab', v)}
              labelError={errors.cta_demo_label}
              urlError={errors.cta_demo_url}
            />
          </div>
        </div>
      )}

      {table === 'impact_items' && (
        <div className="admin-fields-grid">
          <TextInput label="Stat Value" value={draft.stat_value} onChange={(v) => patch('stat_value', v)} error={errors.stat_value} />
          <TextInput label="Stat Label" value={draft.label} onChange={(v) => patch('label', v)} error={errors.label} />
        </div>
      )}

      {table === 'intelligence_settings' && (
        <div className="admin-fields-grid">
          <TextInput label="Kicker" value={draft.kicker} onChange={(v) => patch('kicker', v)} error={errors.kicker} />
          <TextInput label="Section Title" value={draft.title} onChange={(v) => patch('title', v)} error={errors.title} />
          <TextInput label="Explorer Heading" value={draft.explorer_heading} onChange={(v) => patch('explorer_heading', v)} error={errors.explorer_heading} />
          <TextInput label="Console Title" value={draft.console_title} onChange={(v) => patch('console_title', v)} error={errors.console_title} />
          <TextInput label="Console Subtitle" value={draft.console_subtitle} onChange={(v) => patch('console_subtitle', v)} error={errors.console_subtitle} />
          <div className="admin-span-2">
            <TextInput label="Description" multiline value={draft.description} onChange={(v) => patch('description', v)} error={errors.description} />
          </div>
          <div className="admin-span-2">
            <TextInput label="Disclaimer" multiline value={draft.disclaimer} onChange={(v) => patch('disclaimer', v)} error={errors.disclaimer} />
          </div>
        </div>
      )}

      {table === 'intelligence_industries' && (
        <div className="admin-fields-grid">
          <TextInput label="Slug (lowercase)" value={draft.slug} onChange={(v) => patch('slug', v)} error={errors.slug} />
          <TextInput label="Tab Label" value={draft.label} onChange={(v) => patch('label', v)} error={errors.label} />
          <TextInput label="Role Name (in chat)" value={draft.role_name} onChange={(v) => patch('role_name', v)} error={errors.role_name} />
          <div className="admin-span-2">
            <StringListField label="Industry Service Options" items={draft.services || []} onChange={(v) => patch('services', v)} placeholder="Consultation option" />
          </div>
        </div>
      )}

      {table === 'intelligence_steps' && (
        <div className="admin-fields-grid">
          <TextInput label="Step Number" value={draft.step_number} onChange={(v) => patch('step_number', v)} error={errors.step_number} />
          <TextInput label="Step Label" value={draft.label} onChange={(v) => patch('label', v)} error={errors.label} />
        </div>
      )}

      {table === 'intelligence_pathways' && (
        <div className="admin-fields-grid">
          <TextInput label="Goal Key" value={draft.goal_key} onChange={(v) => patch('goal_key', v)} error={errors.goal_key} />
          <TextInput label="Badge Code" value={draft.badge_code} onChange={(v) => patch('badge_code', v)} error={errors.badge_code} />
          <TextInput label="Category Label" value={draft.category} onChange={(v) => patch('category', v)} error={errors.category} />
          <TextInput label="Goal Title" value={draft.title} onChange={(v) => patch('title', v)} error={errors.title} />
          <TextInput label="Goal Subtitle" value={draft.subtitle} onChange={(v) => patch('subtitle', v)} error={errors.subtitle} />
          <TextInput label="Recommended Solution" value={draft.recommended_solution} onChange={(v) => patch('recommended_solution', v)} error={errors.recommended_solution} />
          <div className="admin-span-2">
            <TextInput label="Description" multiline value={draft.description} onChange={(v) => patch('description', v)} error={errors.description} />
          </div>
          <div className="admin-span-2">
            <LinkField
              title="Secondary Explore Link"
              label={draft.cta_label}
              url={draft.cta_url}
              openInNewTab={draft.cta_new_tab}
              onLabelChange={(v) => patch('cta_label', v)}
              onUrlChange={(v) => patch('cta_url', v)}
              onNewTabChange={(v) => patch('cta_new_tab', v)}
              labelError={errors.cta_label}
              urlError={errors.cta_url}
            />
          </div>
          <div className="admin-span-2">
            <LinkField
              title="Primary Contact CTA"
              label={draft.primary_cta_label}
              url={draft.primary_cta_url}
              openInNewTab={draft.primary_cta_new_tab}
              onLabelChange={(v) => patch('primary_cta_label', v)}
              onUrlChange={(v) => patch('primary_cta_url', v)}
              onNewTabChange={(v) => patch('primary_cta_new_tab', v)}
              labelError={errors.primary_cta_label}
              urlError={errors.primary_cta_url}
            />
          </div>
        </div>
      )}

      {table === 'about_section' && (
        <div className="admin-fields-grid">
          <TextInput label="Kicker" value={draft.kicker} onChange={(v) => patch('kicker', v)} error={errors.kicker} />
          <TextInput label="Title" value={draft.title} onChange={(v) => patch('title', v)} error={errors.title} />
          <TextInput label="Profile Name" value={draft.profile_name} onChange={(v) => patch('profile_name', v)} error={errors.profile_name} />
          <TextInput label="Profile Role" value={draft.profile_role} onChange={(v) => patch('profile_role', v)} error={errors.profile_role} />
          <div className="admin-span-2">
            <TextInput label="Lead Narrative Paragraph" multiline value={draft.narrative_lead} onChange={(v) => patch('narrative_lead', v)} error={errors.narrative_lead} />
          </div>
          <div className="admin-span-2">
            <TextInput label="Supporting Narrative Paragraph" multiline value={draft.narrative_body} onChange={(v) => patch('narrative_body', v)} error={errors.narrative_body} />
          </div>
          <div className="admin-span-2">
            <ImageUploadField label="Portrait Image" value={draft.portrait_url} onChange={(v) => patch('portrait_url', v)} folder="about" error={errors.portrait_url} />
          </div>
        </div>
      )}

      {table === 'about_philosophy' && (
        <div className="admin-fields-grid">
          <TextInput label="Title" value={draft.title} onChange={(v) => patch('title', v)} error={errors.title} />
          <div className="admin-span-2">
            <TextInput label="Description" multiline value={draft.description} onChange={(v) => patch('description', v)} error={errors.description} />
          </div>
        </div>
      )}

      {table === 'expertise_items' && (
        <div className="admin-fields-grid">
          <TextInput label="Number Label" value={draft.number_label} onChange={(v) => patch('number_label', v)} error={errors.number_label} />
          <TextInput label="Title" value={draft.title} onChange={(v) => patch('title', v)} error={errors.title} />
          <label className="admin-field">
            <span>Icon Name</span>
            <select value={draft.icon_name || 'code'} onChange={(e) => patch('icon_name', e.target.value)}>
              <option value="code">Code (Software)</option>
              <option value="chart">Chart (Data &amp; BI)</option>
              <option value="brain">Brain (AI)</option>
              <option value="film">Film (Creative Media)</option>
              <option value="layers">Layers</option>
              <option value="sparkles">Sparkles</option>
            </select>
          </label>
          <div className="admin-span-2">
            <TextInput label="Description" multiline value={draft.description} onChange={(v) => patch('description', v)} error={errors.description} />
          </div>
        </div>
      )}

      {table === 'work_projects' && (
        <div className="admin-fields-grid">
          <TextInput label="Title" value={draft.title} onChange={(v) => patch('title', v)} error={errors.title} />
          <TextInput label="Slug" value={draft.slug} onChange={(v) => patch('slug', v)} error={errors.slug} />
          <TextInput label="Client" value={draft.client} onChange={(v) => patch('client', v)} error={errors.client} />
          <TextInput label="Category" value={draft.category} onChange={(v) => patch('category', v)} error={errors.category} />
          <TextInput label="Impact Metric" value={draft.impact_metric} onChange={(v) => patch('impact_metric', v)} error={errors.impact_metric} />
          <label className="admin-checkbox">
            <input type="checkbox" checked={Boolean(draft.featured)} onChange={(e) => patch('featured', e.target.checked)} />
            <span>Featured on Homepage (top 4 shown)</span>
          </label>
          <div className="admin-span-2">
            <TextInput label="Short Description" multiline value={draft.description} onChange={(v) => patch('description', v)} error={errors.description} />
          </div>
          <div className="admin-span-2">
            <TextInput label="Extended Case Study Details" multiline value={draft.details} onChange={(v) => patch('details', v)} error={errors.details} />
          </div>
          <div className="admin-span-2">
            <ImageUploadField label="Thumbnail" value={draft.thumbnail_url} onChange={(v) => patch('thumbnail_url', v)} folder="projects" error={errors.thumbnail_url} />
          </div>
          <div className="admin-span-2">
            <LinkField
              title="Live Project URL"
              hideLabel
              url={draft.live_url}
              openInNewTab={draft.live_new_tab}
              allowEmptyUrl
              onUrlChange={(v) => patch('live_url', v)}
              onNewTabChange={(v) => patch('live_new_tab', v)}
              urlError={errors.live_url}
            />
          </div>
          <div className="admin-span-2">
            <LinkField
              title="Case Study URL"
              hideLabel
              url={draft.case_study_url}
              openInNewTab={draft.case_study_new_tab}
              allowEmptyUrl
              onUrlChange={(v) => patch('case_study_url', v)}
              onNewTabChange={(v) => patch('case_study_new_tab', v)}
              urlError={errors.case_study_url}
            />
          </div>
          <div className="admin-span-2">
            <StringListField label="Technology Tags" items={draft.tags || []} onChange={(v) => patch('tags', v)} placeholder="Tag name" />
          </div>
        </div>
      )}

      {table === 'work_clients' && (
        <div className="admin-fields-grid">
          <TextInput label="Client Name" value={draft.name} onChange={(v) => patch('name', v)} error={errors.name} />
          <div className="admin-span-2">
            <ImageUploadField label="Logo Upload (optional)" value={draft.logo_url} onChange={(v) => patch('logo_url', v)} folder="clients" error={errors.logo_url} />
          </div>
          <div className="admin-span-2">
            <LinkField
              title="Client Website Link (optional)"
              hideLabel
              url={draft.url}
              openInNewTab={draft.url_new_tab}
              allowEmptyUrl
              onUrlChange={(v) => patch('url', v)}
              onNewTabChange={(v) => patch('url_new_tab', v)}
              urlError={errors.url}
            />
          </div>
        </div>
      )}

      {table === 'services_items' && (
        <div className="admin-fields-grid">
          <TextInput label="Eyebrow" value={draft.eyebrow} onChange={(v) => patch('eyebrow', v)} error={errors.eyebrow} />
          <TextInput label="Title" value={draft.title} onChange={(v) => patch('title', v)} error={errors.title} />
          <TextInput label="Price Label" value={draft.price} onChange={(v) => patch('price', v)} error={errors.price} />
          <TextInput label="Unit Label" value={draft.unit} onChange={(v) => patch('unit', v)} error={errors.unit} />
          <div className="admin-span-2">
            <TextInput label="Description" multiline value={draft.description} onChange={(v) => patch('description', v)} error={errors.description} />
          </div>
          <div className="admin-span-2">
            <TextInput label="Scope Details" multiline value={draft.scope_details} onChange={(v) => patch('scope_details', v)} error={errors.scope_details} />
          </div>
          <div className="admin-span-2">
            <LinkField
              title="Service CTA Link"
              label={draft.cta_label}
              url={draft.cta_url}
              openInNewTab={draft.cta_new_tab}
              onLabelChange={(v) => patch('cta_label', v)}
              onUrlChange={(v) => patch('cta_url', v)}
              onNewTabChange={(v) => patch('cta_new_tab', v)}
              labelError={errors.cta_label}
              urlError={errors.cta_url}
            />
          </div>
        </div>
      )}

      {table === 'experience_items' && (
        <div className="admin-fields-grid">
          <TextInput label="Role Title" value={draft.role} onChange={(v) => patch('role', v)} error={errors.role} />
          <TextInput label="Company" value={draft.company} onChange={(v) => patch('company', v)} error={errors.company} />
          <TextInput label="Location" value={draft.location} onChange={(v) => patch('location', v)} error={errors.location} />
          <TextInput label="Start Date" value={draft.start_date} onChange={(v) => patch('start_date', v)} error={errors.start_date} />
          <TextInput label="End Date (or Present)" value={draft.end_date} onChange={(v) => patch('end_date', v)} error={errors.end_date} />
          <div className="admin-span-2">
            <TextInput label="Role Summary" multiline value={draft.summary} onChange={(v) => patch('summary', v)} error={errors.summary} />
          </div>
          <div className="admin-span-2">
            <StringListField label="Key Bullet Points" items={draft.bullets || []} onChange={(v) => patch('bullets', v)} placeholder="Achievement or responsibility" />
          </div>
        </div>
      )}

      {table === 'freelance_projects' && (
        <div className="admin-fields-grid">
          <TextInput label="Title" value={draft.title} onChange={(v) => patch('title', v)} error={errors.title} />
          <div className="admin-span-2">
            <TextInput label="Description" multiline value={draft.description} onChange={(v) => patch('description', v)} error={errors.description} />
          </div>
          <div className="admin-span-2">
            <LinkField
              title="Project URL (optional)"
              hideLabel
              url={draft.url}
              openInNewTab={draft.url_new_tab}
              allowEmptyUrl
              onUrlChange={(v) => patch('url', v)}
              onNewTabChange={(v) => patch('url_new_tab', v)}
              urlError={errors.url}
            />
          </div>
        </div>
      )}

      {table === 'stack_groups' && (
        <div className="admin-fields-grid">
          <div className="admin-span-2">
            <TextInput label="Group Name" value={draft.group_name} onChange={(v) => patch('group_name', v)} error={errors.group_name} />
          </div>
          <div className="admin-span-2">
            <fieldset className="admin-fieldset">
              <legend>Technology Items (optional URL per item)</legend>
              <div className="admin-array-stack">
                {(draft.items || []).map((entry, idx) => (
                  <div key={idx} className="admin-array-row">
                    <input
                      type="text"
                      value={entry.name}
                      placeholder="Technology name"
                      onChange={(e) => {
                        const next = [...(draft.items || [])];
                        next[idx] = { ...entry, name: e.target.value };
                        patch('items', next);
                      }}
                    />
                    <input
                      type="text"
                      value={entry.url || ''}
                      placeholder="https://docs... (optional)"
                      onChange={(e) => {
                        const next = [...(draft.items || [])];
                        next[idx] = { ...entry, url: e.target.value };
                        patch('items', next);
                      }}
                    />
                    <button
                      type="button"
                      className="button button-ghost"
                      onClick={() => patch('items', (draft.items || []).filter((_, i) => i !== idx))}
                    >
                      Remove
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={() => patch('items', [...(draft.items || []), { name: '', url: '' }])}
                >
                  + Add Tech Item
                </button>
              </div>
            </fieldset>
          </div>
        </div>
      )}

      {table === 'credentials_certifications' && (
        <div className="admin-fields-grid">
          <TextInput label="Type Label" value={draft.type_label} onChange={(v) => patch('type_label', v)} error={errors.type_label} />
          <TextInput label="Title" value={draft.title} onChange={(v) => patch('title', v)} error={errors.title} />
          <TextInput label="Issuer" value={draft.issuer} onChange={(v) => patch('issuer', v)} error={errors.issuer} />
          <TextInput label="Date Label" value={draft.date_label} onChange={(v) => patch('date_label', v)} error={errors.date_label} />
          <div className="admin-span-2">
            <TextInput label="Description" multiline value={draft.description} onChange={(v) => patch('description', v)} error={errors.description} />
          </div>
          <div className="admin-span-2">
            <LinkField
              title="Credential Verification URL (optional)"
              hideLabel
              url={draft.credential_url}
              openInNewTab={draft.credential_new_tab}
              allowEmptyUrl
              onUrlChange={(v) => patch('credential_url', v)}
              onNewTabChange={(v) => patch('credential_new_tab', v)}
              urlError={errors.credential_url}
            />
          </div>
        </div>
      )}

      {table === 'credentials_education' && (
        <div className="admin-fields-grid">
          <TextInput label="Degree" value={draft.degree} onChange={(v) => patch('degree', v)} error={errors.degree} />
          <TextInput label="Institution" value={draft.institution} onChange={(v) => patch('institution', v)} error={errors.institution} />
          <TextInput label="Location" value={draft.location} onChange={(v) => patch('location', v)} error={errors.location} />
          <TextInput label="Date" value={draft.date_label} onChange={(v) => patch('date_label', v)} error={errors.date_label} />
          <div className="admin-span-2">
            <TextInput label="Description" multiline value={draft.description} onChange={(v) => patch('description', v)} error={errors.description} />
          </div>
        </div>
      )}

      {table === 'contact_section' && (
        <div className="admin-fields-grid">
          <TextInput label="Kicker" value={draft.kicker} onChange={(v) => patch('kicker', v)} error={errors.kicker} />
          <TextInput label="Title" value={draft.title} onChange={(v) => patch('title', v)} error={errors.title} />
          <TextInput label="Contact Email" value={draft.email} onChange={(v) => patch('email', v)} error={errors.email} />
          <div className="admin-span-2">
            <TextInput label="Closing Body Copy" multiline value={draft.body} onChange={(v) => patch('body', v)} error={errors.body} />
          </div>
          <div className="admin-span-2">
            <LinkField
              title="Primary Contact CTA"
              label={draft.cta_label}
              url={draft.cta_url}
              openInNewTab={draft.cta_new_tab}
              onLabelChange={(v) => patch('cta_label', v)}
              onUrlChange={(v) => patch('cta_url', v)}
              onNewTabChange={(v) => patch('cta_new_tab', v)}
              labelError={errors.cta_label}
              urlError={errors.cta_url}
            />
          </div>
          <div className="admin-span-2">
            <LinkField
              title="WhatsApp Link"
              label={draft.whatsapp_label}
              url={draft.whatsapp_url}
              openInNewTab={draft.whatsapp_new_tab}
              onLabelChange={(v) => patch('whatsapp_label', v)}
              onUrlChange={(v) => patch('whatsapp_url', v)}
              onNewTabChange={(v) => patch('whatsapp_new_tab', v)}
              labelError={errors.whatsapp_label}
              urlError={errors.whatsapp_url}
            />
          </div>
        </div>
      )}

      {table === 'contact_socials' && (
        <div className="admin-fields-grid">
          <div className="admin-span-2">
            <LinkField
              title="Social Profile"
              label={draft.label}
              url={draft.url}
              openInNewTab={draft.open_in_new_tab}
              onLabelChange={(v) => patch('label', v)}
              onUrlChange={(v) => patch('url', v)}
              onNewTabChange={(v) => patch('open_in_new_tab', v)}
              labelError={errors.label}
              urlError={errors.url}
            />
          </div>
        </div>
      )}

      {table === 'contact_faqs' && (
        <div className="admin-fields-grid">
          <div className="admin-span-2">
            <TextInput label="Question" value={draft.question} onChange={(v) => patch('question', v)} error={errors.question} />
          </div>
          <div className="admin-span-2">
            <TextInput label="Answer" multiline value={draft.answer} onChange={(v) => patch('answer', v)} error={errors.answer} />
          </div>
        </div>
      )}

      {table === 'site_settings' && (
        <div className="admin-fields-grid">
          <TextInput label="Site Title" value={draft.site_title} onChange={(v) => patch('site_title', v)} error={errors.site_title} />
          <TextInput label="Footer Brand Label" value={draft.footer_brand} onChange={(v) => patch('footer_brand', v)} error={errors.footer_brand} />
          <TextInput label="Footer Copyright Text" value={draft.footer_copyright} onChange={(v) => patch('footer_copyright', v)} error={errors.footer_copyright} />
          <div className="admin-span-2">
            <TextInput label="Meta Description" multiline value={draft.meta_description} onChange={(v) => patch('meta_description', v)} error={errors.meta_description} />
          </div>
          <div className="admin-span-2">
            <ImageUploadField label="OG Image Upload" value={draft.og_image_url} onChange={(v) => patch('og_image_url', v)} folder="seo" error={errors.og_image_url} />
          </div>
          <div className="admin-span-2">
            <ImageUploadField label="Favicon URL / Upload" value={draft.favicon_url} onChange={(v) => patch('favicon_url', v)} folder="seo" error={errors.favicon_url} />
          </div>
          <div className="admin-span-2">
            <fieldset className="admin-fieldset">
              <legend>Footer Navigation Links</legend>
              <div className="admin-array-stack">
                {(draft.footer_links || []).map((lnk, idx) => (
                  <div key={idx} className="admin-link-row">
                    <LinkField
                      title={`Footer Link ${idx + 1}`}
                      label={lnk.label}
                      url={lnk.url}
                      openInNewTab={lnk.open_in_new_tab}
                      onLabelChange={(v) => {
                        const next = [...(draft.footer_links || [])];
                        next[idx] = { ...lnk, label: v };
                        patch('footer_links', next);
                      }}
                      onUrlChange={(v) => {
                        const next = [...(draft.footer_links || [])];
                        next[idx] = { ...lnk, url: v };
                        patch('footer_links', next);
                      }}
                      onNewTabChange={(v) => {
                        const next = [...(draft.footer_links || [])];
                        next[idx] = { ...lnk, open_in_new_tab: v };
                        patch('footer_links', next);
                      }}
                    />
                    <button
                      type="button"
                      className="button button-ghost"
                      onClick={() => patch('footer_links', (draft.footer_links || []).filter((_, i) => i !== idx))}
                    >
                      Remove Link
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  className="button button-secondary"
                  onClick={() => patch('footer_links', [...(draft.footer_links || []), { label: 'New Link', url: '#hero', open_in_new_tab: false }])}
                >
                  + Add Footer Link
                </button>
              </div>
            </fieldset>
          </div>
        </div>
      )}

      <div className="admin-editor-footer">
        {!isSingleton && onCancel && (
          <button type="button" className="button button-secondary" onClick={onCancel} disabled={saving}>
            Cancel
          </button>
        )}
        <button type="submit" className="button button-primary admin-accent-btn" disabled={saving}>
          {saving ? 'Saving & Revalidating…' : isNew ? 'Create Item' : 'Save Changes'}
        </button>
      </div>
    </form>
  );
}
