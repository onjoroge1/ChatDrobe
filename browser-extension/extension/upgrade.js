/* Upgrade information only; user-initiated website links do not grant access. */
'use strict';
// Premium: five static themes, three Living Worlds and the natural cat companion,
// each with Still, Subtle or Playful motion.
const worlds={starlit:'Starlit Cat',reactor:'Mecha Reactor',sentinel:'Neon Sentinel',arcade:'Retro Arcade',synthwave:'Synthwave Sunset',tokyo:'Rainy Tokyo Loft',train:'Cozy Train Journey',starship:'Starship Journey',cat:'The natural cat companion'};
const selected=worlds[new URLSearchParams(location.search).get('world')];
const collection=document.getElementById('collection');
if(collection)collection.textContent='Living Worlds and the natural cat companion offer Still, Subtle or Playful motion. If Premium ends, ChatGPT returns to a Free appearance and your notes and saved preferences stay.';
if(selected)document.getElementById('selected').textContent=selected+' is part of Premium. Your current appearance has not been changed.';
document.getElementById('price').replaceChildren(document.createTextNode('$'+ChatDrobeCommerceConfig.proposedMonthlyUsd+' '),Object.assign(document.createElement('small'),{textContent:'/ month, proposed'}));
const links=ChatDrobeAccess.websiteLinks();
for(const node of document.querySelectorAll('[data-site-link]')){
 const url=links[node.dataset.siteLink];
 if(!url){node.removeAttribute('href');node.hidden=true;continue;}
 node.href=url;
 node.target='_blank';
 node.rel='noopener noreferrer';
 node.referrerPolicy='no-referrer';
 node.hidden=false;
}
// Fail closed. The presence of a live site/API URL does not certify billing integration.
document.getElementById('checkout').disabled=false;
document.getElementById('checkout').textContent='Sign in / manage access';
document.getElementById('status').textContent='Connect your account. Verified subscribers and administrators receive Premium without a second purchase.';
async function openAccount(){const r=await chrome.runtime.sendMessage({scope:'mooddock',kind:'open-account'});if(!r?.ok)document.getElementById('status').textContent=r?.error||'Unable to open account.';}
for(const node of [document.getElementById('checkout'),...document.querySelectorAll('[data-account]')])node.addEventListener('click',openAccount);

// Legacy upgrade links remain safe, but are no longer the normal selection path.
chrome.runtime.sendMessage({scope:'mooddock',kind:'billing-status'}).then(r=>{if(r?.ok&&r.billing?.premium)location.replace(chrome.runtime.getURL('account.html'));}).catch(()=>{});
