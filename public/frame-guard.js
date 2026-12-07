// Clickjacking guard (audit issue 6): if another site puts this page in a frame, hide it and try to break out
(function () {
  if (window.top === window.self) return; // not framed: nothing to do
  try {
    if (window.top.location.origin === window.location.origin) return; // framed by our own site: allowed
  } catch (e) {}
  document.documentElement.style.display = 'none'; // framed by another site: hide everything
  try {
    window.top.location = window.location.href; // and try to take over the whole tab
  } catch (e) {}
})();
