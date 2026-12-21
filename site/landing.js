'use strict';
// Preserve document.referrer and count the entry just once.
const landing=new URL('site/'+location.search+location.hash,location.href);
try{history.replaceState(null,'',landing.href)}catch{location.replace(landing.href)}
