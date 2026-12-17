(() => {
  const pageImage = document.getElementById('thesis-page');
  const pageCount = document.getElementById('page-count');
  const previousButton = document.getElementById('previous-page');
  const nextButton = document.getElementById('next-page');
  const progress = document.getElementById('reader-progress-fill');
  if (!pageImage || !pageCount || !previousButton || !nextButton || !progress) return;

  const totalPages = 19;
  let currentPage = 1;

  function showPage(page) {
    currentPage = Math.max(1, Math.min(totalPages, page));
    pageImage.classList.add('is-changing');
    pageImage.src = currentPage === 1
      ? '../../images/thesis/page1.png'
      : `../../images/thesis/page${currentPage}.jpg`;
    pageImage.alt = currentPage === 1
      ? 'Designed title page for the 2019 machine learning project report'
      : `Page ${currentPage} of the original 2019 machine learning project report`;
    pageImage.classList.toggle('cover-page', currentPage === 1);
    pageCount.textContent = `Page ${currentPage} of ${totalPages}`;
    previousButton.disabled = currentPage === 1;
    nextButton.disabled = currentPage === totalPages;
    progress.style.width = `${(currentPage / totalPages) * 100}%`;
  }

  pageImage.addEventListener('load', () => pageImage.classList.remove('is-changing'));
  pageImage.addEventListener('error', () => pageImage.classList.remove('is-changing'));
  previousButton.addEventListener('click', () => showPage(currentPage - 1));
  nextButton.addEventListener('click', () => showPage(currentPage + 1));
  document.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName)) return;
    if (event.key === 'ArrowLeft') showPage(currentPage - 1);
    if (event.key === 'ArrowRight') showPage(currentPage + 1);
  });

  showPage(currentPage);
})();
