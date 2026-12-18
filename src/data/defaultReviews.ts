export interface DefaultAuthorReview {
  id: string;
  authorName: string;
  bookTitle: string;
  genre: string;
  serviceUsed: string;
  rating: number;
  reviewText: string;
  createdAt: string;
}

export const DEFAULT_AUTHOR_REVIEWS: DefaultAuthorReview[] = [
  {
    id: 'rev-1',
    authorName: 'Amara Okafor',
    bookTitle: 'The Lantern Beneath the Tide',
    genre: 'Contemporary Fiction',
    serviceUsed: 'Beta Reading',
    rating: 5,
    reviewText:
      'Flaky Reads caught two pacing dips in my middle chapters that I had stared past for months. The margin notes were honest, specific, and deeply encouraging—every note respected the heart of my story.',
    createdAt: '2026-09-14T10:00:00.000Z',
  },
  {
    id: 'rev-2',
    authorName: 'Daniel Mercer',
    bookTitle: 'Ashes of the Northern Crown',
    genre: 'Fantasy',
    serviceUsed: 'Developmental Editing',
    rating: 5,
    reviewText:
      'The editorial letter reshaped my third act from scattered subplots into a payoff readers genuinely care about. Clear, actionable structural feedback without ever trying to rewrite my voice.',
    createdAt: '2026-10-03T14:30:00.000Z',
  },
  {
    id: 'rev-3',
    authorName: 'Claire Bennett',
    bookTitle: 'Letters Never Posted',
    genre: 'Romance',
    serviceUsed: 'Line & Copy Editing',
    rating: 5,
    reviewText:
      'Dialogue snapped into focus after line editing. Subtle rhythm adjustments and a thorough style sheet made the whole manuscript feel cohesive and ready for publication.',
    createdAt: '2026-11-08T09:15:00.000Z',
  },
  {
    id: 'rev-4',
    authorName: 'Tunde Adeyemi',
    bookTitle: 'Quiet Roads Home',
    genre: 'Memoir & Non-Fiction',
    serviceUsed: 'Ghostwriting',
    rating: 5,
    reviewText:
      'Turning scattered voice memos into a structured book felt effortless. Every chapter sounded unmistakably like me, delivered on schedule with calm professionalism.',
    createdAt: '2026-11-27T16:45:00.000Z',
  },
  {
    id: 'rev-5',
    authorName: 'Hannah Brooks',
    bookTitle: 'Beneath the Amber Pier',
    genre: 'Romance',
    serviceUsed: 'Proofreading',
    rating: 5,
    reviewText:
      'Right before uploading my paperback proof, Flaky Reads caught dozens of sneaky punctuation slips, missing quotation marks, and inconsistent chapter headings. My final file felt spotless.',
    createdAt: '2026-12-01T11:20:00.000Z',
  },
  {
    id: 'rev-6',
    authorName: 'Marcus Vance',
    bookTitle: 'The Glass Ledger',
    genre: 'Mystery & Thriller',
    serviceUsed: 'Proofreading',
    rating: 5,
    reviewText:
      'Fast, eagle-eyed proofreading. Flaky Reads spotted repeated words and subtle timeline typos across 88,000 words that spellcheck completely missed—without altering my gritty tone.',
    createdAt: '2026-12-03T15:10:00.000Z',
  },
  {
    id: 'rev-7',
    authorName: 'Nadia Al-Mansoor',
    bookTitle: 'Gardens of Salt and Saffron',
    genre: 'Contemporary Fiction',
    serviceUsed: 'Proofreading',
    rating: 5,
    reviewText:
      'Every italics cue, em-dash, and foreign phrase spelling came back consistent from chapter one to the acknowledgments. Having that calm final sweep gave me total confidence on launch day.',
    createdAt: '2026-12-05T09:40:00.000Z',
  },
  {
    id: 'rev-8',
    authorName: 'Olivia Chen',
    bookTitle: 'Starlight Over Pinehurst',
    genre: 'Young Adult',
    serviceUsed: 'Proofreading',
    rating: 5,
    reviewText:
      'I thought my draft was clean after two self-edits, yet Flaky Reads caught homophones and formatting glitches on almost every page. Worth every penny before sending ARCs to early readers.',
    createdAt: '2026-12-07T17:05:00.000Z',
  },
  {
    id: 'rev-9',
    authorName: 'Samuel K. Boateng',
    bookTitle: 'Built to Endure',
    genre: 'Memoir & Non-Fiction',
    serviceUsed: 'Proofreading',
    rating: 5,
    reviewText:
      'Meticulous attention to detail. Footnotes, numbered lists, and spelling consistency were all harmonized cleanly in tracked changes so reviewing every fix took minutes.',
    createdAt: '2026-12-09T13:25:00.000Z',
  },
  {
    id: 'rev-10',
    authorName: 'Elena Rostova',
    bookTitle: 'Crown of Frost and Cinder',
    genre: 'Fantasy',
    serviceUsed: 'Proofreading',
    rating: 5,
    reviewText:
      'With dozens of invented place names and magic terms, proofreading a fantasy novel is tough. Flaky Reads verified every single proper noun and caught stray spacing errors throughout.',
    createdAt: '2026-12-11T19:50:00.000Z',
  },
  {
    id: 'rev-11',
    authorName: 'Priya Nair',
    bookTitle: 'Where the Monsoon Meets the Sea',
    genre: 'Literary Fiction',
    serviceUsed: 'Proofreading',
    rating: 5,
    reviewText:
      'Thorough, respectful, and remarkably accurate. The final pass polished subtle comma splices and dialogue tags while leaving my lyrical cadence completely untouched.',
    createdAt: '2026-12-13T08:30:00.000Z',
  },
];
