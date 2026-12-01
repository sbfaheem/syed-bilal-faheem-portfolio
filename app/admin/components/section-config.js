import { formatZodErrors, SECTION_SCHEMA_MAP } from '../../../lib/validation';

export const ADMIN_SIDEBAR_SECTIONS = [
  {
    key: 'hero',
    label: 'Hero',
    anchor: '#hero',
    tables: [
      { table: 'hero_section', label: 'Hero Content', singleton: true }
    ]
  },
  {
    key: 'impact',
    label: 'Impact',
    anchor: '#stats',
    tables: [
      { table: 'impact_items', label: 'Impact Metrics', singleton: false }
    ]
  },
  {
    key: 'intelligence',
    label: 'Intelligence',
    anchor: '#ai-experience',
    tables: [
      { table: 'intelligence_settings', label: 'Lab Heading & Disclaimer', singleton: true },
      { table: 'intelligence_pathways', label: 'Solution Explorer Pathways', singleton: false },
      { table: 'intelligence_industries', label: 'Demo Industry Options', singleton: false },
      { table: 'intelligence_steps', label: 'Appointment Workflow Steps', singleton: false }
    ]
  },
  {
    key: 'about',
    label: 'About',
    anchor: '#about',
    tables: [
      { table: 'about_section', label: 'Narrative & Portrait', singleton: true },
      { table: 'about_philosophy', label: 'Design Philosophy Items', singleton: false }
    ]
  },
  {
    key: 'expertise',
    label: 'Expertise',
    anchor: '#expertise',
    tables: [
      { table: 'expertise_items', label: 'Discipline Pillars', singleton: false }
    ]
  },
  {
    key: 'work',
    label: 'Work',
    anchor: '#projects',
    tables: [
      { table: 'work_projects', label: 'Projects & Case Studies', singleton: false },
      { table: 'work_clients', label: 'Enterprise Clients Strip', singleton: false }
    ]
  },
  {
    key: 'services',
    label: 'Services',
    anchor: '#services',
    tables: [
      { table: 'services_items', label: 'Service Offerings', singleton: false }
    ]
  },
  {
    key: 'experience',
    label: 'Experience',
    anchor: '#experience',
    tables: [
      { table: 'experience_items', label: 'Career Roles', singleton: false },
      { table: 'freelance_projects', label: 'Freelance & Product Projects', singleton: false }
    ]
  },
  {
    key: 'stack',
    label: 'Stack',
    anchor: '#skills',
    tables: [
      { table: 'stack_groups', label: 'Technology Groups & Items', singleton: false }
    ]
  },
  {
    key: 'credentials',
    label: 'Credentials',
    anchor: '#credentials',
    tables: [
      { table: 'credentials_certifications', label: 'Certifications & Sharing', singleton: false },
      { table: 'credentials_education', label: 'Education', singleton: false }
    ]
  },
  {
    key: 'contact',
    label: 'Contact',
    anchor: '#contact',
    tables: [
      { table: 'contact_section', label: 'Contact & Direct Links', singleton: true },
      { table: 'contact_socials', label: 'Social Profiles', singleton: false },
      { table: 'contact_faqs', label: 'FAQ Items', singleton: false },
      { table: 'contact_inquiries', label: 'Inbox Messages', isInbox: true }
    ]
  },
  {
    key: 'settings',
    label: 'Site Settings',
    anchor: '#hero',
    pinnedBottom: true,
    tables: [
      { table: 'site_settings', label: 'SEO, Metadata & Footer', singleton: true },
      { table: 'admin_audit_logs', label: 'Audit Log', isAudit: true }
    ]
  }
];

