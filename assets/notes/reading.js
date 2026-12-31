(() => {
  const article = document.querySelector('.notebook');
  const button = document.getElementById('solutions');
  const answers = [...article.querySelectorAll('details.answer')];
  button.hidden = !answers.length;
  function sync() {
    button.textContent = answers.every(a => a.open) ? 'Hide all answers' : 'Show all answers';
  }
  button.onclick = () => {
    const open = !answers.every(a => a.open);
    answers.forEach(a => { a.open = open; });
    sync();
  };
  answers.forEach(a => a.addEventListener('toggle', sync));
  if (window.renderMathInElement) window.renderMathInElement(article);
  // Math typesetting changes the position of deep links.
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
})();
