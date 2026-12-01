import 'server-only';
import { revalidatePath, revalidateTag, unstable_cache } from 'next/cache';
import { FALLBACK_CONTENT } from './fallback-content';
import { isCmsReadConfigured, isCmsWriteConfigured, selectRows } from './supabase';
import { TABLE_CACHE_TAGS } from './validation';

async function safeSelect(table, onlyPublished = true, useServiceRole = false) {
  const configured = useServiceRole ? isCmsWriteConfigured() : isCmsReadConfigured();
  if (!configured) return null;
  try {
    return await selectRows(table, { onlyPublished, useServiceRole });
  } catch (err) {
    console.warn(`[cms:content] Fallback active for ${table}:`, err?.message);
    return null;
  }
}

export const getHeroContent = unstable_cache(
  async () => {
    const rows = await safeSelect('hero_section', true);
    return rows?.[0] || FALLBACK_CONTENT.hero;
  },
  ['cms-hero'],
  { tags: [TABLE_CACHE_TAGS.hero_section], revalidate: 3600 }
);

export const getImpactContent = unstable_cache(
  async () => {
    const rows = await safeSelect('impact_items', true);
    return rows?.length ? rows : FALLBACK_CONTENT.impact;
  },
  ['cms-impact'],
  { tags: [TABLE_CACHE_TAGS.impact_items], revalidate: 3600 }
);

export const getIntelligenceContent = unstable_cache(
  async () => {
    const [settingsRows, industries, steps, pathways] = await Promise.all([
      safeSelect('intelligence_settings', true),
      safeSelect('intelligence_industries', true),
      safeSelect('intelligence_steps', true),
      safeSelect('intelligence_pathways', true)
    ]);
    return {
      settings: settingsRows?.[0] || FALLBACK_CONTENT.intelligence.settings,
      industries: industries?.length ? industries : FALLBACK_CONTENT.intelligence.industries,
      steps: steps?.length ? steps : FALLBACK_CONTENT.intelligence.steps,
      pathways: pathways?.length ? pathways : FALLBACK_CONTENT.intelligence.pathways
    };
  },
  ['cms-intelligence'],
  { tags: [TABLE_CACHE_TAGS.intelligence_settings], revalidate: 3600 }
);

export const getAboutContent = unstable_cache(
  async () => {
    const [sectionRows, philosophy] = await Promise.all([
      safeSelect('about_section', true),
      safeSelect('about_philosophy', true)
    ]);
    return {
      section: sectionRows?.[0] || FALLBACK_CONTENT.about.section,
      philosophy: philosophy?.length ? philosophy : FALLBACK_CONTENT.about.philosophy
    };
  },
  ['cms-about'],
  { tags: [TABLE_CACHE_TAGS.about_section], revalidate: 3600 }
);

export const getExpertiseContent = unstable_cache(
  async () => {
    const rows = await safeSelect('expertise_items', true);
    return rows?.length ? rows : FALLBACK_CONTENT.expertise;
  },
  ['cms-expertise'],
  { tags: [TABLE_CACHE_TAGS.expertise_items], revalidate: 3600 }
);

export const getWorkContent = unstable_cache(
  async () => {
    const [projects, clients] = await Promise.all([
      safeSelect('work_projects', true),
      safeSelect('work_clients', true)
    ]);
    return {
      projects: projects?.length ? projects : FALLBACK_CONTENT.work.projects,
      clients: clients?.length ? clients : FALLBACK_CONTENT.work.clients
    };
  },
  ['cms-work'],
  { tags: [TABLE_CACHE_TAGS.work_projects], revalidate: 3600 }
);

export const getServicesContent = unstable_cache(
  async () => {
    const rows = await safeSelect('services_items', true);
    return rows?.length ? rows : FALLBACK_CONTENT.services;
  },
  ['cms-services'],
  { tags: [TABLE_CACHE_TAGS.services_items], revalidate: 3600 }
);

export const getExperienceContent = unstable_cache(
  async () => {
    const [roles, freelance] = await Promise.all([
      safeSelect('experience_items', true),
      safeSelect('freelance_projects', true)
    ]);
    return {
      roles: roles?.length ? roles : FALLBACK_CONTENT.experience.roles,
      freelance: freelance?.length ? freelance : FALLBACK_CONTENT.experience.freelance
    };
  },
  ['cms-experience'],
  { tags: [TABLE_CACHE_TAGS.experience_items], revalidate: 3600 }
);

export const getStackContent = unstable_cache(
  async () => {
    const rows = await safeSelect('stack_groups', true);
    return rows?.length ? rows : FALLBACK_CONTENT.stack;
  },
  ['cms-stack'],
  { tags: [TABLE_CACHE_TAGS.stack_groups], revalidate: 3600 }
);

export const getCredentialsContent = unstable_cache(
  async () => {
    const [certifications, education] = await Promise.all([
      safeSelect('credentials_certifications', true),
      safeSelect('credentials_education', true)
    ]);
    return {
      certifications: certifications?.length ? certifications : FALLBACK_CONTENT.credentials.certifications,
      education: education?.length ? education : FALLBACK_CONTENT.credentials.education
    };
  },
  ['cms-credentials'],
  { tags: [TABLE_CACHE_TAGS.credentials_certifications], revalidate: 3600 }
);

