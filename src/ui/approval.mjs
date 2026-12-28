// Says on every program, case and template whether the company has approved it. Nothing here claims an approval itself.
import {T,teamFacts} from "../core/store.mjs";
import {signedIn} from "../core/team.mjs";
import {tag} from "./components.mjs";
export const STATUS=()=>({draft:[T("Draft","مسودة"),"line"],review:[T("Under review","قيد المراجعة"),"info"],technical:[T("Technically reviewed","روجع فنيًا"),"a"],approved:[T("Approved by KAD","معتمد من كاد"),"ok"],revision:[T("Needs revision","يحتاج تعديلًا"),"warn"],archived:[T("Archived","مؤرشف"),"line"]});
export const approvalOf=(kind,ref)=>teamFacts.approvals?.[`${kind}:${ref}`]||"draft";
export function approvalTag(kind,ref){
  const status=signedIn()?approvalOf(kind,ref):"draft";if(status==="approved")return tag(STATUS().approved[0],"ok","badge-check");
  return tag(status==="draft"?T("Proposed, waiting for KAD review","مقترح بانتظار مراجعة كاد"):STATUS()[status][0],"line","info");
}
