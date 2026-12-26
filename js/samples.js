// First-run content: two diaries and a few clearly marked sample events.
// The videos are public test clips and the photos are random stock pictures.
const photo = (id, caption) => ({ type: 'photo', url: `https://picsum.photos/id/${id}/900/700`, caption });
const video = (id, caption) => ({ type: 'video', url: `https://www.youtube.com/watch?v=${id}`, caption });
const sticky = (text, color) => ({ type: 'sticky', text, color });
const note = (text) => ({ type: 'note', text });

const samples = [
  {
    date: '2026-12-12', endDate: '2026-12-15', sticker: '✈️', title: 'Sample: December trip',
    text: 'This is a sample event that covers four days, so all four are marked on the December calendar.\n\nOpen Edit to change anything here, or remove every sample from the index page.\n\nবাংলাতেও লেখা যাবে।',
    widgets: [
      photo(1015, 'Random test photo'),
      sticky('Sticky notes can be yellow, blue, green or pink', 'yellow'),
      video('aqz-KE-bpKQ', 'Test video: Big Buck Bunny'),
      photo(1036, 'Another random photo'),
      note('Packing list\n- Power bank\n- Jacket\n- This diary'),
    ],
  },
  {
    date: '2026-12-23', endDate: '2026-12-23', sticker: '🎮', title: 'Sample: A quiet evening in',
    text: 'A one-day event with a single sticky note and a video.',
    widgets: [sticky('Beat the last level!', 'blue'), video('eRsGyueVLvQ', 'Test video: Sintel')],
  },
  {
    date: '2026-04-14', endDate: '2026-04-14', sticker: '🎉', title: 'Sample: পহেলা বৈশাখ',
    text: 'শুভ নববর্ষ! This sample shows Bengali and English on the same page.',
    widgets: [photo(1080, 'Random test photo'), sticky('পান্তা ইলিশ 🐟', 'pink')],
  },
  {
    date: '2026-08-08', endDate: '2026-08-08', sticker: '⚽', title: 'Sample: Match day',
    text: 'We won. Probably.', widgets: [sticky('3 - 2', 'green')],
  },
  {
    date: '2025-02-21', endDate: '2025-02-21', sticker: '📚', title: 'Sample: Book fair',
    text: 'A sample page from last year\'s diary.',
    widgets: [photo(1043, 'Random test photo'), note('Books to look for next time:\n- চাঁদের পাহাড়\n- The Hobbit')],
  },
  {
    date: '2025-11-05', endDate: '2025-11-07', sticker: '🏖️', title: 'Sample: Three days away',
    text: 'Another trip that covers more than one day.',
    widgets: [photo(1016, 'Random test photo'), video('jNQXAC9IVRw', 'Test video: the first one ever on YouTube')],
  },
];

export function seed(store) {
  if (store.years().length) return;
  store.addYear(2025);
  store.addYear(2026);
  for (const s of samples) store.addEntry(s, true);
}
