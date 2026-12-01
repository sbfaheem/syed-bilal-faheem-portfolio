import { Fragment } from 'react';
import { requireAdminUser } from '../lib/auth';
import {
  getDraftPreviewPortfolioContent,
  getPublishedPortfolioContent
} from '../lib/content';
import { isValidSafeUrl, normalizeUrl } from '../lib/validation';
import OutlineBox from './components/OutlineBox';

export const revalidate = 3600;

function safeHref(raw, fallback = '#') {
  const normalized = normalizeUrl(raw);
  return normalized && isValidSafeUrl(normalized, false) ? normalized : fallback;
}

function linkProps(newTab) {
  return newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {};
}

function ExpertiseIcon({ name }) {
  if (name === 'chart') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M3 3v18h18M7 16l4-5 4 3 5-7" />
        <path d="M17 7h3v3" />
      </svg>
    );
  }
  if (name === 'brain') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M9.5 4A2.5 2.5 0 0 0 7 6.5v.3A3 3 0 0 0 5 12a3 3 0 0 0 2 5.2v.3A2.5 2.5 0 0 0 9.5 20H12V4Z" />
        <path d="M14.5 4A2.5 2.5 0 0 1 17 6.5v.3a3 3 0 0 1 2 5.2 3 3 0 0 1-2 5.2v.3a2.5 2.5 0 0 1-2.5 2H12M9 9h3M12 15h3" />
      </svg>
    );
  }
  if (name === 'film') {
    return (
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 2v20M20 2v20M2 7h20M2 17h20M7 2v5M17 2v5M7 17v5M17 17v5" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="m16 18 6-6-6-6M8 6l-6 6 6 6M14.5 4l-5 16" />
    </svg>
  );
}

