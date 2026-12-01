const ts = '2026-12-01T00:00:00.000Z';

export const FALLBACK_CONTENT = {
  hero: {
    id: '11111111-1111-4111-8111-111111111101',
    headline_prefix: 'Syed Bilal builds,',
    highlight_word: 'analyzes,',
    headline_suffix: 'and edits stories.',
    role_pill_text: 'SOFTWARE · DATA · AI SOLUTIONS · VIDEO EDITING',
    location_badge: 'KARACHI, PAKISTAN',
    paragraph:
      'From enterprise platforms and clear, actionable dashboards to AI products and compelling edits—your ideas, delivered end to end.',
    cta_primary_label: 'Let’s Talk',
    cta_primary_url: '/contact#project-form',
    cta_primary_new_tab: false,
    cta_secondary_label: 'Explore Solutions',
    cta_secondary_url: '#solutions',
    cta_secondary_new_tab: false,
    cta_demo_label: 'Try the AI receptionist demo',
    cta_demo_url: '#ai-experience',
    cta_demo_new_tab: false,
    scroll_cue_text: 'Scroll to descend',
    order_index: 0,
    published: true,
    updated_at: ts
  },
  impact: [
    { id: '22222222-2222-4222-8222-222222222201', stat_value: '6+', label: 'Years in Software Engineering', order_index: 0, published: true, updated_at: ts },
    { id: '22222222-2222-4222-8222-222222222202', stat_value: '8+', label: 'Enterprise Projects', order_index: 1, published: true, updated_at: ts },
    { id: '22222222-2222-4222-8222-222222222203', stat_value: '4+', label: 'Years in Video & Media', order_index: 2, published: true, updated_at: ts },
    { id: '22222222-2222-4222-8222-222222222204', stat_value: '4', label: 'Connected Disciplines', order_index: 3, published: true, updated_at: ts }
  ],
  intelligence: {
    settings: {
      id: '33333333-3333-4333-8333-333333333301',
      kicker: '03 · Interactive Lab',
      title: 'Intelligence.',
      description:
        'Explore how an automated assistant qualifies enquiries and guides customers toward an appointment, or select a business goal to preview a starting architecture.',
      explorer_heading: 'What would you like to improve?',
      console_title: 'AI Appointment Receptionist',
      console_subtitle: 'Interactive simulation',
      disclaimer:
        'A local, scripted demonstration. No real AI call, calendar integration or personal data collection is involved.',
      order_index: 0,
      published: true,
      updated_at: ts
    },
    industries: [
      { id: '33333333-3333-4333-8333-333333333401', slug: 'healthcare', label: 'Hospital', role_name: 'hospital', services: ['General consultation', 'Follow-up visit'], order_index: 0, published: true, updated_at: ts },
      { id: '33333333-3333-4333-8333-333333333402', slug: 'dental', label: 'Dental', role_name: 'dental clinic', services: ['Dental check-up', 'Teeth cleaning'], order_index: 1, published: true, updated_at: ts },
      { id: '33333333-3333-4333-8333-333333333403', slug: 'aesthetic', label: 'Aesthetics', role_name: 'aesthetic clinic', services: ['Skin consultation', 'Treatment consultation'], order_index: 2, published: true, updated_at: ts },
      { id: '33333333-3333-4333-8333-333333333404', slug: 'roofing', label: 'Roofing', role_name: 'roofing company', services: ['Roof inspection', 'Repair estimate'], order_index: 3, published: true, updated_at: ts }
    ],
    steps: [
      { id: '33333333-3333-4333-8333-333333333501', step_number: '01', label: 'Enquiry received', order_index: 0, published: true, updated_at: ts },
      { id: '33333333-3333-4333-8333-333333333502', step_number: '02', label: 'Intent understood', order_index: 1, published: true, updated_at: ts },
      { id: '33333333-3333-4333-8333-333333333503', step_number: '03', label: 'Time selected', order_index: 2, published: true, updated_at: ts },
      { id: '33333333-3333-4333-8333-333333333504', step_number: '04', label: 'Demo confirmation', order_index: 3, published: true, updated_at: ts }
    ],
    pathways: [
      {
        id: '33333333-3333-4333-8333-333333333601',
        goal_key: 'ai',
        badge_code: 'AI',
        category: '01 / AI',
        title: 'Capture more enquiries',
        subtitle: 'Appointment workflows & agents',
        recommended_solution: 'AI appointment receptionist',
        description: 'Explore how an automated assistant can guide customer enquiries towards a booking.',
        cta_label: 'Try the demo ↗',
        cta_url: '#receptionist-console',
        cta_new_tab: false,
        primary_cta_label: 'Let’s Talk',
        primary_cta_url: '/contact?category=ai#project-form',
        primary_cta_new_tab: false,
        order_index: 0,
        published: true,
        updated_at: ts
      },
      {
        id: '33333333-3333-4333-8333-333333333602',
        goal_key: 'software',
        badge_code: 'SAAS',
        category: '02 / SAAS',
        title: 'Build a digital product',
        subtitle: 'Custom applications & CMS',
        recommended_solution: 'Custom SaaS and enterprise platforms',
        description: 'Build a tailored digital product, CMS or business workflow around your requirements.',
        cta_label: 'Explore services ↗',
        cta_url: '/services',
        cta_new_tab: false,
        primary_cta_label: 'Let’s Talk',
        primary_cta_url: '/contact?category=software#project-form',
        primary_cta_new_tab: false,
        order_index: 1,
        published: true,
        updated_at: ts
      },
      {
        id: '33333333-3333-4333-8333-333333333603',
        goal_key: 'data',
        badge_code: 'BI',
        category: '03 / DATA',
        title: 'Understand my numbers',
        subtitle: 'Dashboards & BI reporting',
        recommended_solution: 'Business intelligence dashboards',
        description: 'Turn structured information into useful dashboards, reporting and decision support.',
        cta_label: 'View portfolio ↗',
        cta_url: '/portfolio',
        cta_new_tab: false,
        primary_cta_label: 'Let’s Talk',
        primary_cta_url: '/contact?category=data#project-form',
        primary_cta_new_tab: false,
        order_index: 2,
        published: true,
        updated_at: ts
      },
      {
        id: '33333333-3333-4333-8333-333333333604',
        goal_key: 'video',
        badge_code: 'MEDIA',
        category: '04 / MEDIA',
        title: 'Tell a better story',
        subtitle: 'Editing & post-production',
        recommended_solution: 'Creative media and storytelling',
        description: 'Explore video editing, post-production and content support for your brand.',
        cta_label: 'View media work ↗',
        cta_url: '/portfolio#media-work',
        cta_new_tab: false,
        primary_cta_label: 'Let’s Talk',
        primary_cta_url: '/contact?category=video#project-form',
        primary_cta_new_tab: false,
        order_index: 3,
        published: true,
        updated_at: ts
      }
    ]
  },
  about: {
    section: {
      id: '44444444-4444-4444-8444-444444444401',
      kicker: '04 · Narrative',
      title: 'About.',
      narrative_lead:
        'Whether it’s an enterprise CMS platform, an analytics dashboard, an intelligent AI application or visual content that needs to connect, I own the entire journey end to end.',
      narrative_body:
        'My engineering foundation gives me the discipline to build dependable architectures, data analytics gives me clarity on user behavior and metrics, AI lets me automate intelligently, and creative media ensures every story is communicated with purpose.',
      portrait_url: '/assets/resumeimg-000.jpg',
      profile_name: 'Syed Bilal Faheem',
      profile_role: 'Technology Consultant · Software Engineer',
      order_index: 0,
      published: true,
      updated_at: ts
    },
    philosophy: [
      { id: '44444444-4444-4444-8444-444444444501', title: 'End-to-End Ownership', description: 'One technical and creative owner from architecture to final delivery.', order_index: 0, published: true, updated_at: ts },
      { id: '44444444-4444-4444-8444-444444444502', title: 'Decision-Ready Metrics', description: 'Systems paired with clear telemetry and executive BI visibility.', order_index: 1, published: true, updated_at: ts }
    ]
  },
  expertise: [
    { id: '55555555-5555-4555-8555-555555555501', number_label: '01', title: 'Software Engineering', description: 'Scalable websites, enterprise CMS platforms and reliable applications built around real business requirements.', icon_name: 'code', order_index: 0, published: true, updated_at: ts },
    { id: '55555555-5555-4555-8555-555555555502', number_label: '02', title: 'Data Analytics & BI', description: 'Clear dashboards, KPI reporting and business intelligence that turn complex data into practical decisions.', icon_name: 'chart', order_index: 1, published: true, updated_at: ts },
    { id: '55555555-5555-4555-8555-555555555503', number_label: '03', title: 'AI & Intelligent Solutions', description: 'Purposeful AI products, intelligent workflows and automation designed to solve useful, everyday problems.', icon_name: 'brain', order_index: 2, published: true, updated_at: ts },
    { id: '55555555-5555-4555-8555-555555555504', number_label: '04', title: 'Creative Media', description: 'Story-led video editing, post-production and digital content shaped for clarity, attention and impact.', icon_name: 'film', order_index: 3, published: true, updated_at: ts }
  ],
  work: {
    projects: [
      {
        id: '66666666-6666-4666-8666-666666666601',
        slug: 'honda-middle-east',
        title: 'Honda Middle East',
        client: 'Honda Middle East',
        category: 'Middle East & GCC',
        impact_metric: 'Enterprise Scale',
        description: 'Contributed to a content-rich automotive platform through Sitecore development, reusable components and enterprise support.',
        details: 'Contributed to the development and maintenance of Honda Middle East’s content-rich automotive experience.',
        thumbnail_url: '/assets/projects/honda-middle-east.jpg',
        case_study_url: '/portfolio',
        case_study_new_tab: false,
        live_url: 'https://honda-mideast.com/en/',
        live_new_tab: true,
        tags: ['Sitecore', '.NET', 'Automotive'],
        featured: true,
        order_index: 0,
        published: true,
        updated_at: ts
      },
      {
        id: '66666666-6666-4666-8666-666666666602',
        slug: 'dubai-culture',
        title: 'Dubai Culture',
        client: 'Dubai Culture',
        category: 'Middle East & GCC',
        impact_metric: 'Public-sector Delivery',
        description: 'Supported a government digital experience with modular Sitecore functionality and scalable content delivery.',
        details: 'Worked on a government digital platform for Dubai Culture using modular Sitecore development.',
        thumbnail_url: '/assets/projects/dubai-culture.jpg',
        case_study_url: '/portfolio',
        case_study_new_tab: false,
        live_url: 'https://www.dubaiculture.gov.ae/',
        live_new_tab: true,
        tags: ['Sitecore', '.NET', 'Government'],
        featured: true,
        order_index: 1,
        published: true,
        updated_at: ts
      },
      {
        id: '66666666-6666-4666-8666-666666666603',
        slug: 'plan-my-trip',
        title: 'Plan My Trip',
        client: 'Independent Product',
        category: 'AI & Web Projects',
        impact_metric: 'AI-powered Planning',
        description: 'A Pakistan-focused travel planner that helps users organize itineraries and trip details.',
        details: 'Developed a Pakistan-focused travel-planning application powered by modern web development and generative AI.',
        thumbnail_url: '/assets/projects/plan-my-trip-cover.png',
        case_study_url: '/portfolio',
        case_study_new_tab: false,
        live_url: 'https://pak-trip.vercel.app/',
        live_new_tab: true,
        tags: ['Next.js', 'Generative AI', 'Travel Tech'],
        featured: true,
        order_index: 2,
        published: true,
        updated_at: ts
      },
      {
        id: '66666666-6666-4666-8666-666666666604',
        slug: 'karachi-to-kashmir',
        title: 'Karachi to Kashmir',
        client: 'Independent Story',
        category: 'AI & Web Projects',
        impact_metric: '9-Day Interactive Journey',
        description: 'An immersive road-trip experience combining an interactive 9-day itinerary with a cinematic route teaser.',
        details: 'Created a responsive travel-story experience pairing a 9-day itinerary with a cinematic teaser.',
        thumbnail_url: '/assets/projects/karachi-to-kashmir.jpg',
        case_study_url: '/projects/karachi-to-kashmir.html',
        case_study_new_tab: false,
        live_url: '/projects/karachi-to-kashmir.html',
        live_new_tab: false,
        tags: ['Interactive Storytelling', 'HTML', 'CSS', 'JavaScript', 'Cinematic Media'],
        featured: true,
        order_index: 3,
        published: true,
        updated_at: ts
      },
      {
        id: '66666666-6666-4666-8666-666666666605',
        slug: 'monthly-expense-dashboard',
        title: 'Monthly Expense Dashboard',
        client: 'Financial Analytics',
        category: 'AI & Web Projects',
        impact_metric: 'Real-Time P&L Visibility',
        description: 'A financial management tool for tracking spending, aggregation and profit or loss visibility.',
        details: 'Responsive financial dashboard built on Next.js.',
        thumbnail_url: '/assets/visuals/expense-concept.svg',
        case_study_url: '/portfolio',
        case_study_new_tab: false,
        live_url: 'https://monthly-expense-dashboard.vercel.app/',
        live_new_tab: true,
        tags: ['Next.js', 'Analytics', 'Vercel'],
        featured: false,
        order_index: 4,
        published: true,
        updated_at: ts
      },
      {
        id: '66666666-6666-4666-8666-666666666606',
        slug: 'qaza-namaz-tracker',
        title: 'Qaza Namaz Tracker',
        client: 'Personal Utility',
        category: 'AI & Web Projects',
        impact_metric: 'Persistent Cloud Sync',
        description: 'A structured application for recording missed prayers and tracking long-term progress.',
        details: 'Focused utility application built with Next.js and Supabase.',
        thumbnail_url: '/assets/visuals/prayer-concept.svg',
        case_study_url: '/portfolio',
        case_study_new_tab: false,
        live_url: 'https://qaza-namaz-tracker-lovat.vercel.app/',
        live_new_tab: true,
        tags: ['Next.js', 'Supabase', 'Web App'],
        featured: false,
        order_index: 5,
        published: true,
        updated_at: ts
      }
    ],
    clients: [
      { id: '66666666-6666-4666-8666-666666667701', name: 'Dunlop Tyres', logo_url: '/assets/projects/dunlop-tyres.jpg', url: 'https://www.dunloptyres.com/en/', url_new_tab: true, order_index: 0, published: true, updated_at: ts },
      { id: '66666666-6666-4666-8666-666666667702', name: 'Falken Tyres', logo_url: '/assets/projects/falken-tyres.jpg', url: 'https://www.falkentyre.com/en', url_new_tab: true, order_index: 1, published: true, updated_at: ts },
      { id: '66666666-6666-4666-8666-666666667703', name: 'Abu Dhabi Sustainability Group', logo_url: '/assets/projects/abu-dhabi-sustainability-group.jpg', url: 'https://www.adsg.ae/', url_new_tab: true, order_index: 2, published: true, updated_at: ts },
      { id: '66666666-6666-4666-8666-666666667704', name: 'Department of Energy', logo_url: '/assets/projects/department-of-energy.jpg', url: 'https://www.doe.gov.ae/', url_new_tab: true, order_index: 3, published: true, updated_at: ts },
      { id: '66666666-6666-4666-8666-666666667705', name: 'Department of Health', logo_url: '/assets/projects/department-of-health.jpg', url: 'https://www.doh.gov.ae/en/', url_new_tab: true, order_index: 4, published: true, updated_at: ts },
      { id: '66666666-6666-4666-8666-666666667706', name: 'Leejam Fitness', logo_url: '/assets/projects/leejam-fitness.jpg', url: 'https://www.fitnesstime.com.sa/en', url_new_tab: true, order_index: 5, published: true, updated_at: ts },
      { id: '66666666-6666-4666-8666-666666667707', name: 'Al-Ghanim', logo_url: '/assets/projects/al-ghanim.jpg', url: 'https://www.alghanim.com/', url_new_tab: true, order_index: 6, published: true, updated_at: ts }
    ]
  },
  services: [
    { id: '77777777-7777-4777-8777-777777777701', eyebrow: '01 / Software', title: 'Software Projects', description: 'Reliable websites, CMS platforms and custom applications built around your workflow.', scope_details: 'Custom web applications, content management architecture and integrated business systems.', price: 'Custom quote', unit: 'by scope', cta_label: 'Let’s Talk', cta_url: '/contact?category=software#project-form', cta_new_tab: false, order_index: 0, published: true, updated_at: ts },
    { id: '77777777-7777-4777-8777-777777777702', eyebrow: '02 / Data', title: 'Data Projects', description: 'Dashboards, reporting and analytics that turn operational figures into clear decisions.', scope_details: 'KPI dashboards, financial reporting and interactive intelligence views.', price: 'Custom quote', unit: 'by scope', cta_label: 'Let’s Talk', cta_url: '/contact?category=data#project-form', cta_new_tab: false, order_index: 1, published: true, updated_at: ts },
    { id: '77777777-7777-4777-8777-777777777703', eyebrow: '03 / AI', title: 'AI Solution Driven Projects', description: 'Practical AI workflows, assistants and automation that reduce repetitive manual tasks.', scope_details: 'Appointment receptionists, automated qualification pipelines and custom model integrations.', price: 'Custom quote', unit: 'by scope', cta_label: 'Let’s Talk', cta_url: '/contact?category=ai#project-form', cta_new_tab: false, order_index: 2, published: true, updated_at: ts },
    { id: '77777777-7777-4777-8777-777777777704', eyebrow: '04 / Media', title: 'Video Editing Services', description: 'Story-led videos, short-form social edits and structured channel support.', scope_details: 'Long-form YouTube editing, vertical reels, pacing and finishing workflows.', price: '$60–$600', unit: 'per project', cta_label: 'Let’s Talk', cta_url: '/contact?category=video#project-form', cta_new_tab: false, order_index: 3, published: true, updated_at: ts }
  ],
  experience: {
    roles: [
      {
        id: '88888888-8888-4888-8888-888888888801',
        role: 'Technology Consultant',
        company: 'Ernst & Young (EY)',
        location: 'Karachi, Pakistan',
        start_date: '2023',
        end_date: 'Present',
        summary:
          'Contributing to high-scale enterprise digital platforms for government and commercial entities across the GCC, focusing on modular architecture, code quality, new features and long-term maintainability.',
        bullets: [
          'Architected modular Sitecore Helix components for government and enterprise portals.',
          'Led code quality reviews, feature delivery, and production maintainability.'
        ],
        order_index: 0,
        published: true,
        updated_at: ts
      },
      {
        id: '88888888-8888-4888-8888-888888888802',
        role: 'Software Engineer Backend',
        company: 'The Collective (Traffic Digital & Greenlight Labs)',
        location: 'Karachi, Pakistan',
        start_date: '2018',
        end_date: '2023',
        summary:
          'Engineered and maintained enterprise platforms for multinational automotive, health and public-sector clients across the Middle East while collaborating closely across design and QA.',
        bullets: [
          'Delivered enterprise .NET CMS experiences for Honda Middle East, Dunlop, Falken, and Dubai Culture.',
          'Partnered closely with design, frontend, and QA across regional GCC engagements.'
        ],
        order_index: 1,
        published: true,
        updated_at: ts
      }
    ],
    freelance: [
      {
        id: '88888888-8888-4888-8888-888888888901',
        title: 'Freelance & Product Projects',
        description:
          'Designing and shipping modern full-stack products spanning intelligent workflow automation, interactive analytics tools and travel planning utilities.',
        url: 'https://pak-trip.vercel.app/',
        url_new_tab: true,
        order_index: 0,
        published: true,
        updated_at: ts
      }
    ]
  },
  stack: [
    {
      id: '99999999-9999-4999-8999-999999999901',
      group_name: 'CMS & Backend',
      items: ['Sitecore', 'Kentico', 'Sitefinity', 'WordPress', 'ASP.NET MVC', 'MVC 5', 'Entity Framework', 'LINQ', 'JavaScript / jQuery'].map((name) => ({ name, url: '' })),
      order_index: 0,
      published: true,
      updated_at: ts
    },
    {
      id: '99999999-9999-4999-8999-999999999902',
      group_name: 'Languages',
      items: ['C#', 'Python', 'JavaScript', 'R', 'C++', 'Java (Basic)'].map((name) => ({ name, url: '' })),
      order_index: 1,
      published: true,
      updated_at: ts
    },
    {
      id: '99999999-9999-4999-8999-999999999903',
      group_name: 'Data & BI',
      items: ['Power BI', 'Advanced DAX', 'Power Query', 'Tableau', 'Excel', 'Financial Dashboards', 'KPI Reporting', 'MySQL', 'Oracle 10G', 'SSMS', 'Jupyter / Colab'].map((name) => ({ name, url: '' })),
      order_index: 2,
      published: true,
      updated_at: ts
    },
    {
      id: '99999999-9999-4999-8999-999999999904',
      group_name: 'AI & Modern Web',
      items: ['Next.js', 'React', 'Three.js', 'GSAP', 'Vercel', 'Supabase', 'AI APIs', 'Generative AI', 'Automation'].map((name) => ({ name, url: '' })),
      order_index: 3,
      published: true,
      updated_at: ts
    }
  ],
  credentials: {
    certifications: [
      {
        id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa01',
        type_label: 'Certification',
        title: 'Sitecore 10 .NET Developer Certification',
        issuer: 'Sitecore',
        date_label: 'Certified',
        description:
          'Professional certification validating expertise in building scalable enterprise experiences on Sitecore, including Helix architecture principles.',
        credential_url: '',
        credential_new_tab: true,
        order_index: 0,
        published: true,
        updated_at: ts
      },
      {
        id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa02',
        type_label: 'Certification',
        title: 'Power BI — Advanced DAX & Power Query',
        issuer: 'Microsoft / BI Training',
        date_label: 'Certified',
        description:
          'Certified proficiency in analytical expressions and data shaping workflows for scalable business intelligence reporting.',
        credential_url: '',
        credential_new_tab: true,
        order_index: 1,
        published: true,
        updated_at: ts
      },
      {
        id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaa03',
        type_label: 'Knowledge Sharing',
        title: 'Enterprise CMS Training',
        issuer: 'Client Advisory',
        date_label: 'Ongoing',
        description:
          'Delivered hands-on operational training sessions enabling client teams to manage enterprise publishing autonomously.',
        credential_url: '',
        credential_new_tab: true,
        order_index: 2,
        published: true,
        updated_at: ts
      }
    ],
    education: [
      {
        id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbb01',
        degree: 'Bachelor of Science, Computer Science',
        institution: 'Iqra University',
        location: 'Karachi, Pakistan',
        date_label: 'Completed',
        description: 'Undergraduate degree in computer science, algorithms, databases, and software systems.',
        order_index: 0,
        published: true,
        updated_at: ts
      }
    ]
  },
  contact: {
    section: {
      id: 'cccccccc-cccc-4ccc-8ccc-cccccccccc01',
      kicker: '11 · Finale',
      title: 'Contact.',
      body: 'Bring the brief, the challenge or the rough idea—you’ll get a clear plan, joined-up execution and a finished result built around your goals.',
      cta_label: 'Let’s Talk',
      cta_url: '/contact#project-form',
      cta_new_tab: false,
      email: 'bilalfaheem47@gmail.com',
      whatsapp_label: 'WhatsApp',
      whatsapp_url: 'https://wa.me/923362607836',
      whatsapp_new_tab: true,
      order_index: 0,
      published: true,
      updated_at: ts
    },
    socials: [
      { id: 'cccccccc-cccc-4ccc-8ccc-ccccccccc101', label: 'LinkedIn', url: 'https://www.linkedin.com/in/syed-bilal-faheem-7299a415/', open_in_new_tab: true, order_index: 0, published: true, updated_at: ts }
    ],
    faqs: [
      { id: 'cccccccc-cccc-4ccc-8ccc-ccccccccc201', question: 'What kinds of projects can we discuss?', answer: 'Enterprise CMS engineering, interactive data dashboards, custom SaaS, AI appointment workflows and creative video editing.', order_index: 0, published: true, updated_at: ts },
      { id: 'cccccccc-cccc-4ccc-8ccc-ccccccccc202', question: 'Can we integrate with existing systems?', answer: 'Yes. We review your existing platforms, APIs, security constraints and workflows before locking scope.', order_index: 1, published: true, updated_at: ts }
    ]
  },
  siteSettings: {
    id: 'dddddddd-dddd-4ddd-8ddd-dddddddddd01',
    site_title: 'Syed Bilal — Software, Data, AI & Media',
    meta_description:
      'Syed Bilal Faheem — Software Engineer, Data Analyst, AI Solutions Developer and Digital Media professional with enterprise experience across the Middle East & GCC.',
    og_image_url: '',
    favicon_url: '/assets/favicon.svg',
    footer_brand: 'SB · Syed Bilal Faheem',
    footer_copyright: 'Syed Bilal Faheem. All rights reserved.',
    footer_links: [
      { label: 'Hero', url: '#hero', open_in_new_tab: false },
      { label: 'Impact', url: '#stats', open_in_new_tab: false },
      { label: 'Intelligence', url: '#ai-experience', open_in_new_tab: false },
      { label: 'About', url: '#about', open_in_new_tab: false },
      { label: 'Expertise', url: '#expertise', open_in_new_tab: false },
      { label: 'Work', url: '#projects', open_in_new_tab: false },
      { label: 'Services', url: '#services', open_in_new_tab: false },
      { label: 'Experience', url: '#experience', open_in_new_tab: false },
      { label: 'Stack', url: '#skills', open_in_new_tab: false },
      { label: 'Credentials', url: '#credentials', open_in_new_tab: false },
      { label: 'Contact', url: '#contact', open_in_new_tab: false }
    ],
    order_index: 0,
    published: true,
    updated_at: ts
  }
};
