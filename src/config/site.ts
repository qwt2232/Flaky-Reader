export interface ServiceItem {
  id: string;
  number: string;
  title: string;
  summary: string;
  deliverables: string[];
  turnaround: string;
}

export interface ProcessStep {
  number: string;
  title: string;
  description: string;
}

export interface PastProjectItem {
  id: string;
  title: string;
  authorLabel: string;
  genre: string;
  service: string;
  wordCount: string;
  year: string;
  summary: string;
  outcome: string;
  proofImage: string;
  proofTypeLabel: string;
  proofCaption: string;
  proofVideoUrl?: string;
  deliverables: string[];
  proofExcerpt: {
    before: string;
    after: string;
    editorNote: string;
  };
}

export const SITE_CONFIG = {
  brandName: 'Flaky Reads',
  tagline: 'Editorial Studio for Fiction & Non-Fiction Authors',
  email: 'flakyreader94@gmail.com',
  wpFormsEmbedUrl: (import.meta.env.VITE_WPFORMS_EMBED_URL || '').trim(),
  social: {
    tiktokUrl: (
      import.meta.env.VITE_TIKTOK_URL ||
      'https://www.tiktok.com/@flaky.reader?is_from_webapp=1&sender_device=pc'
    ).trim(),
    instagramUrl: (
      import.meta.env.VITE_INSTAGRAM_URL ||
      'https://www.instagram.com/flakyreads?jplx=MXBnajZnbmJ0MDgwcQ=='
    ).trim(),
  },
  images: {
    heroDesk: '/src/assets/images/hero_literary_desk_1797410263806.webp',
    manuscriptReview: '/src/assets/images/editorial_manuscript_review_1797410264304.webp',
    libraryShelf: '/src/assets/images/storycraft_library_shelf_1797410264939.webp',
  },
  navLinks: [
    { id: 'about', label: 'About', href: '#about' },
    { id: 'services', label: 'Services', href: '#services' },
    { id: 'process', label: 'Process', href: '#process' },
    { id: 'portfolio', label: 'Genres', href: '#portfolio' },
    { id: 'contact', label: 'Contact', href: '#contact' },
  ],
  services: [
    {
      id: 'beta-reading',
      number: '01',
      title: 'Beta Reading',
      summary:
        'An immersive first-reader perspective focused on pacing, emotional resonance, character believability, and plot clarity before formal editing.',
      deliverables: [
        'In-line reader reactions in document margins',
        'Structured editorial reader report covering strengths & gaps',
        'Chapter-by-chapter pacing and tension notes',
      ],
      turnaround: 'Custom quote based on manuscript length',
    },
    {
      id: 'developmental-editing',
      number: '02',
      title: 'Developmental Editing',
      summary:
        'Big-picture structural partnership designed to strengthen story architecture, narrative arc, worldbuilding logic, and character motivation.',
      deliverables: [
        'Comprehensive editorial letter with actionable revision plan',
        'Detailed scene-level structural suggestions',
        'Post-delivery Q&A follow-up by email',
      ],
      turnaround: 'Custom quote based on word count & scope',
    },
    {
      id: 'line-copy-editing',
      number: '03',
      title: 'Line & Copy Editing',
      summary:
        'Sentence-level craft refinement that sharpens prose rhythm, dialogue authenticity, voice consistency, grammar, and mechanical accuracy.',
      deliverables: [
        'Tracked changes directly in Word or Google Docs',
        'Consistency style sheet for names, timeline, and terms',
        'Clarity and cadence polish without erasing author voice',
      ],
      turnaround: 'Custom quote based on word count',
    },
    {
      id: 'proofreading',
      number: '04',
      title: 'Proofreading',
      summary:
        'Final pre-publication sweep to catch stray typos, punctuation slips, formatting inconsistencies, and layout errors.',
      deliverables: [
        'Final-pass typo, spelling, and punctuation correction',
        'Formatting consistency check across chapters',
        'Clean ready-to-publish revision pass',
      ],
      turnaround: 'Custom quote based on word count',
    },
    {
      id: 'ghostwriting',
      number: '05',
      title: 'Ghostwriting',
      summary:
        'Collaborative long-form writing that turns your outline, voice notes, or core premise into a cohesive manuscript written in your voice.',
      deliverables: [
        'Detailed chapter outline & voice calibration',
        'Milestone-based chapter drafts with feedback rounds',
        'Full confidentiality and author copyright ownership',
      ],
      turnaround: 'Milestone schedule agreed per project',
    },
    {
      id: 'manuscript-critique',
      number: '06',
      title: 'Manuscript Critique',
      summary:
        'Focused evaluation of your opening chapters or full draft to pinpoint what hooks agents and readers—and what needs revision next.',
      deliverables: [
        'Opening-pages hook & voice assessment',
        'Written diagnostic summary with prioritized next steps',
        'Clear guidance on which editing stage fits best',
      ],
      turnaround: 'Custom quote based on submission length',
    },
  ] as ServiceItem[],
  serviceOptions: [
    'Beta Reading',
    'Developmental Editing',
    'Line & Copy Editing',
    'Proofreading',
    'Ghostwriting',
    'Manuscript Critique',
    'Other Editorial Inquiry',
  ],
  processSteps: [
    {
      number: '01',
      title: 'Share Your Manuscript Details',
      description:
        'Send your genre, approximate word count, and editorial goals using the inquiry form or email flakyreader94@gmail.com directly.',
    },
    {
      number: '02',
      title: 'Scope & Custom Quote',
      description:
        'Receive a clear, tailored timeline and transparent quote based on your manuscript length and the depth of feedback needed.',
    },
    {
      number: '03',
      title: 'Focused Editorial Immersion',
      description:
        'Your manuscript receives attentive, respectful reading and detailed margin notes or structural commentary tailored to your voice.',
    },
    {
      number: '04',
      title: 'Delivery & Revision Clarity',
      description:
        'You receive your annotated manuscript and written editorial summary so you can revise with confidence.',
    },
  ] as ProcessStep[],
  genres: [
    {
      name: 'Contemporary & Literary Fiction',
      focus: 'Character interiority, thematic resonance, and grounded prose cadence.',
    },
    {
      name: 'Romance & Women’s Fiction',
      focus: 'Relationship pacing, emotional payoff, banter, and trope freshness.',
    },
    {
      name: 'Fantasy & Speculative',
      focus: 'Magic system consistency, worldbuilding clarity, and multi-POV balance.',
    },
    {
      name: 'Mystery, Thriller & Suspense',
      focus: 'Clue placement, red herrings, tension escalation, and satisfying reveals.',
    },
    {
      name: 'Young Adult & New Adult',
      focus: 'Authentic voice, coming-of-age stakes, and brisk chapter hooks.',
    },
    {
      name: 'Memoir & Non-Fiction',
      focus: 'Narrative structure, reader takeaway clarity, and respectful voice preservation.',
    },
  ],
  pastProjects: [
    {
      id: 'proj-lantern-tide',
      title: 'The Lantern Beneath the Tide',
      authorLabel: 'Amara Okafor · Indie Release',
      genre: 'Contemporary Fiction',
      service: 'Beta Reading',
      wordCount: '78,000 words',
      year: '2026',
      summary:
        'Full-manuscript first-reader pass with 190+ inline margin reactions and a structured chapter pacing report.',
      outcome: 'Resolved two Act II pacing dips ahead of cover reveal and ARC launch.',
      proofImage: '/src/assets/images/proof_beta_reading_margins_1797602453495.webp',
      proofTypeLabel: 'Annotated Manuscript Pages',
      proofCaption:
        'Hand-marked reader margin reactions highlighting emotional beats and Chapter 12 pacing turns.',
      deliverables: [
        '192 inline margin comments across 28 chapters',
        '6-page structured reader report covering character arcs & tension',
        'Chapter-by-chapter pacing heat check before ARC distribution',
      ],
      proofExcerpt: {
        before:
          'Chapter 12 spent 1,400 words summarizing past harbor disputes before Clara spoke to her sister at the pier.',
        after:
          'Moved the conflict directly onto the pier opening, weaving only two lines of backstory into the dialogue pause.',
        editorNote:
          'Readers stayed anchored in Clara’s present urgency—cutting the mid-chapter drag without losing emotional history.',
      },
    },
    {
      id: 'proj-northern-crown',
      title: 'Ashes of the Northern Crown',
      authorLabel: 'Daniel Mercer · Series Book 1',
      genre: 'Fantasy & Speculative',
      service: 'Developmental Editing',
      wordCount: '104,000 words',
      year: '2026',
      summary:
        'Big-picture structural partnership covering dual-POV balance, magic-system rules, and Act III climax payoffs.',
      outcome: 'Delivered a 14-page editorial letter and scene-by-scene revision roadmap.',
      proofImage: '/src/assets/images/proof_dev_edit_roadmap_1797602454565.webp',
      proofTypeLabel: 'Structural Roadmap & Index Cards',
      proofCaption:
        'Scene-card structural reorganization and dual-POV sequence mapping across Acts II and III.',
      deliverables: [
        '14-page big-picture developmental editorial letter',
        'Dual-POV scene tracker & magic-rule consistency matrix',
        'Follow-up revision Q&A consultation',
      ],
      proofExcerpt: {
        before:
          'Secondary antagonist subplot resolved three chapters before the main citadel siege, softening final-act tension.',
        after:
          'Converged both threads during the winter treaty council so every character decision raised the finale stakes.',
        editorNote:
          'Reordering two late-middle chapters created an unbroken causal chain straight into the climax.',
      },
    },
    {
      id: 'proj-letters-posted',
      title: 'Letters Never Posted',
      authorLabel: 'Claire Bennett · Contemporary Romance',
      genre: 'Romance & Women’s Fiction',
      service: 'Line & Copy Editing',
      wordCount: '68,000 words',
      year: '2026',
      summary:
        'Line-level prose polish sharpening dialogue subtext, emotional beats, and timeline consistency across chapters.',
      outcome: 'Paired tracked edits with a custom 4-page series style sheet.',
      proofImage: '/src/assets/images/proof_line_edit_spread_1797602453773.webp',
      proofTypeLabel: 'Galley & Style Sheet Spread',
      proofCaption:
        'Line-by-line cadence refinement paired with a custom character, timeline, and typography style guide.',
      deliverables: [
        'Full tracked-changes pass preserving the author’s lyrical voice',
        '4-page custom style sheet (timeline dates, spellings, idioms)',
        'Dialogue subtext & filter-word tightening throughout',
      ],
      proofExcerpt: {
        before:
          'She stood in the hallway and felt nervous as she watched him nervously fold the handwritten letter.',
        after:
          'She hovered by the banister while he folded the letter along the same worn crease twice.',
        editorNote:
          'Replacing telling adjectives with tactile body language doubled the quiet tension of the scene.',
      },
    },
    {
      id: 'proj-glass-ledger',
      title: 'The Glass Ledger',
      authorLabel: 'Marcus Vance · Crime Thriller',
      genre: 'Mystery, Thriller & Suspense',
      service: 'Proofreading',
      wordCount: '88,000 words',
      year: '2026',
      summary:
        'Pre-publication proof sweep catching homophones, stray spacing, dialogue punctuation slips, and chapter numbering.',
      outcome: 'Cleared for paperback proof and ebook upload with zero formatting errors.',
      proofImage: '/src/assets/images/proof_paperback_galley_1797602453106.webp',
      proofTypeLabel: 'Paperback Galley Proof Sweep',
      proofCaption:
        'Final pre-release inspection of formatted book pages, running headers, dialogue punctuation, and chapter flags.',
      deliverables: [
        'Final typo, homophone, and em-dash hygiene pass across 88,000 words',
        'Scene-break, running-header, and TOC numbering audit',
        'Clean ready-to-upload print and ebook confirmation',
      ],
      proofExcerpt: {
        before:
          '“Wait until midnight,” said Detective Cole, “the ledger wont clear customs until Tuesday.” [Chapter XIV]',
        after:
          '“Wait until midnight,” said Detective Cole. “The ledger won’t clear customs until Tuesday.” [Chapter 14]',
        editorNote:
          'Fixed a comma splice in dialogue, apostrophe omission, and mismatched numeral style against earlier chapters.',
      },
    },
    {
      id: 'proj-quiet-roads',
      title: 'Quiet Roads Home',
      authorLabel: 'Tunde Adeyemi · Family Memoir',
      genre: 'Memoir & Non-Fiction',
      service: 'Ghostwriting',
      wordCount: '54,000 words',
      year: '2026',
      summary:
        'Translated 18 hours of recorded voice memos into a cohesive 14-chapter memoir written in the author’s natural cadence.',
      outcome: 'Completed across 4 milestone rounds under strict confidentiality.',
      proofImage: '/src/assets/images/proof_ghostwriting_memoir_1797602453118.webp',
      proofTypeLabel: 'Voice-to-Chapter Memoir Drafts',
      proofCaption:
        'Recorded author interviews, field journals, and bound milestone chapters written in the author’s authentic voice.',
      deliverables: [
        '14-chapter narrative outline built from 18 hours of interview audio',
        'Four milestone draft deliveries with collaborative review notes',
        'Confidentiality agreement & 100% author copyright ownership',
      ],
      proofExcerpt: {
        before:
          'Voice memo snippet: “Back in ’98 we drove overnight with two spare tires in the boot, nobody spoke until sunrise.”',
        after:
          'Chapter 4 opening: “Two spare tires rattled in the boot all the way to Kaduna, and none of us broke the silence until the red dust caught first light.”',
        editorNote:
          'Preserved the author’s spoken rhythm and grounded sensory details while shaping a compelling chapter opening.',
      },
    },
    {
      id: 'proj-opening-pages',
      title: 'Starlight Over Pinehurst (Opening Chapters)',
      authorLabel: 'Olivia Chen · Query-Stage YA',
      genre: 'Young Adult & New Adult',
      service: 'Manuscript Critique',
      wordCount: '22,000 words',
      year: '2026',
      summary:
        'Focused diagnostic on opening-chapter hook, protagonist voice, and early worldbuilding clarity before full editing.',
      outcome: 'Prioritized revision checklist ready for literary agent submissions.',
      proofImage: '/src/assets/images/proof_critique_packet_1797602453904.webp',
      proofTypeLabel: 'Opening Chapters Critique Packet',
      proofCaption:
        'Clipped first five chapters paired with a prioritized agent-readiness diagnostic checklist.',
      deliverables: [
        'First-50-pages hook and voice diagnostic review',
        'Margin reactions pinpointing clarity and stake questions',
        'Prioritized next-steps checklist ahead of query submissions',
      ],
      proofExcerpt: {
        before:
          'Chapter 1 opened with two pages of school astronomy club rules before introducing the missing telescope mystery.',
        after:
          'Shifted the broken observatory lock to Paragraph 1 and wove the club stakes naturally into the discovery scene.',
        editorNote:
          'Gave literary agents an immediate question on Page 1 while keeping the protagonist’s wry voice front and center.',
      },
    },
  ] as PastProjectItem[],
};
