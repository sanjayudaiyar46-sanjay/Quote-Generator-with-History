const express = require('express');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const app = express();
const port = process.env.PORT || 3000;
const dbPath = path.join(__dirname, 'quote_history.db');
const db = new DatabaseSync(dbPath);
const fallbackQuotes = [
  {
    text: 'Success is the sum of small efforts, repeated day in and day out.',
    author: 'Robert Collier',
    tags: 'success, persistence'
  },
  {
    text: 'The future depends on what you do today.',
    author: 'Mahatma Gandhi',
    tags: 'future, action'
  },
  {
    text: 'It always seems impossible until it is done.',
    author: 'Nelson Mandela',
    tags: 'motivation, courage'
  },
  {
    text: 'Dream big and dare to fail.',
    author: 'Norman Vaughan',
    tags: 'dreams, courage'
  }
];

app.use(express.static(path.join(__dirname, 'public')));

const createTable = `
  CREATE TABLE IF NOT EXISTS quote_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    text TEXT NOT NULL,
    author TEXT NOT NULL,
    tags TEXT,
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  )
`;

db.exec(createTable);

async function fetchRandomQuote() {
  try {
    const response = await fetch('https://api.quotable.io/random?maxLength=180');

    if (!response.ok) {
      throw new Error('Failed to fetch quote from external API');
    }

    const data = await response.json();

    return {
      text: data.content,
      author: data.author,
      tags: Array.isArray(data.tags) ? data.tags.join(', ') : ''
    };
  } catch (error) {
    console.warn('External quote API unavailable, using local fallback quote.', error.message);
    const fallbackQuote = fallbackQuotes[Math.floor(Math.random() * fallbackQuotes.length)];
    return fallbackQuote;
  }
}

app.get('/api/quote', async (req, res) => {
  try {
    const quote = await fetchRandomQuote();

    const insert = db.prepare(
      'INSERT INTO quote_history (text, author, tags) VALUES (?, ?, ?)'
    );

    const result = insert.run(quote.text, quote.author, quote.tags);

    res.json({
      id: result.lastInsertRowid ?? null,
      ...quote,
      saved: true
    });
  } catch (error) {
    console.error('Error fetching/saving quote:', error);
    res.status(500).json({
      message: 'Unable to fetch a quote right now. Please try again later.'
    });
  }
});

app.get('/api/history', (req, res) => {
  const history = db
    .prepare(
      'SELECT id, text, author, tags, created_at FROM quote_history ORDER BY created_at DESC LIMIT 10'
    )
    .all();

  res.json(history);
});

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(port, () => {
  console.log(`Quote Generator app running at http://localhost:${port}`);
});
