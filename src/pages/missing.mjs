import {T} from "../core/store.mjs";
import {empty,linkButton} from "../ui/components.mjs";
export const missing=()=>`<div class="page read"><h1 class="sr" tabindex="-1">${T("Page not found","الصفحة غير موجودة")}</h1>${empty("map-pin",T("This page does not exist","هذه الصفحة غير موجودة"),T("The address may be old or contain a typing mistake. Search, or start from Home.","قد يكون العنوان قديمًا أو به خطأ. ابحث أو ابدأ من الرئيسية."),`${linkButton("/",T("Home","الرئيسية"),{variant:"primary"})}<button type="button" class="btn" data-action="palette">${T("Search","بحث")}</button>`)}</div>`;
export const page={title:()=>T("Page not found","الصفحة غير موجودة"),view:missing};