export default async function HomePage({ searchParams }) {
  const params = await searchParams;
  const wantsPreview = params?.preview === '1';
  const admin = wantsPreview ? await requireAdminUser() : null;
  const content = admin
    ? await getDraftPreviewPortfolioContent()
    : await getPublishedPortfolioContent();

  const {
    hero,
    impact,
    intelligence,
    about,
    expertise,
    work,
    services,
    experience,
    stack,
    credentials,
    contact,
    siteSettings
  } = content;

  const roleSegments = String(hero.role_pill_text || '')
    .split('·')
    .map((s) => s.trim())
    .filter(Boolean);

  const navLinks = siteSettings.footer_links || [];
  const featuredProjects = work.projects.filter((p) => p.featured).slice(0, 4);
  const displayProjects = featuredProjects.length ? featuredProjects : work.projects.slice(0, 4);

  const pathwaysMap = Object.fromEntries(
    intelligence.pathways.map((p) => [
      p.goal_key,
      {
        code: p.badge_code,
        title: p.recommended_solution,
        copy: p.description,
        href: safeHref(p.cta_url, '#receptionist-console'),
        label: p.cta_label,
        primaryHref: safeHref(p.primary_cta_url, '/contact#project-form'),
        primaryLabel: p.primary_cta_label,
        shape: p.goal_key === 'software' ? 'cube' : p.goal_key === 'data' ? 'bars' : p.goal_key === 'video' ? 'orbit' : 'nexus'
      }
    ])
  );

  const industriesMap = Object.fromEntries(
    intelligence.industries.map((ind) => [
      ind.slug,
      { name: ind.role_name, services: ind.services || [] }
    ])
  );

  const defaultGoal = intelligence.pathways[0];
  const currentYear = new Date().getFullYear();

  return (
    <>
      <a className="skip-link" href="#main">Skip to content</a>

      {Boolean(admin && wantsPreview) && (
        <div className="admin-status" role="status">
          Draft Preview Active ({admin.email}) — showing unpublished draft items.
        </div>
      )}

      <header className="site-header" id="top">
        <a className="brand" href="#top" aria-label="Syed Bilal home">
          <span>SB · Syed Bilal</span>
        </a>

        <div className="header-controls">
          <button
            className="motion-toggle-pill"
            type="button"
            data-motion-toggle
            aria-label="Pause motion and audio pulse"
            aria-pressed="false"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M4 12h2M9 7v10M14 4v16M19 9v6" />
            </svg>
          </button>
          <button
            className="menu-pill"
            type="button"
            aria-label="Open navigation menu"
            aria-expanded="false"
            aria-controls="site-menu-overlay"
          >
            <span className="menu-pill-lines" aria-hidden="true"><span /><span /><span /></span>
            <span>MENU</span>
          </button>
        </div>
      </header>

      <nav className="menu-overlay" id="site-menu-overlay" aria-label="Full navigation" aria-hidden="true">
        <div className="menu-overlay-top">
          <span className="eyebrow">Navigation</span>
          <button className="menu-pill menu-close-pill" type="button" aria-label="Close navigation menu">CLOSE</button>
        </div>

        <div className="menu-overlay-nav">
          {navLinks.map((lnk, i) => (
            <a key={`${lnk.url}-${i}`} href={safeHref(lnk.url, '#hero')} {...linkProps(lnk.open_in_new_tab)}>
              {lnk.label}
            </a>
          ))}
        </div>

        <div className="menu-overlay-meta">
          <span>{hero.location_badge}</span>
          <span>{contact.section.email}</span>
        </div>
      </nav>

      <main id="main">
        {/* 1. HERO (LEFT) */}
        <section className="hero section-shell" id="hero" aria-labelledby="hero-title">
          <div className="hero-inner">
            <p className="eyebrow reveal">{hero.location_badge}</p>
            <h1 id="hero-title" className="beat-title reveal">
              <span>{hero.headline_prefix}</span>{' '}
              <span>{hero.highlight_word}</span>{' '}
              <span>{hero.headline_suffix}</span>
            </h1>

            <OutlineBox as="p" variant="pill" noGlow className="hero-role-pill reveal" aria-label={`Disciplines: ${hero.role_pill_text}`}>
              {roleSegments.map((seg, i) => (
                <Fragment key={`${seg}-${i}`}>
                  {i > 0 && (
                    <>
                      {' '}
                      <span className="role-dot" aria-hidden="true">·</span>
                      {' '}
                    </>
                  )}
                  <span className="role-item">{seg}</span>
                </Fragment>
              ))}
            </OutlineBox>

            <div className="beat-body">
              <p className="reveal">{hero.paragraph}</p>
              <div className="hero-actions reveal">
                <a className="button button-primary" href={safeHref(hero.cta_primary_url, '/contact#project-form')} {...linkProps(hero.cta_primary_new_tab)}>
                  {hero.cta_primary_label}
                </a>
                <OutlineBox as="a" variant="pill" interactive className="button button-secondary" href={safeHref(hero.cta_secondary_url, '#solutions')} {...linkProps(hero.cta_secondary_new_tab)}>
                  {hero.cta_secondary_label}
                </OutlineBox>
                <OutlineBox as="a" variant="pill" interactive className="next-demo-link" href={safeHref(hero.cta_demo_url, '#ai-experience')} {...linkProps(hero.cta_demo_new_tab)}>
                  {hero.cta_demo_label}
                </OutlineBox>
              </div>
            </div>
          </div>

          <a className="scroll-cue" href="#stats" aria-label="Begin descent into portfolio sections">
            <i aria-hidden="true" /><span>{hero.scroll_cue_text}</span>
          </a>
        </section>

        {/* 2. IMPACT (RIGHT) */}
        <section className="section-canyon section-odd section-shell" id="stats" aria-labelledby="stats-title">
          <div className="section-frame">
            <p className="eyebrow reveal">02 · Measured Delivery</p>
            <h2 id="stats-title" className="beat-title reveal">Impact.</h2>
            <div className="beat-body">
              <p className="reveal">Six years of enterprise engineering, executive analytics, intelligent workflows and visual post-production across GCC and international teams.</p>

              <div className="stats-grid reveal">
                {impact.map((item) => {
                  const match = String(item.stat_value).match(/^(\d+)(.*)$/);
                  const numTarget = match ? match[1] : '';
                  const suffix = match ? match[2] : '';
                  return (
                    <OutlineBox as="article" variant="card" noGlow key={item.id} className="stat-card">
                      {numTarget ? (
                        <strong className="counter" data-target={numTarget} data-suffix={suffix}>
                          {item.stat_value}
                        </strong>
                      ) : (
                        <strong>{item.stat_value}</strong>
                      )}
                      <span>{item.label}</span>
                    </OutlineBox>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* 3. INTELLIGENCE (LEFT) */}
        <section className="section-canyon section-even section-shell next-experience" id="ai-experience" aria-labelledby="next-demo-title">
          <OutlineBox variant="panel" className="section-frame glass-panel">
            <p className="eyebrow reveal">{intelligence.settings.kicker}</p>
            <h2 id="next-demo-title" className="beat-title reveal">{intelligence.settings.title}</h2>
            <div className="beat-body">
              <p className="reveal">{intelligence.settings.description}</p>
            </div>

            <div className="v3-explorer" id="solutions" aria-labelledby="solution-title" data-pathways-json={JSON.stringify(pathwaysMap)}>
              <h3 id="solution-title">{intelligence.settings.explorer_heading}</h3>
              <div className="v3-goals" role="group" aria-label="Choose your business goal">
                {intelligence.pathways.map((goal, idx) => (
                  <OutlineBox as="button" variant="card" interactive key={goal.id} type="button" data-goal={goal.goal_key} aria-pressed={String(idx === 0)}>
                    <small>{goal.category}</small>
                    <strong>{goal.title}</strong>
                    <span>{goal.subtitle}</span>
                  </OutlineBox>
                ))}
              </div>
              {defaultGoal && (
                <OutlineBox variant="card" className="v3-stage" data-goal-scene>
                  <div className="v3-scene" aria-hidden="true">
                    <svg className="v3-orbit-svg" viewBox="0 0 100 100">
                      <circle cx="50" cy="50" r="34" fill="none" stroke="currentColor" strokeWidth="0.9" strokeDasharray="4 3" />
                      <ellipse cx="50" cy="50" rx="42" ry="15" fill="none" stroke="currentColor" strokeWidth="0.9" transform="rotate(-24 50 50)" />
                      <ellipse cx="50" cy="50" rx="42" ry="15" fill="none" stroke="currentColor" strokeWidth="0.9" transform="rotate(24 50 50)" />
                    </svg>
                    <span className="v3-scene-core">{defaultGoal.badge_code}</span>
                    <span className="v3-scene-caption">SOLUTION SYSTEM</span>
                  </div>
                  <div className="v3-result" aria-live="polite">
                    <h3 data-goal-title>{defaultGoal.recommended_solution}</h3>
                    <p data-goal-copy>{defaultGoal.description}</p>
                    <div className="v3-result-actions">
                      <OutlineBox as="a" variant="pill" interactive className="button button-secondary" data-goal-explore href={safeHref(defaultGoal.cta_url, '#receptionist-console')} {...linkProps(defaultGoal.cta_new_tab)}>
                        {defaultGoal.cta_label}
                      </OutlineBox>
                      <a className="button button-primary" data-goal-contact href={safeHref(defaultGoal.primary_cta_url, '/contact#project-form')} {...linkProps(defaultGoal.primary_cta_new_tab)}>
                        {defaultGoal.primary_cta_label}
                      </a>
                    </div>
                  </div>
                </OutlineBox>
              )}
            </div>

            <div className="next-lab" id="receptionist-console">
              <p className="eyebrow">AI Receptionist Simulation</p>
              <p>Never let an enquiry go unanswered, even outside office hours.</p>
              <div className="next-workflow" aria-label="Appointment workflow">
                {intelligence.steps.map((st, idx) => (
                  <div key={st.id} data-flow={idx}><span>{st.step_number}</span> {st.label}</div>
                ))}
              </div>
              <OutlineBox variant="panel" className="next-console" data-receptionist-demo data-industries-json={JSON.stringify(industriesMap)}>
                <div className="next-console-head">
                  <div className="next-avatar" aria-hidden="true">
                    <svg viewBox="0 0 40 40">
                      <path d="M5 20h4l4-10 5 20 5-17 5 12 4-5h3" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                  <div>
                    <strong>{intelligence.settings.console_title}</strong>
                    <small>{intelligence.settings.console_subtitle}</small>
                  </div>
                  <span className="next-console-tag">DEMO</span>
                </div>
                <div className="next-industry" role="group" aria-label="Choose an industry">
                  {intelligence.industries.map((ind, idx) => (
                    <OutlineBox as="button" variant="pill" interactive noGlow key={ind.id} type="button" data-industry={ind.slug} aria-pressed={String(idx === 0)}>
                      {ind.label}
                    </OutlineBox>
                  ))}
                </div>
                <div className="next-chat" role="log" aria-live="polite" aria-relevant="additions" aria-label="Simulated receptionist conversation">
                  <p className="next-msg next-msg-agent">Hello! I’m your demo receptionist. Choose an industry to explore a sample booking.</p>
                </div>
                <div className="next-choices" role="group" aria-label="Conversation options" />
                <div className="next-console-foot">
                  <span data-demo-state>Ready to explore</span>
                  <OutlineBox as="button" variant="pill" interactive noGlow type="button" data-demo-reset>Restart demo</OutlineBox>
                </div>
                <noscript><p>Enable JavaScript to interact with this demonstration.</p></noscript>
              </OutlineBox>
              <p className="next-disclaimer">{intelligence.settings.disclaimer}</p>
            </div>
          </OutlineBox>
        </section>

        {/* 4. ABOUT (RIGHT) */}
        <section className="section-canyon section-odd section-shell about" id="about" aria-labelledby="about-title">
          <div className="section-frame">
            <p className="eyebrow reveal">{about.section.kicker}</p>
            <h2 id="about-title" className="beat-title reveal">{about.section.title}</h2>
            <div className="beat-body">
              <p className="reveal">{about.section.narrative_lead}</p>
              <p className="reveal">{about.section.narrative_body}</p>

              {about.philosophy.length > 0 && (
                <div className="credential-list">
                  {about.philosophy.map((item) => (
                    <OutlineBox as="article" variant="card" key={item.id} className="credential-card reveal">
                      <h3>{item.title}</h3>
                      <p>{item.description}</p>
                    </OutlineBox>
                  ))}
                </div>
              )}

              <OutlineBox as="figure" variant="pill" noGlow className="about-profile reveal">
                <img
                  src={safeHref(about.section.portrait_url, '/assets/resumeimg-000.jpg')}
                  alt={`Portrait of ${about.section.profile_name}`}
                  width={52}
                  height={52}
                  loading="lazy"
                  decoding="async"
                />
                <figcaption>
                  <strong>{about.section.profile_name}</strong>
                  <small>{about.section.profile_role}</small>
                </figcaption>
              </OutlineBox>
            </div>
          </div>
        </section>

        {/* 5. EXPERTISE (LEFT) */}
        <section className="section-canyon section-even section-shell" id="expertise" aria-labelledby="expertise-title">
          <div className="section-frame">
            <p className="eyebrow reveal">05 · Four Disciplines</p>
            <h2 id="expertise-title" className="beat-title reveal">Expertise.</h2>
            <div className="beat-body">
              <p className="reveal">Joined-up thinking across enterprise development, analytics, AI and media—so every solution fits the whole problem.</p>

              <div className="expertise-grid">
                {expertise.map((card) => (
                  <OutlineBox as="article" variant="card" key={card.id} className="expertise-card reveal">
                    <div className="card-top">
                      <span className="card-number">{card.number_label}</span>
                      <span className="icon-chip"><ExpertiseIcon name={card.icon_name} /></span>
                    </div>
                    <h3>{card.title}</h3>
                    <p>{card.description}</p>
                  </OutlineBox>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 6. WORK (RIGHT) */}
        <section className="section-canyon section-odd section-shell projects" id="projects" aria-labelledby="projects-title">
          <div className="section-frame">
            <p className="eyebrow reveal">06 · Flagship Case Studies</p>
            <h2 id="projects-title" className="beat-title reveal">Work.</h2>
            <div className="beat-body">
              <p className="reveal">Selected flagship work spanning enterprise engineering, public-sector digital delivery and independent AI products.</p>
            </div>

            <div className="project-grid home-flagship-grid">
              {displayProjects.map((project) => {
                const targetUrl = safeHref(project.live_url || project.case_study_url, '/portfolio#media-work');
                const openBlank = project.live_url ? project.live_new_tab : project.case_study_new_tab;
                return (
                  <OutlineBox
                    as="article"
                    variant="card"
                    interactive
                    featured={Boolean(project.featured)}
                    key={project.id}
                    className="project-card home-featured-card"
                  >
                    <div className="project-visual">
                      {project.thumbnail_url && (
                        <img
                          src={safeHref(project.thumbnail_url, '/assets/projects/honda-middle-east.jpg')}
                          alt={`${project.title} thumbnail`}
                          loading="lazy"
                          decoding="async"
                        />
                      )}
                    </div>
                    <div className="project-content">
                      <h3>{project.title}</h3>
                      <p>{project.description}</p>
                      <div className="project-impact">
                        <span>Impact Metrics</span>
                        <strong>{project.impact_metric || project.category}</strong>
                      </div>
                      <OutlineBox as="a" variant="pill" interactive className="home-project-link" href={targetUrl} {...linkProps(openBlank)} aria-label={`View ${project.title}`}>
                        View project ↗
                      </OutlineBox>
                      {Array.isArray(project.tags) && project.tags.length > 0 && (
                        <div className="tag-row" aria-label="Project technology and specialisms">
                          {project.tags.map((tag, i) => (
                            <OutlineBox as="span" variant="pill" noGlow key={`${tag}-${i}`}>{tag}</OutlineBox>
                          ))}
                        </div>
                      )}
                    </div>
                  </OutlineBox>
                );
              })}
            </div>

            <div className="section-cta reveal">
              <OutlineBox as="a" variant="pill" interactive className="button button-secondary" href="/portfolio#media-work">
                View Full Portfolio ↗
              </OutlineBox>
            </div>

            <div className="client-strip reveal" aria-label="Enterprise organizations supported across GCC">
              <p className="eyebrow">Organizations supported across Middle East &amp; GCC</p>
              <div className="marquee">
                <div className="marquee-track">
                  <div className="marquee-group">
                    {work.clients.map((cl) => (
                      <Fragment key={cl.id}>
                        {cl.url ? (
                          <OutlineBox as="a" variant="pill" interactive noGlow href={safeHref(cl.url, '#')} {...linkProps(cl.url_new_tab)}>
                            {cl.name}
                          </OutlineBox>
                        ) : (
                          <OutlineBox as="span" variant="pill" noGlow>{cl.name}</OutlineBox>
                        )}
                      </Fragment>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 7. SERVICES (LEFT) */}
        <section className="section-canyon section-even section-shell home-services" id="services" aria-labelledby="home-services-title">
          <OutlineBox variant="panel" className="section-frame glass-panel">
            <p className="eyebrow reveal">07 · Engagements</p>
            <h2 id="home-services-title" className="beat-title reveal">Services.</h2>
            <div className="beat-body">
              <p className="reveal">Every engagement starts with a focused conversation and a quote tailored to your requirements, deliverables and timeline.</p>
            </div>

            <div className="scope-grid home-scope-grid">
              {services.map((srv) => (
                <OutlineBox as="article" variant="card" key={srv.id} className="scope-card reveal">
                  {srv.eyebrow && <span className="eyebrow">{srv.eyebrow}</span>}
                  <h3>{srv.title}</h3>
                  <p>{srv.description}</p>
                  {srv.scope_details && (
                    <details className="next-service-details">
                      <summary>Scope details</summary>
                      <p>{srv.scope_details}</p>
                    </details>
                  )}
                  <div className="section-cta">
                    <OutlineBox as="a" variant="pill" interactive className="button button-secondary" href={safeHref(srv.cta_url, '/contact#project-form')} {...linkProps(srv.cta_new_tab)}>
                      {srv.cta_label}
                    </OutlineBox>
                  </div>
                </OutlineBox>
              ))}
            </div>
          </OutlineBox>
        </section>

        {/* 8. EXPERIENCE (RIGHT) */}
        <section className="section-canyon section-odd section-shell experience" id="experience" aria-labelledby="experience-title">
          <OutlineBox variant="panel" className="section-frame glass-panel">
            <p className="eyebrow reveal">08 · Career Journey</p>
            <h2 id="experience-title" className="beat-title reveal">Experience.</h2>
            <div className="beat-body">
              <p className="reveal">Consulting, backend platform engineering, enterprise digital delivery and independent product development.</p>
            </div>

            <div className="experience-timeline" role="list" aria-label="Professional experience timeline">
              {experience.roles.map((exp) => (
                <OutlineBox as="article" variant="card" key={exp.id} className="experience-item reveal" role="listitem">
                  <div className="experience-date">{exp.start_date} — {exp.end_date}</div>
                  <span className="experience-company">{exp.company}{exp.location ? ` · ${exp.location}` : ''}</span>
                  <h3>{exp.role}</h3>
                  <p>{exp.summary}</p>
                </OutlineBox>
              ))}

              {experience.freelance.map((fp) => (
                <OutlineBox as="article" variant="card" interactive={Boolean(fp.url)} key={fp.id} className="experience-item reveal" role="listitem">
                  <div className="experience-date">Independent Work</div>
                  <span className="experience-company">Product &amp; AI Engineering</span>
                  <h3>{fp.title}</h3>
                  <p>{fp.description}</p>
                  {fp.url && (
                    <OutlineBox as="a" variant="pill" interactive className="home-project-link" href={safeHref(fp.url, '#')} {...linkProps(fp.url_new_tab)}>
                      Explore ↗
                    </OutlineBox>
                  )}
                </OutlineBox>
              ))}
            </div>
          </OutlineBox>
        </section>

        {/* 9. STACK (LEFT) */}
        <section className="section-canyon section-even section-shell skills" id="skills" aria-labelledby="skills-title">
          <OutlineBox variant="panel" className="section-frame glass-panel">
            <p className="eyebrow reveal">09 · Technical Toolkit</p>
            <h2 id="skills-title" className="beat-title reveal">Stack.</h2>
            <div className="beat-body">
              <p className="reveal">A practical stack for enterprise platforms, analytics systems and modern web products.</p>
            </div>

            <div className="tech-stack-grid">
              {stack.map((grp) => (
                <OutlineBox as="article" variant="card" noGlow key={grp.id} className="tech-group reveal">
                  <h3>{grp.group_name}</h3>
                  <div className="tech-pills" aria-label={grp.group_name}>
                    {(grp.items || []).map((entry, idx) =>
                      entry.url ? (
                        <OutlineBox as="a" variant="pill" interactive noGlow key={`${entry.name}-${idx}`} href={safeHref(entry.url, '#')} target="_blank" rel="noopener noreferrer">
                          {entry.name}
                        </OutlineBox>
                      ) : (
                        <OutlineBox as="span" variant="pill" noGlow key={`${entry.name}-${idx}`}>{entry.name}</OutlineBox>
                      )
                    )}
                  </div>
                </OutlineBox>
              ))}
            </div>
          </OutlineBox>
        </section>

        {/* 10. CREDENTIALS (RIGHT) */}
        <section className="section-canyon section-odd section-shell credentials" id="credentials" aria-labelledby="credentials-title">
          <OutlineBox variant="panel" className="section-frame glass-panel">
            <p className="eyebrow reveal">10 · Qualifications</p>
            <h2 id="credentials-title" className="beat-title reveal">Credentials.</h2>

            <div className="credential-list">
              {credentials.certifications.map((cert) => (
                <OutlineBox as="article" variant="card" interactive={Boolean(cert.credential_url)} key={cert.id} className="credential-card reveal">
                  <span className="credential-type">{cert.type_label}</span>
                  <h3>{cert.title}</h3>
                  {(cert.issuer || cert.date_label) && (
                    <small>{[cert.issuer, cert.date_label].filter(Boolean).join(' · ')}</small>
                  )}
                  <p>{cert.description}</p>
                  {cert.credential_url && (
                    <OutlineBox as="a" variant="pill" interactive className="home-project-link" href={safeHref(cert.credential_url, '#')} {...linkProps(cert.credential_new_tab)}>
                      View credential ↗
                    </OutlineBox>
                  )}
                </OutlineBox>
              ))}

              {credentials.education.map((edu) => (
                <OutlineBox as="article" variant="card" key={edu.id} className="credential-card reveal">
                  <span className="credential-type">Education</span>
                  <h3>{edu.degree}</h3>
                  <p>{edu.institution}{edu.location ? ` · ${edu.location}` : ''}</p>
                </OutlineBox>
              ))}
            </div>
          </OutlineBox>
        </section>

        {/* 11. CONTACT FINALE (CENTERED) */}
        <section className="section-canyon section-finale section-shell contact" id="contact" aria-labelledby="contact-title">
          <div className="section-frame">
            <p className="eyebrow reveal">{contact.section.kicker}</p>
            <h2 id="contact-title" className="beat-title reveal">{contact.section.title}</h2>
            <div className="beat-body">
              <p className="reveal">{contact.section.body}</p>
            </div>

            <div className="contact-actions reveal">
              <a className="button button-primary" href={safeHref(contact.section.cta_url, '/contact#project-form')} {...linkProps(contact.section.cta_new_tab)}>
                {contact.section.cta_label}
              </a>
              <div className="social-row" aria-label="Direct contact options">
                <OutlineBox as="a" variant="pill" interactive className="social-button" href={`mailto:${contact.section.email}`}>
                  Email
                </OutlineBox>
                <OutlineBox as="a" variant="pill" interactive className="social-button" href={safeHref(contact.section.whatsapp_url, 'https://wa.me/923362607836')} {...linkProps(contact.section.whatsapp_new_tab)}>
                  {contact.section.whatsapp_label}
                </OutlineBox>
                {contact.socials.map((soc) => (
                  <OutlineBox as="a" variant="pill" interactive key={soc.id} className="social-button" href={safeHref(soc.url, '#')} {...linkProps(soc.open_in_new_tab)}>
                    {soc.label}
                  </OutlineBox>
                ))}
              </div>
            </div>

            {Array.isArray(contact.faqs) && contact.faqs.length > 0 && (
              <div className="faq-list" aria-label="Frequently asked questions">
                {contact.faqs.map((faq) => (
                  <OutlineBox as="details" variant="card" interactive key={faq.id} className="faq-item reveal">
                    <summary>{faq.question}</summary>
                    <p>{faq.answer}</p>
                  </OutlineBox>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>

      <footer className="footer section-shell">
        <div className="footer-top">
          <div className="footer-brand">
            <span>{siteSettings.footer_brand}</span>
          </div>

          <nav className="footer-nav" aria-label="Footer navigation">
            {navLinks.map((lnk, i) => (
              <a key={`${lnk.url}-${i}`} href={safeHref(lnk.url, '#hero')} {...linkProps(lnk.open_in_new_tab)}>
                {lnk.label}
              </a>
            ))}
          </nav>
        </div>

        <p className="footer-copy">© <span id="year">{currentYear}</span> {siteSettings.footer_copyright}</p>
      </footer>

      <div className="toast" role="status" aria-live="polite" />
    </>
  );
}
