// Calendar files that Outlook, Google Calendar and phones can open. Nothing is sent anywhere.
const stamp=d=>d.toISOString().replace(/[-:]/g,"").replace(/\.\d+/,"");
const local=d=>`${d.getFullYear()}${String(d.getMonth()+1).padStart(2,"0")}${String(d.getDate()).padStart(2,"0")}T${String(d.getHours()).padStart(2,"0")}${String(d.getMinutes()).padStart(2,"0")}00`;
const text=s=>String(s).replace(/\\/g,"\\\\").replace(/\n/g,"\\n").replace(/([,;])/g,"\\$1");
// Lines longer than 75 bytes must be folded.
function fold(line){const out=[];let part="",size=0;for(const ch of line){const n=new TextEncoder().encode(ch).length;if(size+n>73){out.push(part);part=" ";size=1;}part+=ch;size+=n;}out.push(part);return out.join("\r\n");}
// events: {id, title, note?, place?, start: Date, minutes, weekly?: number of weeks, utc?: fixed moment}
// or a whole day: {id, title, day: "2027-01-31"}
export function calendarFile(events,now=new Date()){
  const lines=["BEGIN:VCALENDAR","VERSION:2.0","PRODID:-//KAD ELEVATE//Learning plan//EN","CALSCALE:GREGORIAN"];
  for(const e of events){
    const at=e.utc?stamp:local,next=e.day&&new Date(Date.parse(e.day)+86400000).toISOString().slice(0,10),compact=day=>day.replaceAll("-","");
    lines.push("BEGIN:VEVENT",`UID:${text(e.id)}@kad-elevate`,`DTSTAMP:${stamp(now)}`,...(e.day?[`DTSTART;VALUE=DATE:${compact(e.day)}`,`DTEND;VALUE=DATE:${compact(next)}`,"TRANSP:TRANSPARENT"]:[`DTSTART:${at(e.start)}`,`DTEND:${at(new Date(e.start.getTime()+e.minutes*60000))}`]),`SUMMARY:${text(e.title)}`);
    if(e.note)lines.push(`DESCRIPTION:${text(e.note)}`);if(e.place)lines.push(`LOCATION:${text(e.place)}`);if(e.weekly>1)lines.push(`RRULE:FREQ=WEEKLY;COUNT=${e.weekly}`);
    if(!e.day)lines.push("BEGIN:VALARM","ACTION:DISPLAY",`DESCRIPTION:${text(e.title)}`,"TRIGGER:-PT10M","END:VALARM");
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");return `${lines.map(fold).join("\r\n")}\r\n`;
}
// The next date that falls on a weekday (0 = Sunday), at hh:mm.
export function nextWeekday(day,time,from=new Date()){
  const [h,m]=time.split(":").map(Number),d=new Date(from);d.setHours(h,m,0,0);d.setDate(d.getDate()+((day-d.getDay()+7)%7));if(d<=from)d.setDate(d.getDate()+7);return d;
}
