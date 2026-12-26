// Dummy books with made-up titles, writers and text, until real PDFs take their places on the shelf.
const BN = [
  ['মেঘের চিঠি', 'অচিন পাখি'], ['শেষ ট্রেনের ঘুড়ি', 'নীল জোনাকি'], ['চায়ের কাপে চাঁদ', 'রাতুল কুয়াশা'], ['ছাদের উপর সমুদ্র', 'মেঘলা দুপুর'],
  ['জোনাকি পোস্টঅফিস', 'অচিন পাখি'], ['লাল সাইকেল', 'রাতুল কুয়াশা'], ['বৃষ্টির দোকান', 'নীল জোনাকি'], ['হারানো মার্বেল', 'মেঘলা দুপুর'],
  ['বিড়ালের ডায়েরি', 'মিষ্টি বিড়াল'], ['সাত নম্বর জানালা', 'রাতুল কুয়াশা'], ['কাগজের নৌকা', 'অচিন পাখি'], ['রোদের পকেট', 'নীল জোনাকি'], ['দুপুরের ভূত', 'মেঘলা দুপুর'], ['তারার মিস্ত্রি', 'মিষ্টি বিড়াল'],
];
const EN = [
  ['The Paper Moon Boy', 'Rufus Pennywhistle'], ['Tea at Midnight', 'Olive Larkspoon'], ['A Map of Naps', 'Barnaby Quill'], ['The Quiet Rocket', 'Rufus Pennywhistle'],
  ['Socks and Stars', 'Olive Larkspoon'], ['The Last Biscuit', 'Barnaby Quill'], ['Robot Lullaby', 'Unit Seven'], ['Under the Rug', 'Olive Larkspoon'],
  ['Clouds for Sale', 'Barnaby Quill'], ['The Sleepy Knight', 'Rufus Pennywhistle'], ['Cactus Hugs', 'Olive Larkspoon'], ['Lost Wi-Fi', 'Unit Seven'], ['Rain on Tuesday', 'Barnaby Quill'], ['The Cat Did It', 'Mishti'], ['Pillow Pirates', 'Rufus Pennywhistle'],
];
export const DUMMIES = Array.from({ length: 29 }, (_, i) => {
  const [title, author] = i % 2 ? EN[i >> 1] : BN[i >> 1] ?? EN[14];
  return { key: `d${i}`, title, author, bangla: /[\u0980-\u09ff]/.test(title), n: i };
});

const LINES = {
  bn: ['জানালার পাশে বসে সে আকাশের দিকে তাকিয়ে রইল।', 'বাইরে তখন টিপটিপ বৃষ্টি পড়ছে।', 'চায়ের কাপটা অনেক আগেই ঠান্ডা হয়ে গেছে।', 'বিড়ালটা একবার হাই তুলে আবার ঘুমিয়ে পড়ল।', 'কেউ জানত না চিঠিটা কোথা থেকে এসেছে।',
    'দূরে একটা ট্রেনের শব্দ শোনা গেল।', 'সে ঠিক করল, কাল সকালেই বেরিয়ে পড়বে।', 'পুরোনো বাক্সটার ভেতরে ছিল একটা ছোট্ট চাবি।', 'রাস্তার আলোগুলো একে একে জ্বলে উঠল।', 'হঠাৎ করে সবকিছু খুব চুপচাপ হয়ে গেল।', 'বন্ধুরা সবাই ছাদে জড়ো হয়েছিল।', 'এই গল্পের শেষটা এখনো কেউ লেখেনি।'],
  en: ['The window was open, and the night smelled of rain.', 'Nobody had touched the kettle, yet it was singing.', 'He counted the stairs twice and got a different number each time.', 'The cat yawned, turned around, and went back to sleep.', 'Somewhere far away a train said goodbye.',
    'There was a key in the biscuit tin, which was unusual.', 'She folded the map until it fitted inside her pocket.', 'It is hard to be brave in odd socks, but he managed.', 'The lamp flickered as if it wanted to say something.', 'Everyone agreed it was a very good hat.', 'By morning the paper boat had reached the end of the street.', 'The rest of this story has not been written yet.'],
};
/** The same book always has the same pages. */
export function dummyPages(book) {
  let seed = book.n * 7919 + 17;
  const rnd = (n) => { seed = (seed * 48271) % 2147483647; return seed % n; };
  const lines = LINES[book.bangla ? 'bn' : 'en'];
  const paragraph = () => Array.from({ length: 4 + rnd(3) }, () => lines[rnd(lines.length)]).join(' ');
  const pages = [{ heading: book.title, by: book.author, text: [book.bangla ? 'এটি একটি নমুনা বই। এর নাম, লেখক ও লেখা সবই বানানো।' : 'This is a dummy book. Its title, writer and words are all made up.'] }];
  for (let c = 1; c <= 5; c++) {
    pages.push({ heading: book.bangla ? `অধ্যায় ${'০১২৩৪৫'[c]}` : `Chapter ${c}`, text: [paragraph(), paragraph()] });
    pages.push({ text: [paragraph(), paragraph(), paragraph()] });
  }
  pages.push({ heading: book.bangla ? 'সমাপ্ত' : 'The end', text: [] });
  return pages;
}
