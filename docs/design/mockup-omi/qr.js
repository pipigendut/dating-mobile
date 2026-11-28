// Draws a stand-in QR code into every <svg data-qr="seed">: the three finder
// squares and a fixed pseudo-random fill, so the mockups look like the real thing.
document.querySelectorAll('svg[data-qr]').forEach(function (svg) {
  var n = 29;
  var seed = 0;
  var text = svg.getAttribute('data-qr');
  for (var i = 0; i < text.length; i++) seed = (seed * 31 + text.charCodeAt(i)) >>> 0;
  function rand() { seed = (seed * 1103515245 + 12345) >>> 0; return (seed >>> 16) / 65536; }
  function finder(x, y) { return x >= 0 && x < 7 && y >= 0 && y < 7; }
  function inFinder(x, y) { return finder(x, y) || finder(x - (n - 7), y) || finder(x, y - (n - 7)); }
  function near(x, y) { return (x < 8 && y < 8) || (x > n - 9 && y < 8) || (x < 8 && y > n - 9); }
  var cells = '';
  for (var y = 0; y < n; y++) {
    for (var x = 0; x < n; x++) {
      var on;
      if (inFinder(x, y)) {
        var fx = x >= n - 7 ? x - (n - 7) : x;
        var fy = y >= n - 7 ? y - (n - 7) : y;
        on = fx === 0 || fx === 6 || fy === 0 || fy === 6 || (fx >= 2 && fx <= 4 && fy >= 2 && fy <= 4);
      } else if (near(x, y)) {
        on = false;
      } else {
        on = rand() < 0.5;
      }
      if (on) cells += '<rect x="' + x + '" y="' + y + '" width="1.02" height="1.02"/>';
    }
  }
  svg.setAttribute('viewBox', '0 0 ' + n + ' ' + n);
  svg.setAttribute('shape-rendering', 'crispEdges');
  svg.innerHTML = '<g fill="#111111">' + cells + '</g>';
});
