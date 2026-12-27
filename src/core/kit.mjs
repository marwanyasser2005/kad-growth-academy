// The contract between pages and the application frame.
// A page module exports `page={title,crumbs?,load?,view,after?,leave?}` and may call on({...}) for its actions:
// "click name" runs for data-action="name", "input name" for data-input="name", "submit name" for data-form="name".
export const handlers={click:{},input:{},change:{},submit:{}};
export function on(map){for(const [key,fn] of Object.entries(map)){const [kind,name]=key.split(" ");handlers[kind][name]=fn;}}
let frame={render(){},navigate(){}};
export const setFrame=next=>{frame=next;};
// Draws the current page again. Form values, focus and scroll position stay.
export const refresh=options=>frame.render({keep:true,...options});
// The same without loading again: for filters, sorting and other changes that need no new data.
export const redraw=options=>frame.render({keep:true,local:true,...options});
export const navigate=(path,options)=>frame.navigate(path,options);
export const href=path=>`#${path}`;
