const glyphs = {
  home: '<path d="M3 10 12 3l9 7v10H15v-6H9v6H3z"/>',
  list: '<rect x="4" y="3" width="16" height="18" rx="3"/><path d="M8 8h8M8 12h8M8 16h4"/>',
  plan: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18M8 15l2.6 2.5 5-5"/>',
  tools:
    '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><path d="M14 17.5h7m-3.5-3.5v7"/>',
  benefits: '<path d="m3 6 4.7 4L12 4l4.3 6L21 6l-2 12H5zM6 21h12"/>',
  bell: '<path d="M5.4 10a6.6 6.6 0 0 1 13.2 0c0 4.3 2.1 5.1 2.1 6.6q0 .9-1.4.9H4.7q-1.4 0-1.4-.9c0-1.5 2.1-2.3 2.1-6.6M10 20.4q2 2 4 0M12 2v1"/>',
  calendar:
    '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18M8 14h.3m3.5 0h.3m3.5 0h.3M8 17.5h.3m3.5 0h.3"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  right: '<path d="m9 5 7 7-7 7"/>',
  left: '<path d="m15 5-7 7 7 7"/>',
  arrow: '<path d="M4 12h16M14 6l6 6-6 6"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  eye: '<path d="M1.7 12s3.4-6.7 10.3-6.7S22.3 12 22.3 12 18.9 18.7 12 18.7 1.7 12 1.7 12Z"/><circle cx="12" cy="12" r="3.1"/>',
  off: '<path d="m3 3 18 18M9.8 5.5C17 4 22.3 12 22.3 12s-.9 1.9-3.1 3.7M5.2 8.2A14 14 0 0 0 1.7 12S5 18.7 12 18.7c1.6 0 3-.3 4.2-.8M9 10a3.4 3.4 0 0 0 5 5"/>',
  alert:
    '<circle cx="12" cy="12" r="9" fill="currentColor" stroke="none"/><path d="M12 7.2v5.7m0 3.6v.1" stroke="white" stroke-width="2.1"/>',
  check: '<path d="m5 12 4.5 4.5L19 7"/>',
  chat: '<path d="M20.5 11.5a8.5 8.5 0 0 1-8.5 8.4c-1.3 0-2.6-.2-3.7-.8L3 20.5 4.4 15a8.6 8.6 0 1 1 16.1-3.5Z"/><path d="M8 11.5h.1m3.8 0h.1m3.8 0h.1" stroke-width="2.4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v2"/>',
  swap: '<path d="M4 8h16l-4-4M20 16H4l4 4"/>',
  download: '<path d="M12 3v13m-5-5 5 5 5-5M4 16v4h16v-4"/>',
};
function ic(name, size = 18) {
  return (
    '<svg class="ic" aria-hidden="true" width="' +
    size +
    '" height="' +
    size +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' +
    glyphs[name] +
    '</svg>'
  );
}
const portraits = (manager = false) => `<svg class="portrait" viewBox="0 0 56 56" aria-hidden="true">
<circle cx="28" cy="28" r="28" fill="${manager ? '#e0efff' : '#e2edff'}"/>
<path d="M6 55q2-12 16-16h12q15 5 16 16Z" fill="${manager ? '#163b7d' : '#4679da'}"/>
<path fill="#ffc498" d="M23 32h10v12H23z"/><path d="M22 36q5 6 11 2v-4H23Z" fill="#e7a17a"/>
<path fill="#ffd5b4" d="M17 22Q12 19 14 26q0 3 4 4 2 9 10 9t10-9q4-1 4-5t-4-3v-8H17Z"/>
<path fill="#1e3354" d="M17 26q-7-9 0-15 8-8 19-2 8 4 3 17l-2-3q0-5-3-7-6 5-15 3l-1 6z"/>
<g stroke="#283454" stroke-width="1.6" stroke-linecap="round"><path d="M23 24v1m10-1v1"/></g>
<path d="M25 31q3 2.8 6 0" fill="none" stroke="#b06650" stroke-linecap="round"/>
<path d="M21 39l7 4 7-4-7 18z" fill="#fff"/>${manager ? '<path d="M25 43h6l-2 3 1.4 7-2.4 3-2.4-3 1.4-7z" fill="#4988ed"/><path d="M21 39 15 43l5 1-3 3 10 9zM35 39l6 4-5 1 3 3-10 9z" fill="#345c9d"/>' : ''}</svg>`;
let artId = 0;
function art(name) {
  let id = 'a' + ++artId,
    a = 'url(#' + id + ')',
    b = 'url(#' + id + 'b)';
  let colors = {
    flash: ['#41d5c3', '#00948c'],
    save: ['#66dac6', '#07918e'],
    subsidy: ['#ffce75', '#fa8426'],
    benefits: ['#fdca66', '#e78d22'],
    house: ['#669fff', '#205de8'],
    reminder: ['#ac98ff', '#684ce1'],
    bag: ['#aabed8', '#7b90ae'],
  }[name] || ['#63acff', '#1655db'];
  let parts = {
    home: `<path d="M9 22v16q0 3 3 3h24q3 0 3-3V22L24 9z" fill="${a}"/><path d="m5 23 19-16 19 16" fill="none" stroke="${b}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><rect x="20" y="28" width="8" height="13" rx="2" fill="#fff"/><rect x="21" y="18" width="6" height="6" rx="1" fill="#d2eeff"/>`,
    flash: `<path d="M25 5h11q3 0 1 3L27 21h10q4 0 1 3L16 44q-2 1 0-5l4-11H9q-2-1-1-3L21 7q1-2 4-2Z" fill="${a}"/><path d="M27 21L15 43l5-15z" fill="white" opacity=".4"/>`,
    calc: `<rect x="8" y="3" width="32" height="42" rx="7" fill="${a}"/><rect x="12" y="7" width="24" height="11" rx="3" fill="#dff2ff"/><path d="M15 24h2m6 0h2m6 0h2m-18 7h2m6 0h2m-10 7h2m6 0h2" stroke="#fff" stroke-width="3.8" stroke-linecap="round"/><rect x="30" y="29" width="5" height="11" rx="2.5" fill="#ffd085"/>`,
    save: `<path d="M7 16A18 18 0 1 1 6 30" fill="none" stroke="${a}" stroke-width="5" stroke-linecap="round"/><path d="m3 8 1 11 11-1" fill="none" stroke="${b}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="24" cy="24" r="13" fill="${a}"/><path d="m19 18 5 6 5-6m-10 6h10m-10 4h10m-5-4v8" stroke="white" fill="none" stroke-width="2.5" stroke-linecap="round"/>`,
    subsidy: `<path d="M6 13 35 4q4-1 5 3l4 17-36 8Z" fill="#ffd28c"/><path d="M3 16q0-3 3-3h36q3 0 3 3v6a5 5 0 0 0 0 10v5q0 3-3 3H6q-3 0-3-3v-5a5 5 0 0 0 0-10Z" fill="${a}"/><path d="M19 33 29 20" stroke="#fff" stroke-width="3.3" stroke-linecap="round"/><g fill="white"><circle cx="18" cy="21.5" r="2.7"/><circle cx="30" cy="31" r="2.7"/></g>`,
    reminder: `<circle cx="24" cy="9" r="5" fill="#a992f6"/><circle cx="24" cy="37" r="7" fill="#8561e4"/><path d="M10 22a14 14 0 0 1 28 0q0 6 5 11 1 4-4 4H9q-5 0-4-4 5-5 5-11" fill="${a}"/><path d="M17 22q0-4 4-6" stroke="#eeeaff" stroke-width="3" fill="none" stroke-linecap="round"/><circle cx="37" cy="12" r="5" fill="#ffbe66"/>`,
    house: `<rect x="4" y="8" width="39" height="35" rx="6" fill="${a}"/><path d="M4 18V13q0-5 6-5h27q6 0 6 5v5Z" fill="#83b8ff"/><path d="M14 5v7m19-7v7" stroke="#2c6de1" stroke-width="4" stroke-linecap="round"/><path fill="white" d="M12 30 24 20l12 10h-3v8h-7v-6h-4v6h-7v-8z"/>`,
    benefits: `<path d="M11 29 8 45l10-4 6 5 6-5 10 4-4-16z" fill="#ff9944"/><circle cx="24" cy="20" r="18" fill="${a}"/><circle cx="24" cy="20" r="13" fill="none" stroke="#ffe2a0" stroke-width="2"/><path d="m14 16 6 3 4-7 4 7 6-3-3 11H17Z" fill="#fff"/>`,
    bag: `<rect x="4" y="13" width="40" height="28" rx="6" fill="${a}"/><path d="M16 14V8h16v6" fill="none" stroke="${b}" stroke-width="4"/><path d="M15 27h18" stroke="#fff" stroke-width="3"/>`,
    card: `<g transform="rotate(-9 24 24)"><rect x="5" y="8" width="39" height="26" rx="5" fill="#a8d4ff"/></g><rect x="2" y="13" width="42" height="27" rx="5" fill="${a}"/><path d="M2 21h42" stroke="#1552c6" stroke-width="4"/><rect x="8" y="30" width="10" height="4" rx="1" fill="#ffda95"/>`,
  };
  return `<svg class="art" aria-hidden="true" viewBox="0 0 48 48"><defs><linearGradient id="${id}" x2=".5" y2="1"><stop stop-color="${colors[0]}"/><stop offset="1" stop-color="${colors[1]}"/></linearGradient><linearGradient id="${id}b" x2=".2" y2="1"><stop stop-color="${colors[1]}"/><stop offset="1" stop-color="${colors[0]}"/></linearGradient></defs>${parts[name]}</svg>`;
}
