(() => {
  // Public notes written by the site owner. Add an entry using the book's exact data-title.
  const publicBookNotes = {
    // "Sapiens: A Brief History of Humankind": "Your notes and reasons to read it go here."
  };

  const dialog = document.querySelector('#book-dialog');
  const cover = document.querySelector('#dialog-cover');
  const title = document.querySelector('#dialog-title');
  const author = document.querySelector('#dialog-author');
  const amazonLink = document.querySelector('#amazon-link');
  const closeButton = document.querySelector('.book-dialog-close');
  const notes = document.querySelector('#dialog-notes');
  const notesSection = document.querySelector('#book-notes-section');
  if (!dialog || !cover || !title || !author || !amazonLink || !closeButton || !notes || !notesSection) return;

  document.querySelectorAll('.book-card').forEach((card) => {
    card.addEventListener('click', () => {
      const image = card.querySelector('.book-cover');
      cover.src = image.currentSrc || image.src;
      cover.alt = image.alt;
      title.textContent = card.dataset.title;
      author.textContent = card.dataset.author;
      const publicNote = publicBookNotes[card.dataset.title] || '';
      notes.textContent = publicNote;
      notesSection.hidden = !publicNote;
      const search = new URL("https://www.amazon.com.au/s");
      search.searchParams.set("k", `${card.dataset.title} ${card.dataset.author}`);
      search.searchParams.set("i", "stripbooks");
      amazonLink.href = search.toString();
      dialog.showModal();
    });
  });

  const requestedBookId = new URLSearchParams(window.location.search).get('book');
  if (requestedBookId) {
    const requestedBook = Array.from(document.querySelectorAll('.book-card'))
      .find((card) => card.dataset.bookId === requestedBookId);
    requestedBook?.click();
  }

  closeButton.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
})();


