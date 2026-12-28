// What a person may read in the knowledge hub. One rule for lists, search, workshops and answers.
import {parse} from "./http.mjs";
export const inAudience=(session,data)=>!data?.audience?.length||data.audience.includes(session.user.department)||session.can("knowledge.review");
// The published version of an article for this reader, or null. Drafts never pass here, not even for their author.
export const published=(session,row)=>{const live=parse(row?.live,null);return live&&inAudience(session,live)?live:null;};
