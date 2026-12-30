/**
 * Demo catalog for `npm run seed`. Real books and real ISBNs, with short
 * descriptions written for this project. Cover photos are linked from Google
 * Books and Open Library, not copied into this project.
 * A stock below 5 (the default low-stock level) shows up as "low stock".
 */
export interface SeedBook {
  title: string;
  author: string;
  genre: string;
  isbn: string;
  year: number;
  price: number;
  stock: number;
  shelf: string;
  description: string;
}

export const seedGenres = [
  'Classics',
  'Fiction',
  'Fantasy',
  'Science Fiction',
  'Mystery & Thriller',
  'History',
  'Science',
  'Children',
];

export const seedAuthors: Record<string, string> = {
  'Jane Austen': 'English novelist known for sharp social comedy (1775–1817).',
  'George Orwell':
    'English writer and journalist, famous for his political fiction.',
  'J.R.R. Tolkien': 'Oxford professor and the father of modern fantasy.',
  'Harper Lee': 'American novelist from Alabama.',
  'F. Scott Fitzgerald': 'American writer of the Jazz Age.',
  'Frank Herbert': 'American science-fiction author and journalist.',
  'Isaac Asimov': 'Prolific American writer and professor of biochemistry.',
  'Mary Shelley':
    'English novelist who wrote one of the first science-fiction stories.',
  'Charlotte Brontë':
    'English novelist, the eldest of the three Brontë sisters.',
  'Emily Brontë': 'English novelist and poet, author of a single novel.',
  'Agatha Christie': 'The best-selling crime writer of all time.',
  'Patrick Rothfuss': 'American fantasy writer.',
  'George R.R. Martin': 'American novelist and screenwriter.',
  'Yuval Noah Harari': 'Israeli historian and lecturer.',
  'Stephen Hawking': 'English theoretical physicist and cosmologist.',
  'Richard Dawkins': 'British evolutionary biologist.',
  'Daniel Kahneman': 'Psychologist and Nobel laureate in economics.',
  'Antoine de Saint-Exupéry': 'French writer and aviator.',
  'Roald Dahl': 'British author of much-loved children’s books.',
  'J.D. Salinger': 'American writer, famous for a single novel.',
  'Gabriel García Márquez': 'Colombian novelist and Nobel laureate.',
  'Cormac McCarthy': 'American novelist and playwright.',
  'Aldous Huxley': 'English writer and philosopher.',
  'Ray Bradbury': 'American author of science fiction and fantasy.',
  'Stieg Larsson': 'Swedish journalist and crime writer.',
  'Jared Diamond': 'American geographer and historian.',
};

