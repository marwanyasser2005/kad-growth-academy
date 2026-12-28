// Four points for a first self-check, and the same four for a reviewer. Three are enough, a required point must be among them.
import {esc} from "../core/dom.mjs";
import {NEEDED,rubricResult} from "../core/rubric.mjs";
import {T,number,tr} from "../core/store.mjs";
export function rubricBox({items,checked=[],id,must=[],title=T("Check your own version","راجع نسختك بنفسك")}){
  const r=rubricResult(checked,must,items.length);
  return `<fieldset class="stack s rubric"><legend class="label">${title}</legend>${items.map((x,i)=>`<label class="check"><input type="checkbox" id="${id}-${i}" data-change="${id}" data-i="${i}"${checked[i]?" checked":""}><span>${esc(tr(x.title||x))}${x.text?`<br><span class="hint">${esc(tr(x.text))}</span>`:""}${must.includes(i)?` <span class="tag warn">${T("Required","إلزامية")}</span>`:""}</span></label>`).join("")}<p class="small" role="status"><b>${T(`${number(r.count)} of ${number(r.total)}`,`${number(r.count)} من ${number(r.total)}`)}</b>. ${r.passed?T("Good enough to use.","كافية للاستخدام."):r.missing.length?T("The required point is still open.","النقطة الإلزامية ما زالت مفتوحة."):T(`${number(NEEDED)} of ${number(r.total)} points are the goal.`,`الهدف ${number(NEEDED)} من ${number(r.total)} نقاط.`)}</p></fieldset>`;
}
