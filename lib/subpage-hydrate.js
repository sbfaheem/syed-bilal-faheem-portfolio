import { escapeText, normalizeUrl } from './validation';

function safeHref(raw, fallback = '#') {
  const norm = normalizeUrl(raw);
  return norm || fallback;
}

export function applySiteChrome(html, content) {
  const { siteSettings, hero, contact } = content;
  const navLinks = (siteSettings.footer_links || [])
    .map((lnk) => {
      const target = lnk.url.startsWith('#') ? `/${lnk.url}` : lnk.url;
      const attrs = lnk.open_in_new_tab ? ' target="_blank" rel="noopener noreferrer"' : '';
      return `<a href="${escapeText(safeHref(target, '/#hero'))}"${attrs}>${escapeText(lnk.label)}</a>`;
    })
    .join('\n      ');

  return html
    .replace(
      /<div class="menu-overlay-nav">[\s\S]*?<\/div>/,
      `<div class="menu-overlay-nav">\n      ${navLinks}\n    </div>`
    )
    .replace(
      /<div class="menu-overlay-meta">[\s\S]*?<\/div>/,
      `<div class="menu-overlay-meta">\n      <span>${escapeText(hero.location_badge)}</span>\n      <span>${escapeText(contact.section.email)}</span>\n    </div>`
    )
    .replace(
      /<div class="footer-brand">[\s\S]*?<\/div>/,
      `<div class="footer-brand">\n        <span>${escapeText(siteSettings.footer_brand)}</span>\n      </div>`
    )
    .replace(
      /<nav class="footer-nav" aria-label="Footer navigation">[\s\S]*?<\/nav>/,
      `<nav class="footer-nav" aria-label="Footer navigation">\n        ${navLinks}\n      </nav>`
    )
    .replace(
      /<p class="footer-copy">[\s\S]*?<\/p>/,
      `<p class="footer-copy">© <span id="year">${new Date().getFullYear()}</span> ${escapeText(siteSettings.footer_copyright)}</p>`
    );
}

export function hydrateServicesHtml(html, content) {
  let out = applySiteChrome(html, content);
  const scopeCards = (content.services || [])
    .map((srv) => {
      const attrs = srv.cta_new_tab ? ' target="_blank" rel="noopener noreferrer"' : '';
      return `<article class="scope-card outline outline--card reveal">${srv.eyebrow ? `<span class="kicker">${escapeText(srv.eyebrow)}</span>` : ''}<h3>${escapeText(srv.title)}</h3><p>${escapeText(srv.description)}</p>${srv.price ? `<strong>${escapeText(srv.price)} ${escapeText(srv.unit)}</strong>` : ''}<a class="button button-primary" href="${escapeText(safeHref(srv.cta_url, '/contact#project-form'))}"${attrs}>${escapeText(srv.cta_label)} <span aria-hidden="true">↗</span></a></article>`;
    })
    .join('\n        ');

  if (scopeCards) {
    out = out.replace(/<div class="scope-grid">[\s\S]*?<\/div>/, `<div class="scope-grid">\n        ${scopeCards}\n      </div>`);
  }
  return out;
}

export function hydrateContactHtml(html, content) {
  let out = applySiteChrome(html, content);
  const { section, socials } = content.contact;
  const email = escapeText(section.email);
  const waHref = escapeText(safeHref(section.whatsapp_url, 'https://wa.me/923362607836'));
  const socialLinksHtml = (socials || [])
    .map((s) => {
      const attrs = s.open_in_new_tab ? ' target="_blank" rel="noopener noreferrer"' : '';
      return `<a class="social-icon-button outline outline--pill outline--interactive" href="${escapeText(safeHref(s.url, '#'))}"${attrs}><span aria-hidden="true">↗</span>${escapeText(s.label)}</a>`;
    })
    .join('\n              ');

  out = out
    .replace(/data-recipient="[^"]*"/, `data-recipient="${email}"`)
    .replace(/<strong data-contact-value="email">[^<]*<\/strong>/, `<strong data-contact-value="email">${email}</strong>`)
    .replace(
      /<div class="contact-socials" aria-label="Social profiles">[\s\S]*?<small>[\s\S]*?<\/small>\s*<\/div>/,
      `<div class="contact-socials" aria-label="Social profiles">\n            <p>Find me on social</p>\n            <div>\n              ${socialLinksHtml}\n            </div>\n            <small>Connect via direct links above or submit a project quote request.</small>\n          </div>`
    )
    .replace(/href="https:\/\/wa\.me\/[^"]*"/, `href="${waHref}"`);

  return out;
}

export function hydratePortfolioHtml(html, content) {
  return applySiteChrome(html, content);
}

export function hydrateAwardsHtml(html, content) {
  return applySiteChrome(html, content);
}