export const seedBooks: SeedBook[] = [
  {
    title: 'Pride and Prejudice',
    author: 'Jane Austen',
    genre: 'Classics',
    isbn: '9780141439518',
    year: 1813,
    price: 8.99,
    stock: 14,
    shelf: 'Classics / A1',
    description:
      'Elizabeth Bennet and Mr Darcy misjudge each other in a witty story about first impressions.',
  },
  {
    title: 'Emma',
    author: 'Jane Austen',
    genre: 'Classics',
    isbn: '9780141439587',
    year: 1815,
    price: 8.99,
    stock: 3,
    shelf: 'Classics / A1',
    description:
      'A confident young matchmaker learns that she understands other hearts less than she thinks.',
  },
  {
    title: '1984',
    author: 'George Orwell',
    genre: 'Science Fiction',
    isbn: '9780451524935',
    year: 1949,
    price: 9.99,
    stock: 22,
    shelf: 'Sci-Fi / C2',
    description:
      'Winston Smith quietly rebels against a state that watches everyone and rewrites the past.',
  },
  {
    title: 'Animal Farm',
    author: 'George Orwell',
    genre: 'Classics',
    isbn: '9780451526342',
    year: 1945,
    price: 7.49,
    stock: 18,
    shelf: 'Classics / A2',
    description:
      'Farm animals overthrow their owner, only to find new masters among themselves.',
  },
  {
    title: 'The Hobbit',
    author: 'J.R.R. Tolkien',
    genre: 'Fantasy',
    isbn: '9780547928227',
    year: 1937,
    price: 12.99,
    stock: 25,
    shelf: 'Fantasy / D1',
    description:
      'Bilbo Baggins leaves his comfortable home to help a band of dwarves reclaim their mountain.',
  },
  {
    title: 'The Fellowship of the Ring',
    author: 'J.R.R. Tolkien',
    genre: 'Fantasy',
    isbn: '9780547928210',
    year: 1954,
    price: 14.99,
    stock: 4,
    shelf: 'Fantasy / D1',
    description:
      'Frodo sets out to destroy a ring of terrible power, the first part of a great journey.',
  },
  {
    title: 'To Kill a Mockingbird',
    author: 'Harper Lee',
    genre: 'Fiction',
    isbn: '9780061120084',
    year: 1960,
    price: 10.99,
    stock: 12,
    shelf: 'Fiction / B1',
    description:
      'In a small Southern town, a girl watches her father defend a man nobody else will.',
  },
  {
    title: 'The Great Gatsby',
    author: 'F. Scott Fitzgerald',
    genre: 'Classics',
    isbn: '9780743273565',
    year: 1925,
    price: 9.49,
    stock: 9,
    shelf: 'Classics / A3',
    description:
      'A mysterious millionaire throws lavish parties in the hope of winning back a lost love.',
  },
  {
    title: 'Dune',
    author: 'Frank Herbert',
    genre: 'Science Fiction',
    isbn: '9780441172719',
    year: 1965,
    price: 11.99,
    stock: 16,
    shelf: 'Sci-Fi / C1',
    description:
      'On a desert planet that holds the most precious resource in the universe, a young heir finds his destiny.',
  },
  {
    title: 'Foundation',
    author: 'Isaac Asimov',
    genre: 'Science Fiction',
    isbn: '9780553293357',
    year: 1951,
    price: 8.99,
    stock: 2,
    shelf: 'Sci-Fi / C1',
    description:
      'A mathematician predicts the fall of a galactic empire and plans how to shorten the dark age.',
  },
  {
    title: 'Frankenstein',
    author: 'Mary Shelley',
    genre: 'Classics',
    isbn: '9780141439471',
    year: 1818,
    price: 7.99,
    stock: 11,
    shelf: 'Classics / A2',
    description:
      'A young scientist creates life and then runs from what he has made.',
  },
  {
    title: 'Jane Eyre',
    author: 'Charlotte Brontë',
    genre: 'Classics',
    isbn: '9780141441146',
    year: 1847,
    price: 8.49,
    stock: 7,
    shelf: 'Classics / A1',
    description:
      'An orphaned governess with a strong will discovers the secret of Thornfield Hall.',
  },
  {
    title: 'Wuthering Heights',
    author: 'Emily Brontë',
    genre: 'Classics',
    isbn: '9780141439556',
    year: 1847,
    price: 7.99,
    stock: 0,
    shelf: 'Classics / A1',
    description:
      'A wild love between Heathcliff and Catherine echoes through two generations on the moors.',
  },
  {
    title: 'Murder on the Orient Express',
    author: 'Agatha Christie',
    genre: 'Mystery & Thriller',
    isbn: '9780062693662',
    year: 1934,
    price: 10.49,
    stock: 13,
    shelf: 'Mystery / E1',
    description:
      'Snowbound on a luxury train, Hercule Poirot must find a killer among the passengers.',
  },
  {
    title: 'And Then There Were None',
    author: 'Agatha Christie',
    genre: 'Mystery & Thriller',
    isbn: '9780062073488',
    year: 1939,
    price: 9.99,
    stock: 8,
    shelf: 'Mystery / E1',
    description:
      'Ten strangers are lured to an island, and one by one they begin to die.',
  },
  {
    title: 'The Name of the Wind',
    author: 'Patrick Rothfuss',
    genre: 'Fantasy',
    isbn: '9780756404741',
    year: 2007,
    price: 11.49,
    stock: 10,
    shelf: 'Fantasy / D2',
    description:
      'A legendary hero tells the true story of his life, from travelling player to arcane student.',
  },
  {
    title: 'A Game of Thrones',
    author: 'George R.R. Martin',
    genre: 'Fantasy',
    isbn: '9780553593716',
    year: 1996,
    price: 10.99,
    stock: 19,
    shelf: 'Fantasy / D2',
    description:
      'Noble families scheme for the Iron Throne while an ancient threat gathers in the north.',
  },
  {
    title: 'Sapiens',
    author: 'Yuval Noah Harari',
    genre: 'History',
    isbn: '9780062316097',
    year: 2014,
    price: 16.99,
    stock: 15,
    shelf: 'History / F1',
    description:
      'A brief history of humankind, from the first humans to the age of science.',
  },
  {
    title: 'A Brief History of Time',
    author: 'Stephen Hawking',
    genre: 'Science',
    isbn: '9780553380163',
    year: 1988,
    price: 14.49,
    stock: 6,
    shelf: 'Science / G1',
    description:
      'Black holes, the Big Bang and the nature of time, explained for everyone.',
  },
  {
    title: 'The Selfish Gene',
    author: 'Richard Dawkins',
    genre: 'Science',
    isbn: '9780198788607',
    year: 1976,
    price: 13.99,
    stock: 1,
    shelf: 'Science / G1',
    description:
      'A gene-centred view of evolution that changed how we think about behaviour.',
  },
  {
    title: 'Thinking, Fast and Slow',
    author: 'Daniel Kahneman',
    genre: 'Science',
    isbn: '9780374533557',
    year: 2011,
    price: 15.99,
    stock: 12,
    shelf: 'Science / G2',
    description:
      'Two systems drive the way we think: one fast and intuitive, one slow and careful.',
  },
  {
    title: 'The Little Prince',
    author: 'Antoine de Saint-Exupéry',
    genre: 'Children',
    isbn: '9780156012195',
    year: 1943,
    price: 9.99,
    stock: 20,
    shelf: 'Children / H1',
    description:
      'A pilot stranded in the desert meets a small prince from a tiny planet.',
  },
  {
    title: 'Matilda',
    author: 'Roald Dahl',
    genre: 'Children',
    isbn: '9780142410370',
    year: 1988,
    price: 7.99,
    stock: 17,
    shelf: 'Children / H2',
    description:
      'A brilliant girl with a love of books stands up to her awful parents and a terrifying headmistress.',
  },
  {
    title: 'Charlie and the Chocolate Factory',
    author: 'Roald Dahl',
    genre: 'Children',
    isbn: '9780142410318',
    year: 1964,
    price: 7.99,
    stock: 3,
    shelf: 'Children / H2',
    description:
      'Five lucky children win a tour of Willy Wonka’s mysterious chocolate factory.',
  },
  {
    title: 'The Catcher in the Rye',
    author: 'J.D. Salinger',
    genre: 'Fiction',
    isbn: '9780316769488',
    year: 1951,
    price: 9.99,
    stock: 9,
    shelf: 'Fiction / B2',
    description:
      'Holden Caulfield wanders New York for three days after leaving his school.',
  },
  {
    title: 'One Hundred Years of Solitude',
    author: 'Gabriel García Márquez',
    genre: 'Fiction',
    isbn: '9780060883287',
    year: 1967,
    price: 12.49,
    stock: 7,
    shelf: 'Fiction / B3',
    description:
      'The rise and fall of the Buendía family in the magical town of Macondo.',
  },
  {
    title: 'The Road',
    author: 'Cormac McCarthy',
    genre: 'Fiction',
    isbn: '9780307387899',
    year: 2006,
    price: 10.99,
    stock: 5,
    shelf: 'Fiction / B3',
    description:
      'A father and his son walk south through a burned and silent world.',
  },
  {
    title: 'Brave New World',
    author: 'Aldous Huxley',
    genre: 'Science Fiction',
    isbn: '9780060850524',
    year: 1932,
    price: 9.49,
    stock: 11,
    shelf: 'Sci-Fi / C2',
    description:
      'In a world built for comfort and stability, one man starts to question the price.',
  },
  {
    title: 'Fahrenheit 451',
    author: 'Ray Bradbury',
    genre: 'Science Fiction',
    isbn: '9781451673319',
    year: 1953,
    price: 8.99,
    stock: 14,
    shelf: 'Sci-Fi / C2',
    description: 'A fireman whose job is to burn books begins to read them.',
  },
  {
    title: 'The Girl with the Dragon Tattoo',
    author: 'Stieg Larsson',
    genre: 'Mystery & Thriller',
    isbn: '9780307454546',
    year: 2005,
    price: 11.99,
    stock: 10,
    shelf: 'Mystery / E2',
    description:
      'A journalist and a gifted hacker investigate a disappearance that is forty years old.',
  },
  {
    title: 'Guns, Germs, and Steel',
    author: 'Jared Diamond',
    genre: 'History',
    isbn: '9780393354324',
    year: 1997,
    price: 15.49,
    stock: 8,
    shelf: 'History / F1',
    description:
      'Why some societies conquered others: geography, crops and germs, not genes.',
  },
];

/** Google Books has no usable photo of these editions, so another one is linked. */
const COVER_OVERRIDES: Record<string, string> = {
  // The Hobbit
  '9780547928227': 'https://covers.openlibrary.org/b/id/15779151-L.jpg',
  // The Great Gatsby
  '9780743273565': googleCover('9780141182636'),
  // Murder on the Orient Express
  '9780062693662': googleCover('9780062073501'),
  // Sapiens
  '9780062316097': googleCover('9781846558238'),
  // A Brief History of Time
  '9780553380163': 'https://covers.openlibrary.org/b/id/15771498-L.jpg',
  // Matilda
  '9780142410370': 'https://covers.openlibrary.org/b/id/15779160-L.jpg',
};

function googleCover(isbn: string): string {
  return `https://books.google.com/books/content?vid=ISBN${isbn}&printsec=frontcover&img=1&zoom=1&fife=w480`;
}

export const coverUrl = (isbn: string) =>
  COVER_OVERRIDES[isbn] ?? googleCover(isbn);
