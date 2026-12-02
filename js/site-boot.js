// Runs in <head> so dismissed banners and switched-off features never flash before first paint.
(function () {
  var root = document.documentElement;

  function read(area, key) {
    try {
      return window[area].getItem(key);
    } catch (e) {
      return null;
    }
  }

  if (read("sessionStorage", "he-site-banner") === "off") root.setAttribute("data-banner", "off");
  if (read("localStorage", "he-site-cookies")) root.setAttribute("data-cookies", "set");
  if (read("sessionStorage", "he-site-whd") === "off") root.setAttribute("data-whd", "off");
})();
