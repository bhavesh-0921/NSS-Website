/**
 * SITE CONTENT — all visitor-facing copy in one place.
 * Numbers are NOT here: they come live from the platform database
 * (Admin → Reports → Platform Statistics for verified overrides).
 *
 * The design language: warm paper, soft ink, one brick-red accent,
 * Fraunces serif for display, Archivo for text, Plex Mono for labels.
 */

export const site = {
  name: 'NSS MMMUT',
  wordmark: { solid: 'NSS', muted: 'MMMut' },
  tagline: 'Service that moves beyond the campus.',
  motto: 'Not Me But You',
  contact: {
    email: 'nss@mmmut.ac.in',
    address: 'Madan Mohan Malaviya University of Technology, Gorakhpur, Uttar Pradesh — 273010',
  },
  socials: {
    instagram: 'https://instagram.com/',
    youtube: 'https://youtube.com/',
    linkedin: 'https://linkedin.com/',
  },

  heroSlides: [
    {
      image: '/images/hero-welcome.jpg',
      kicker: 'National Service Scheme · MMMUT Gorakhpur',
      title: 'Service that moves beyond the campus.',
      description:
        'A student-run cell of Madan Mohan Malaviya University of Technology. Every act of service here is recorded, verified and recognised.',
      primary: { label: 'Explore AAYANSH', to: '/campaigns/aayansh' },
      secondary: { label: 'Who we are', to: '/about' },
    },
    {
      image: '/images/hero-aayansh.jpg',
      kicker: 'The flagship campaign · Live now',
      title: 'A Diwali of dignity, for everyone.',
      description:
        'Stationery, books, blankets and sweets — contributed by students, packed by volunteers, delivered before Diwali night.',
      primary: { label: 'Contribute now', to: '/campaigns/aayansh/register' },
      secondary: { label: 'How it works', to: '/campaigns/aayansh' },
    },
    {
      image: '/images/about-team.jpg',
      kicker: 'The NSS motto',
      title: 'Not Me But You.',
      description:
        'The welfare of an individual is ultimately dependent on the welfare of society as a whole. That belief runs everything we do.',
      primary: { label: 'About the cell', to: '/about' },
      secondary: { label: 'Our impact', to: '/about' },
    },
  ],

  about: {
    eyebrow: 'Who we are',
    statement: 'A student-run service cell of the university, working in the villages and streets around it.',
    paragraphs: [
      'The National Service Scheme at MMMUT is a cell of student volunteers, led by faculty advisors and a core secretary panel. We run education, health, environment and awareness programmes in the adopted communities around Gorakhpur — planned by students, executed by students, accounted for by students.',
      'This platform is our ledger. Events, campaigns, contributions and hours — everything is recorded here, verified by organisers, and converted into a service record each volunteer can carry with them.',
    ],
    mottoText:
      'The welfare of an individual is ultimately dependent on the welfare of society as a whole. This is the essence of democratic living and the belief behind every hour we volunteer.',
    mottoLabel: 'The NSS motto — Not Me But You',
    image: '/images/hero-aayansh.jpg',
    imageCaption: 'AAYANSH collection drive — volunteers sorting contributions at the NSS office.',
  },

  getInvolved: [
    { title: 'Contribute to AAYANSH', text: 'Items, funds or a few evenings of your time — the flow takes under two minutes.', to: '/campaigns/aayansh/register' },
    { title: 'Read the cause', text: 'What AAYANSH is, who it reaches, and exactly how your contribution travels.', to: '/campaigns/aayansh' },
    { title: 'Explore the cell', text: 'What the National Service Scheme is, our six wings, and how points work.', to: '/about' },
    { title: 'Sign in', text: 'Your Google account is your identity here. Your record begins with the first verified action.', to: '/login' },
  ],

  // Annual brochure — drop real page scans into client/public/images/brochure/
  // (page-01.jpg … page-NN.jpg) and update `pages` count. The download button
  // serves /brochure.pdf from the same folder convention (client/public).
  brochure: {
    eyebrow: 'Special publication · 2026',
    title: 'ग्रामोत्थान ’26',
    titleAccent: 'Convocation Booklet',
    description:
      'Leaf through the pages of the Gramothaan ’26 Convocation Booklet — the guests, the villages, the volunteers and every moment of the conclave, published by NSS MMMUT. Turn pages right here, or download the full booklet.',
    points: ['All 154 pages, in full colour', 'Guests, wings and volunteer moments'],
    downloadLabel: 'Download PDF Booklet',
    pdfUrl: '/brochure.pdf',
    // Gramothaan '26 Convocation Booklet — 154 rendered pages
    pages: Array.from({ length: 154 }, (_, i) => `/images/brochure/page-${String(i + 1).padStart(3, '0')}.jpg`),
  },

  // DEMO DATA — shown only when the live API is unreachable (e.g. the
  // frontend is hosted before the backend/DB goes live). Replace the real
  // database numbers by deploying the API; these then fade out of use.
  demo: {
    stats: {
      studentsEngaged: 1250,
      eventsConducted: 87,
      peopleReached: 15400,
      contributionsVerified: 3260,
    },
    campaign: {
      slug: 'aayansh',
      tagline: 'A Diwali of dignity, for everyone.',
      cause:
        'Stationery kits, story books, blankets, toys, sweets and dry rations — contributed by students, packed by volunteers and delivered to adopted villages before Diwali night. Every contribution is verified by the NSS core team and counted in your service record.',
      endDate: '2026-10-18T00:00:00.000Z',
      stats: { contributors: 640, itemsCollected: 3400, fundsRaised: 86500, volunteers: 215 },
    },
    events: [
      { slug: 'blood-donation-camp', title: 'Raktadaan — Blood Donation Camp', description: 'The semester blood donation camp in collaboration with the Gorakhpur blood bank. Donors receive recognition points and a certificate.', category: 'Blood Donation', location: 'Central Auditorium', startDate: '2026-08-12T04:00:00.000Z', endDate: '2026-08-12T10:00:00.000Z', image: '/images/event-blood.jpg', computedStatus: 'completed', registrationState: 'closed', registeredCount: 184, capacity: 200 },
      { slug: 'shiksha-evening-classes', title: 'Shiksha — Evening Learning Centre', description: 'Weekly evening classes for children of the adopted village: maths, science and reading, taught by volunteer batches.', category: 'Education', location: 'Adopted Village Centre', startDate: '2026-09-01T10:30:00.000Z', endDate: '2026-12-15T12:30:00.000Z', image: '/images/event-teaching.jpg', computedStatus: 'ongoing', registrationState: 'open', registeredCount: 96, capacity: 120 },
      { slug: 'swachhata-drive', title: 'Swachhata Pakhwada — Cleanliness Drive', description: 'A two-week cleanliness sprint across campus, the nearby market and the village pond area, with segregation and disposal drives.', category: 'Cleanliness', location: 'Campus & nearby market', startDate: '2026-09-20T03:30:00.000Z', endDate: '2026-10-04T09:00:00.000Z', image: '/images/event-cleanliness.jpg', computedStatus: 'upcoming', registrationState: 'open', registeredCount: 142, capacity: 200 },
      { slug: 'vriksharopan-plantation', title: 'Vriksharopan — Monsoon Plantation', description: 'Native-species plantation along the campus boundary and village school grounds, with a year-long care roster for saplings.', category: 'Plantation', location: 'Campus boundary & village school', startDate: '2026-07-08T03:00:00.000Z', endDate: '2026-07-08T08:00:00.000Z', image: '/images/event-plantation.jpg', computedStatus: 'completed', registrationState: 'closed', registeredCount: 210, capacity: 250 },
      { slug: 'jagrukta-awareness-rally', title: 'Jagrukta — Voter & Health Awareness Rally', description: 'A student rally through Gorakhpur covering voter registration, dengue prevention and hygiene awareness.', category: 'Awareness', location: 'Gorakhpur city circuit', startDate: '2026-10-02T03:00:00.000Z', endDate: '2026-10-02T07:00:00.000Z', image: '/images/event-rally.jpg', computedStatus: 'upcoming', registrationState: 'open', registeredCount: 175, capacity: 300 },
      { slug: 'aahar-plastic-free-drive', title: 'Aahar — Plastic-Free Campus Drive', description: 'Collection and audit of single-use plastic across hostels, with a reuse workshop and a pledge wall.', category: 'Environment', location: 'Hostel quadrangle', startDate: '2026-08-25T04:00:00.000Z', endDate: '2026-08-25T09:00:00.000Z', image: '/images/event-plastic.jpg', computedStatus: 'completed', registrationState: 'closed', registeredCount: 158, capacity: 180 },
    ],
    gallery: [
      { _id: 'g1', imageUrl: '/images/event-blood.jpg', title: 'Blood donation camp — the morning queue', category: 'Health' },
      { _id: 'g2', imageUrl: '/images/event-teaching.jpg', title: 'Evening classes at the adopted village', category: 'Education' },
      { _id: 'g3', imageUrl: '/images/event-cleanliness.jpg', title: 'Swachhata drive — campus and beyond', category: 'Environment' },
      { _id: 'g4', imageUrl: '/images/event-plantation.jpg', title: 'Plantation drive, monsoon season', category: 'Environment' },
      { _id: 'g5', imageUrl: '/images/event-rally.jpg', title: 'Awareness rally through Gorakhpur', category: 'Awareness' },
      { _id: 'g6', imageUrl: '/images/event-literacy.jpg', title: 'Book distribution, literacy wing', category: 'Education' },
      { _id: 'g7', imageUrl: '/images/event-health.jpg', title: 'Health check-up camp', category: 'Health' },
      { _id: 'g8', imageUrl: '/images/event-plastic.jpg', title: 'Single-use plastic collection drive', category: 'Environment' },
    ],
  },

  video: {
    eyebrow: 'NSS in motion',
    title: 'See the spirit, not just the numbers.',
    description:
      'Orientation, camps, drives and the people behind them — the cell on film. Subscribe to the official channel for every new release.',
    youtubeId: 'K1XZuaPU3XA',
    channelUrl: 'https://www.youtube.com/@NSSMMMUTofficial',
    channelLabel: 'Watch on YouTube',
  },

  footer: {
    blurb: 'The official digital home of the National Service Scheme cell, MMMUT Gorakhpur. Records over claims.',
    platformLinks: [
      { label: 'Events', to: '/events' },
      { label: 'AAYANSH', to: '/campaigns/aayansh' },
      { label: 'Gallery', to: '/gallery' },
      { label: 'Reports', to: '/reports' },
      { label: 'About', to: '/about' },
    ],
    studentLinks: [
      { label: 'Student login', to: '/login' },
      { label: 'Dashboard', to: '/student' },
      { label: 'My impact', to: '/student/impact' },
      { label: 'Contribution status', to: '/campaigns/aayansh/status' },
    ],
  },
};
