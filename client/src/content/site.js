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

  /**
   * heroTheme — the ONE panel treatment shared by every hero slide.
   *   'light' → white panel, indigo type (the default: clean and airy)
   *   'dark'  → deep-indigo panel, paper type
   * This is deliberately global rather than per-slide. A per-slide panel made
   * one slide look like it belonged to a different website, so the control now
   * lives in Admin → Site Content → Panel style and themes the whole carousel.
   */
  heroTheme: 'light',

  /** The opening carousel. Every slide shares `heroTheme` above. */
  heroSlides: [
    {
      image: '/images/hero-welcome.jpg',
      kicker: 'National Service Scheme · MMMUT Gorakhpur',
      title: 'Service that moves beyond the campus.',
      description:
        'A student-run cell of Madan Mohan Malaviya University of Technology. Every act of service here is recorded, verified and recognised.',
      primary: { label: 'Explore events', to: '/events' },
      secondary: { label: 'Who we are', to: '/about' },
    },
    {
      image: '/images/about-team.jpg',
      kicker: 'The NSS motto',
      title: 'Not Me But You.',
      description:
        'The welfare of an individual is ultimately dependent on the welfare of society as a whole. That belief runs everything we do.',
      primary: { label: 'About the cell', to: '/about' },
      secondary: { label: 'Explore events', to: '/events' },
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
    imageCaption: 'Collection drive — volunteers loading sorted contributions at the NSS office.',
  },

  getInvolved: [
    { title: 'Find an event', text: 'Browse the event directory, register with your Google account and turn attendance into a verified record.', to: '/events' },
    { title: 'Explore the cell', text: 'What the National Service Scheme is, our six wings, and the work we do around Gorakhpur.', to: '/about' },
    { title: 'See the archive', text: 'Photographs, annual reports and the special publication — the record of what the cell has done.', to: '/gallery' },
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
      { label: 'Gallery', to: '/gallery' },
      { label: 'Reports', to: '/reports' },
      { label: 'About', to: '/about' },
    ],
    studentLinks: [
      { label: 'Student login', to: '/login' },
      { label: 'Dashboard', to: '/student' },
      { label: 'My impact', to: '/student/impact' },
    ],
  },
};
