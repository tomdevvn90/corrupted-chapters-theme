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

/*
 * Corrupted Chapters – mobile menu drawer: a parent item with its own page (SHOP) has its title as a
 * link. Stop that click reaching Dawn's summary handler, so it navigates instead of opening the submenu.
 */
(function () {
  document.addEventListener('click', (event) => {
    const link = event.target.closest('.cc-drawer-parent-link');
    if (link) event.stopPropagation();
  }, true);
})();

/*
 * Corrupted Chapters – smooth scrolling to #anchors (menu links such as /pages/subscriptions#horror).
 * - Same page: the click glides to the section instead of jumping, and closes the open menu.
 * - Other page: the <head> script held the hash back; once the page has loaded we glide to it.
 * A header-height gap is kept above the target so it never sits flush against the top edge.
 * Respects prefers-reduced-motion (jumps instead).
 */
(function () {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  /** Find the element a hash points at, or null. */
  function findTarget(hash) {
    if (!hash || hash.length < 2) return null;
    try {
      return document.getElementById(decodeURIComponent(hash.slice(1)));
    } catch (e) {
      return null;
    }
  }

  /** Height of the sticky header bar (0 if it is not sticky). */
  function headerHeight() {
    const header = document.querySelector('.section-header');
    if (!header || getComputedStyle(header).position !== 'sticky') return 0;
    return header.getBoundingClientRect().height;
  }

  /** Scroll the window to a target element, smoothly unless the user prefers reduced motion. */
  function scrollToTarget(target) {
    const top = target.getBoundingClientRect().top + window.scrollY;
    // Always leave a header-height gap above the section: the header reappears on scroll up and,
    // scrolling down, the gap keeps the section from sitting flush against the top edge.
    window.scrollTo({
      top: Math.max(0, top - headerHeight()),
      behavior: reduceMotion.matches ? 'auto' : 'smooth',
    });
  }

  /** Close the mobile menu drawer and any open desktop dropdown, so the section is not hidden behind them. */
  function closeMenus(event) {
    document.querySelectorAll('header-drawer').forEach((drawer) => {
      if (drawer.querySelector('details[open]') && typeof drawer.closeMenuDrawer === 'function') {
        // HeaderDrawer only closes when given the element to return focus to (its hamburger summary).
        drawer.closeMenuDrawer(event, drawer.querySelector('summary'));
      }
    });
    document.querySelectorAll('header-menu > details[open]').forEach((d) => d.removeAttribute('open'));
  }

  // Same-page anchor links.
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href*="#"]');
    if (!link || event.defaultPrevented || event.metaKey || event.ctrlKey || event.shiftKey) return;
    const url = new URL(link.href, window.location.href);
    if (url.origin !== window.location.origin || url.pathname !== window.location.pathname) return;
    const target = findTarget(url.hash);
    if (!target) return;
    event.preventDefault();
    closeMenus(event);
    history.pushState(history.state, '', url.hash);
    // Let page scripts react before scrolling (e.g. Subscriptions shows only the chosen plan).
    document.dispatchEvent(new CustomEvent('cc:anchor', { detail: { hash: url.hash } }));
    // Let the drawer start closing (it unlocks page scroll) before scrolling.
    setTimeout(() => scrollToTarget(target), 50);
  });

  // Arrived from another page with a held-back hash.
  window.addEventListener('load', () => {
    const hash = window.__ccPendingHash;
    if (!hash) return;
    window.__ccPendingHash = null;
    history.replaceState(history.state, '', hash);
    document.dispatchEvent(new CustomEvent('cc:anchor', { detail: { hash } }));
    const target = findTarget(hash);
    if (target) setTimeout(() => scrollToTarget(target), 120);
  });
})();