export function createEmptyRecord(table) {
  switch (table) {
    case 'impact_items':
      return { stat_value: '10+', label: 'New Metric', published: true };
    case 'intelligence_pathways':
      return {
        goal_key: `goal-${Date.now().toString().slice(-4)}`,
        badge_code: 'AI',
        category: '05 / NEW',
        title: 'New pathway goal',
        subtitle: 'Goal summary',
        recommended_solution: 'Custom solution',
        description: 'Recommended next step description.',
        cta_label: 'Explore ↗',
        cta_url: '#solutions',
        cta_new_tab: false,
        primary_cta_label: 'Let’s Talk',
        primary_cta_url: '/contact#project-form',
        primary_cta_new_tab: false,
        published: true
      };
    case 'intelligence_industries':
      return {
        slug: `industry-${Date.now().toString().slice(-4)}`,
        label: 'New Industry',
        role_name: 'service business',
        services: ['Initial consultation', 'Follow-up booking'],
        published: true
      };
    case 'intelligence_steps':
      return { step_number: '05', label: 'New workflow step', published: true };
    case 'about_philosophy':
      return { title: 'New Philosophy Principle', description: 'Short principle summary.', published: true };
    case 'expertise_items':
      return { number_label: '05', title: 'New Discipline', description: 'Discipline description.', icon_name: 'code', published: true };
    case 'work_projects':
      return {
        slug: `project-${Date.now().toString().slice(-4)}`,
        title: 'New Project',
        client: 'Client Name',
        category: 'AI & Web Projects',
        impact_metric: 'Key Outcome',
        description: 'Short project summary.',
        details: '',
        thumbnail_url: '',
        case_study_url: '',
        case_study_new_tab: false,
        live_url: '',
        live_new_tab: true,
        tags: ['Next.js'],
        featured: false,
        published: true
      };
    case 'work_clients':
      return { name: 'New Client', logo_url: '', url: '', url_new_tab: true, published: true };
    case 'services_items':
      return {
        eyebrow: '05 / Service',
        title: 'New Service Offering',
        description: 'Service summary.',
        scope_details: 'Scope details.',
        price: 'Custom quote',
        unit: 'by scope',
        cta_label: 'Let’s Talk',
        cta_url: '/contact#project-form',
        cta_new_tab: false,
        published: true
      };
    case 'experience_items':
      return {
        role: 'Senior Engineer',
        company: 'Organization',
        location: 'Remote',
        start_date: '2025',
        end_date: 'Present',
        summary: 'Role overview.',
        bullets: ['Key responsibility or milestone'],
        published: true
      };
    case 'freelance_projects':
      return { title: 'Independent Build', description: 'Project overview.', url: '', url_new_tab: true, published: true };
    case 'stack_groups':
      return { group_name: 'New Tooling Group', items: [{ name: 'TypeScript', url: '' }], published: true };
    case 'credentials_certifications':
      return {
        type_label: 'Certification',
        title: 'New Certification',
        issuer: 'Issuing Body',
        date_label: '2026',
        description: 'Qualification details.',
        credential_url: '',
        credential_new_tab: true,
        published: true
      };
    case 'credentials_education':
      return { degree: 'Degree Title', institution: 'University', location: 'City', date_label: '2024', description: '', published: true };
    case 'contact_socials':
      return { label: 'GitHub', url: 'https://github.com/sbfaheem', open_in_new_tab: true, published: true };
    case 'contact_faqs':
      return { question: 'New question?', answer: 'Clear answer.', published: true };
    default:
      return { published: true };
  }
}

export function getRowTitle(table, row) {
  return (
    row.title ||
    row.stat_value ||
    row.label ||
    row.role ||
    row.group_name ||
    row.degree ||
    row.name ||
    row.question ||
    'Untitled'
  );
}

export function getRowSubtitle(table, row) {
  if (table === 'impact_items') return row.label;
  if (table === 'experience_items') return `${row.company} (${row.start_date} — ${row.end_date})`;
  if (table === 'work_projects') return `${row.category}${row.featured ? ' · Featured' : ''}`;
  if (table === 'services_items') return row.price || row.eyebrow;
  if (table === 'credentials_education') return row.institution;
  if (table === 'contact_socials') return row.url;
  return row.category || row.issuer || row.slug || row.description || '';
}

export function validateTableDraft(table, draft) {
  const schema = SECTION_SCHEMA_MAP[table];
  if (!schema) return { ok: false, errors: { _form: 'Unknown table.' } };
  const res = schema.safeParse(draft);
  if (!res.success) {
    return { ok: false, errors: formatZodErrors(res.error) };
  }
  return { ok: true, data: res.data, errors: {} };
}

export function formatTimestamp(value) {
  if (!value) return 'Never';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return 'Recent';
  return d.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}
