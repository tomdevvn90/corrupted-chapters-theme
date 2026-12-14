/*
 * Corrupted Chapters – open the desktop header dropdowns on hover.
 * Dawn's <header-menu> only toggles its <details> on click. On devices with a real
 * hover pointer this opens the menu on mouseenter and closes it shortly after the
 * pointer leaves (the delay lets the pointer cross the gap to the panel).
 * Click, keyboard (Enter/Space, Escape) and touch keep Dawn's behaviour.
 */
(function () {
  const canHover = window.matchMedia('(hover: hover) and (pointer: fine)');
  const CLOSE_DELAY = 180;

  /**
   * Wire hover behaviour onto one header dropdown.
   * @param {HTMLDetailsElement} details The dropdown's <details> element.
   * @param {HTMLDetailsElement[]} all Every dropdown, so opening one closes the others.
   */
  function bindDropdown(details, all) {
    const summary = details.querySelector('summary');
    let closeTimer = null;
    let openedByHover = false;

    details.addEventListener('mouseenter', () => {
      if (!canHover.matches) return;
      clearTimeout(closeTimer);
      all.forEach((other) => {
        if (other !== details) other.removeAttribute('open');
      });
      if (!details.open) {
        details.setAttribute('open', '');
        openedByHover = true;
      }
    });

    details.addEventListener('mouseleave', () => {
      if (!canHover.matches) return;
      closeTimer = setTimeout(() => {
        // Keep it open while keyboard focus is still inside the menu.
        if (!details.contains(document.activeElement) || document.activeElement === summary) {
          details.removeAttribute('open');
        }
        openedByHover = false;
      }, CLOSE_DELAY);
    });

    // A click right after a hover-open would otherwise toggle the menu shut again.
    summary.addEventListener('click', (event) => {
      // Mouse click on a title whose menu item has its own link (data-cc-href, e.g. SHOP ->
      // /collections/shop): go to that page. Keyboard (event.detail === 0) and touch keep toggling.
      if (canHover.matches && event.detail > 0 && summary.dataset.ccHref) {
        event.preventDefault();
        window.location.href = summary.dataset.ccHref;
        return;
      }
      if (openedByHover && details.open) {
        event.preventDefault();
        openedByHover = false;
      }
    });
  }

  /** Find the desktop dropdowns and bind each one. */
  function init() {
    const all = Array.from(document.querySelectorAll('header-menu > details'));
    all.forEach((details) => bindDropdown(details, all));
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/*
 * Corrupted Chapters – hide the predictive search suggestions on a click outside the search field.
 * Dawn only closes them when focus leaves the field, so a click on the empty band around the
 * header search bar (which is still inside the search modal) left the list open.
 */
(function () {
  document.addEventListener('click', (event) => {
    document.querySelectorAll('predictive-search[open]').forEach((search) => {
      if (search.contains(event.target)) return;
      if (typeof search.close === 'function') search.close();
    });
  });
})();
