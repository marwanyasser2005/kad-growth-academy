// Lucide icons (ISC License) from one cached sprite. The build fails when a name does not exist.
/* global __ICONS__ */
export const SPRITE=typeof __ICONS__==="string"?__ICONS__:"assets/icons.svg";
const DIRECTIONAL=new Set(["arrow-left","arrow-right","chevron-left","chevron-right","chevrons-left","chevrons-right","arrow-up-right","external-link","log-out","log-in","panel-left-close","panel-left-open","send","undo-2","list","list-checks","list-ordered","messages-square"]);
export const icon=(name,extra="")=>`<svg class="icon${extra?` ${extra}`:""}${DIRECTIONAL.has(name)?" flip":""}" aria-hidden="true" focusable="false"><use href="${SPRITE}#${name}"/></svg>`;
