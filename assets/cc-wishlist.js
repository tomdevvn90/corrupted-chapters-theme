/*
  Corrupted Chapters – wishlist (no app).

  The list of saved books is an array of product handles kept in the visitor's browser
  (localStorage key "cc-wishlist"), newest first. Nothing is sent to a server, so the list is
  per browser; the wishlist page can turn it into a share link to move it to another device.

  Markup hooks:
  - [data-cc-wish="<handle>"]  toggle button (product page, product cards). aria-pressed shows the state.
  - [data-cc-wish-count]       element showing the number of saved books (header icon); hidden at 0.

  Labels come from window.ccWishlist.strings (set in layout/theme.liquid from the theme's
  language file, so they can be edited in admin → Edit default theme content → Books).

  Other scripts can use window.ccWishlist.read(), .write(list), .has(handle), .toggle(handle)
  and listen for the "cc:wishlist" event on document (detail.items = current list).
*/
(function () {
  var KEY = 'cc-wishlist';
  var api = (window.ccWishlist = window.ccWishlist || {});
  var strings = api.strings || {};
  var live = null;

  /** Return the saved handles (always an array of strings, even if storage is empty or broken). */
  function read() {
    try {
      var list = JSON.parse(window.localStorage.getItem(KEY) || '[]');
      return Array.isArray(list) ? list.filter(function (h) { return typeof h === 'string' && h; }) : [];
    } catch (e) {
      return [];
    }
  }

  /** Save the list (duplicates removed), refresh every button and counter, and tell other scripts. */
  function write(list) {
    var unique = list.filter(function (h, i) { return list.indexOf(h) === i; });
    try {
      window.localStorage.setItem(KEY, JSON.stringify(unique));
    } catch (e) {
      /* private mode or storage full: the page still updates for this visit */
    }
    render(unique);
    document.dispatchEvent(new CustomEvent('cc:wishlist', { detail: { items: unique } }));
  }

  /** True when the book with this handle is saved. */
  function has(handle) {
    return read().indexOf(handle) > -1;
  }

  /** Add the book if it is not saved, remove it if it is. Returns true when it ends up saved. */
  function toggle(handle) {
    var list = read();
    var index = list.indexOf(handle);
    if (index > -1) {
      list.splice(index, 1);
    } else {
      list.unshift(handle);
    }
    write(list);
    announce(index > -1 ? strings.removed : strings.added);
    return index === -1;
  }

  /** Read a message to screen-reader users through one shared polite live region. */
  function announce(message) {
    if (!message) return;
    if (!live) {
      live = document.createElement('p');
      live.className = 'visually-hidden';
      live.setAttribute('aria-live', 'polite');
      document.body.appendChild(live);
    }
    live.textContent = '';
    window.setTimeout(function () { live.textContent = message; }, 50);
  }

  /** Sync every wishlist button (aria-pressed) and counter on the page with the list. */
  function render(list) {
    var items = list || read();
    document.querySelectorAll('[data-cc-wish]').forEach(function (button) {
      button.setAttribute('aria-pressed', items.indexOf(button.getAttribute('data-cc-wish')) > -1 ? 'true' : 'false');
    });
    document.querySelectorAll('[data-cc-wish-count]').forEach(function (counter) {
      counter.textContent = items.length;
      counter.hidden = items.length === 0;
    });
    document.querySelectorAll('[data-cc-wish-label]').forEach(function (label) {
      label.textContent = (strings.count || '').replace('__N__', items.length);
    });
  }

  // One click handler for every heart, including cards added later (wishlist page).
  document.addEventListener('click', function (event) {
    var button = event.target.closest('[data-cc-wish]');
    if (!button) return;
    event.preventDefault();
    toggle(button.getAttribute('data-cc-wish'));
  });

  // Keep several open tabs in step.
  window.addEventListener('storage', function (event) {
    if (event.key === KEY) render();
  });

  api.read = read;
  api.write = write;
  api.has = has;
  api.toggle = toggle;
  api.render = render;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', function () { render(); });
  } else {
    render();
  }
})();