export const getContactContent = unstable_cache(
  async () => {
    const [sectionRows, socials, faqs] = await Promise.all([
      safeSelect('contact_section', true),
      safeSelect('contact_socials', true),
      safeSelect('contact_faqs', true)
    ]);
    return {
      section: sectionRows?.[0] || FALLBACK_CONTENT.contact.section,
      socials: socials?.length ? socials : FALLBACK_CONTENT.contact.socials,
      faqs: faqs?.length ? faqs : FALLBACK_CONTENT.contact.faqs
    };
  },
  ['cms-contact'],
  { tags: [TABLE_CACHE_TAGS.contact_section], revalidate: 3600 }
);

export const getSiteSettings = unstable_cache(
  async () => {
    const rows = await safeSelect('site_settings', true);
    return rows?.[0] || FALLBACK_CONTENT.siteSettings;
  },
  ['cms-settings'],
  { tags: [TABLE_CACHE_TAGS.site_settings], revalidate: 3600 }
);

export async function getPublishedPortfolioContent() {
  const [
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
  ] = await Promise.all([
    getHeroContent(),
    getImpactContent(),
    getIntelligenceContent(),
    getAboutContent(),
    getExpertiseContent(),
    getWorkContent(),
    getServicesContent(),
    getExperienceContent(),
    getStackContent(),
    getCredentialsContent(),
    getContactContent(),
    getSiteSettings()
  ]);

  return {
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
  };
}

// Draft preview mode for authenticated admins (?preview=1)
export async function getDraftPreviewPortfolioContent() {
  const fetchAll = async (table, fb) => {
    const rows = await safeSelect(table, false, true);
    return rows?.length ? rows : fb;
  };
  const [
    heroRows,
    impact,
    intSettings,
    industries,
    steps,
    pathways,
    aboutRows,
    philosophy,
    expertise,
    projects,
    clients,
    services,
    roles,
    freelance,
    stack,
    certifications,
    education,
    contactRows,
    socials,
    faqs,
    siteRows
  ] = await Promise.all([
    fetchAll('hero_section', [FALLBACK_CONTENT.hero]),
    fetchAll('impact_items', FALLBACK_CONTENT.impact),
    fetchAll('intelligence_settings', [FALLBACK_CONTENT.intelligence.settings]),
    fetchAll('intelligence_industries', FALLBACK_CONTENT.intelligence.industries),
    fetchAll('intelligence_steps', FALLBACK_CONTENT.intelligence.steps),
    fetchAll('intelligence_pathways', FALLBACK_CONTENT.intelligence.pathways),
    fetchAll('about_section', [FALLBACK_CONTENT.about.section]),
    fetchAll('about_philosophy', FALLBACK_CONTENT.about.philosophy),
    fetchAll('expertise_items', FALLBACK_CONTENT.expertise),
    fetchAll('work_projects', FALLBACK_CONTENT.work.projects),
    fetchAll('work_clients', FALLBACK_CONTENT.work.clients),
    fetchAll('services_items', FALLBACK_CONTENT.services),
    fetchAll('experience_items', FALLBACK_CONTENT.experience.roles),
    fetchAll('freelance_projects', FALLBACK_CONTENT.experience.freelance),
    fetchAll('stack_groups', FALLBACK_CONTENT.stack),
    fetchAll('credentials_certifications', FALLBACK_CONTENT.credentials.certifications),
    fetchAll('credentials_education', FALLBACK_CONTENT.credentials.education),
    fetchAll('contact_section', [FALLBACK_CONTENT.contact.section]),
    fetchAll('contact_socials', FALLBACK_CONTENT.contact.socials),
    fetchAll('contact_faqs', FALLBACK_CONTENT.contact.faqs),
    fetchAll('site_settings', [FALLBACK_CONTENT.siteSettings])
  ]);

  return {
    hero: heroRows[0] || FALLBACK_CONTENT.hero,
    impact,
    intelligence: {
      settings: intSettings[0] || FALLBACK_CONTENT.intelligence.settings,
      industries,
      steps,
      pathways
    },
    about: {
      section: aboutRows[0] || FALLBACK_CONTENT.about.section,
      philosophy
    },
    expertise,
    work: { projects, clients },
    services,
    experience: { roles, freelance },
    stack,
    credentials: { certifications, education },
    contact: { section: contactRows[0] || FALLBACK_CONTENT.contact.section, socials, faqs },
    siteSettings: siteRows[0] || FALLBACK_CONTENT.siteSettings
  };
}

export function revalidateCmsSection(tableName) {
  const tag = TABLE_CACHE_TAGS[tableName];
  if (tag) revalidateTag(tag);
  revalidatePath('/');
  revalidatePath('/portfolio');
  revalidatePath('/services');
  revalidatePath('/awards');
  revalidatePath('/contact');
}
