'use client';

import { isValidSafeUrl } from '../../../lib/validation';

export default function LinkField({
  title = 'Link',
  label,
  url,
  openInNewTab = false,
  onLabelChange,
  onUrlChange,
  onNewTabChange,
  labelError,
  urlError,
  allowEmptyUrl = false,
  hideLabel = false
}) {
  const liveUrlInvalid = url && !isValidSafeUrl(url, allowEmptyUrl);

  return (
    <fieldset className="admin-fieldset">
      <legend>{title}</legend>
      <div className="admin-link-grid">
        {!hideLabel && (
          <label className="admin-field">
            <span>Label</span>
            <input
              type="text"
              value={label ?? ''}
              onChange={(e) => onLabelChange?.(e.target.value)}
              placeholder="Button or link text"
            />
            {labelError && <em className="admin-field-error">{labelError}</em>}
          </label>
        )}

        <label className="admin-field">
          <span>URL (https://, mailto:, tel:, /path, or #anchor)</span>
          <input
            type="text"
            value={url ?? ''}
            onChange={(e) => onUrlChange?.(e.target.value)}
            placeholder="https://example.com or #solutions"
          />
          {(urlError || liveUrlInvalid) && (
            <em className="admin-field-error">
              {urlError || 'Invalid URL. Allowed: https://, mailto:, tel:, /path, #anchor.'}
            </em>
          )}
        </label>

        <label className="admin-checkbox">
          <input
            type="checkbox"
            checked={Boolean(openInNewTab)}
            onChange={(e) => onNewTabChange?.(e.target.checked)}
          />
          <span>Open in new tab</span>
        </label>
      </div>
    </fieldset>
  );
}
