const quoteBox = document.getElementById('quote-box');
const historyList = document.getElementById('history-list');
const newQuoteBtn = document.getElementById('new-quote-btn');

async function fetchQuote() {
  try {
    const response = await fetch('/api/quote');

    if (!response.ok) {
      throw new Error('Could not fetch quote');
    }

    const quote = await response.json();
    quoteBox.innerHTML = `
      <p class="quote-text">“${quote.text}”</p>
      <p class="quote-author">— ${quote.author}</p>
    `;

    await loadHistory();
  } catch (error) {
    quoteBox.innerHTML = `
      <p class="quote-text">Something went wrong while loading the quote.</p>
      <p class="quote-author">Please try again.</p>
    `;
    console.error(error);
  }
}

async function loadHistory() {
  try {
    const response = await fetch('/api/history');

    if (!response.ok) {
      throw new Error('Could not load history');
    }

    const history = await response.json();

    if (!history.length) {
      historyList.innerHTML = '<li>No quotes saved yet.</li>';
      return;
    }

    historyList.innerHTML = history
      .map(
        (item) => `
          <li>
            <strong>“${item.text}”</strong><br />
            — ${item.author}
          </li>
        `
      )
      .join('');
  } catch (error) {
    historyList.innerHTML = '<li>History is unavailable right now.</li>';
    console.error(error);
  }
}

newQuoteBtn.addEventListener('click', fetchQuote);

fetchQuote();
loadHistory();
