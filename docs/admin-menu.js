// The Admin menu in the header: the one copy, used by the app (app.js) and by the Choose Voices page (admin/index.html), 2026-12-25.
// Change the items here only. base: the way from the page to the app ('' in the app, '../' on Choose Voices).
const ITEMS = [
  ['#plan', 'Course plan', 'admPlan'],
  ['#lessons', 'All lessons'],
  ['#chars', 'All characters'],
  ['#self-read', 'Read it yourself (trial)'],
  ['admin/', 'Choose Voices'],
  ['#badges-admin', 'Manage badges'],
  ['#admin-usage', 'Usage'],
  ['#admin-accounts', 'Accounts'],
  ['#admin-settings', 'Settings'],
];
export const menuHtml = (base = '') => `<span class="admin-menu"><button class="admin-badge" id="admMenu" aria-expanded="false" aria-haspopup="true">Admin ▾</button>
    <span class="admin-drop" id="admDrop" hidden role="menu">
      ${ITEMS.map(([href, name, id]) => `<a role="menuitem" href="${base}${href}"${id ? ` id="${id}"` : ''}>${name}</a>`).join('\n      ')}
      <button role="menuitem" id="admOut">Sign out on this device</button></span></span>`;

/** Open and close; any click elsewhere closes it. The header may be drawn again at any time. */
export function bindMenu({ signOut, onOpen }) {
  document.addEventListener('click', e => {
    const btn = document.getElementById('admMenu'), drop = document.getElementById('admDrop');
    if (!btn) return;
    if (e.target.closest('#admOut')) return signOut();
    const open = e.target.closest('#admMenu') ? drop.hidden : false;
    if (open) onOpen?.();
    drop.hidden = !open; btn.setAttribute('aria-expanded', open);
  });
}
