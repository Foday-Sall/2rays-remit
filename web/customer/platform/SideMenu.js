// The drawings are fixed text. Nothing people type is added.
import React from 'react';
import { colors } from '../../../src/theme';
import RemitLogo from '../../../src/components/brand/RemitLogo';
import { moneyPlaneParts } from '../../../src/icons/brand/moneyPlane';
import { navRef } from '../../../src/platform/route';
import { LAPTOP, SIDE, WIDE, menuWidth } from '../../../src/platform/window';

const [A, B, C] = ['a', 'b', 'c'].map((s) => `var(--${s})`);
const rect = (x, y, w, h, r, fill, more = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${more}/>`;
const disc = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const shape = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
const go = (body) => `<g class="go">${body}</g>`;
const ICONS = {
  home: rect(21.5, 4.5, 4, 8, 1.2, A) + rect(6, 13, 20, 14.5, 2, C) + shape('M14.1 3.9a3 3 0 0 1 3.8 0l11.3 9.3c1.3 1.1.6 3.3-1.2 3.3H4c-1.8 0-2.5-2.2-1.2-3.3Z', B)
    + go(shape('M12.5 28v-5.5a3.5 3.5 0 0 1 7 0V28Z', A)) + rect(3.5, 26.5, 25, 3, 1.5, B),
  send: moneyPlaneParts(A, B, C, 'var(--r)'),
  history: disc(16, 16, 13.5, B) + disc(16, 16, 10, C) + go(shape('M14.7 8.5h2.6v8.9h-2.6Z', A)) + shape('M16 14.7h6.5v2.6H16Z', A) + disc(16, 16, 2.2, A),
  settings: go([0, 45, 90, 135].map((a) => rect(13.4, 2, 5.2, 28, 2, B, `transform="rotate(${a} 16 16)"`)).join('') + disc(16, 16, 10.5, B) + disc(16, 16, 6.5, C) + disc(16, 16, 3, A)),
};

const MENU = [
  { to: 'Main', label: 'Home', icon: 'home', on: ['Main'] },
  { to: 'SendMoney', label: 'Send money', icon: 'send', on: ['SendMoney', 'Wallets', 'Amount', 'ConfirmSend'] },
  { to: 'History', label: 'History', icon: 'history', on: ['History', 'TransactionDetail'] },
  { to: 'Settings', label: 'Settings', icon: 'settings', on: ['Settings', 'Devices', 'ResetPin', 'VerifyIdentity', 'CloseAccount'] },
];

const CSS = `
.rm-side{width:${SIDE}px;box-sizing:border-box;padding:24px 16px;background:#fff;border-right:1px solid ${colors.border}}
.rm-brand{display:flex;align-items:center;gap:10px;padding:0 8px;margin-bottom:22px;font:17px GTWalsheimBold,sans-serif;color:${colors.ink}}
@media(max-width:${LAPTOP - 1}px){.rm-side{width:${menuWidth(WIDE)}px}.rm-brand{padding:0 6px}.rm-brand span,.rm-item b{display:none}}
.rm-item b{font-weight:inherit}
.rm-nav{position:relative;display:grid;gap:4px}
.rm-pill{position:absolute;top:0;left:0;width:100%;height:50px;border-radius:14px;background:${colors.blue};transition:transform .4s cubic-bezier(.2,0,0,1)}
.rm-item{position:relative;display:flex;align-items:center;gap:12px;height:50px;padding:0 12px;border:0;border-radius:14px;background:none;cursor:pointer;text-align:left;color:#5B6584;font:15px GTWalsheimBold,sans-serif;transition:color .3s,background-color .2s,transform .15s;--a:#6B759A;--b:#A4ACC8;--c:#D7DBEA;--r:#A4ACC8}
.rm-item:hover:not([aria-current]){background:#EEF1FA}
.rm-item:active{transform:scale(.97)}
.rm-item[aria-current]{color:#fff;--a:#C9D3FF;--b:#FFFFFF;--c:#8EA2F5;--r:#FF8A66}
.rm-item svg{width:28px;height:28px;flex:none;overflow:visible}
.rm-item svg *{transition:fill .3s}
.rm-item .go{transform-box:view-box;transform-origin:16px 16px}
.rm-item[aria-current] .go{animation:rm-hop .45s cubic-bezier(.2,0,0,1)}
.rm-item[aria-current] .send .go{animation:rm-fly .55s cubic-bezier(.2,0,0,1)}
.rm-item[aria-current] .rays{animation:rm-rays .4s .25s cubic-bezier(.2,0,0,1) both}
.rm-item[aria-current] .history .go{animation:rm-wind .7s cubic-bezier(.3,1.1,.5,1)}
.rm-item[aria-current] .settings .go{animation:rm-turn .6s cubic-bezier(.3,1.2,.5,1)}
@keyframes rm-hop{from{transform:translateY(4px) scale(.85)}}
@keyframes rm-fly{from{transform:translate(-10px,8px) scale(.7);opacity:0}}
@keyframes rm-rays{from{transform:translate(8px,-6px);opacity:0}}
@keyframes rm-wind{from{transform:rotate(-360deg)}}
@keyframes rm-turn{from{transform:rotate(-120deg)}}
@media(prefers-reduced-motion:reduce){.rm-nav *{animation:none!important;transition:none!important}}`;

export default function SideMenu({ route }) {
  const at = MENU.findIndex((item) => item.on.includes(route));
  return (
    <aside className="rm-side">
      <style>{CSS}</style>
      <div className="rm-brand"><RemitLogo width={40} /><span>2Rays Remit</span></div>
      <nav className="rm-nav" aria-label="Sections">
        <div className="rm-pill" style={{ transform: `translateY(${at * 54}px)`, opacity: at < 0 ? 0 : 1 }} />
        {MENU.map((item, i) => (
          <button key={item.to} type="button" className="rm-item" aria-current={i === at ? 'page' : undefined} aria-label={item.label} onClick={() => navRef.navigate(item.to, undefined, { pop: true })}>
            <span style={{ display: 'flex' }} dangerouslySetInnerHTML={{ __html: `<svg class="${item.icon}" viewBox="0 0 32 32" aria-hidden="true">${ICONS[item.icon]}</svg>` }} />
            <b>{item.label}</b>
          </button>
        ))}
      </nav>
    </aside>
  );
}
