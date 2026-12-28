// Dates of sessions in the time zone of the place where they happen, also when somebody plans them from elsewhere.
export const ZONES=["Africa/Cairo","Asia/Riyadh","Asia/Dubai","Asia/Qatar","Asia/Amman","Africa/Tripoli","Europe/London","Europe/Berlin","UTC"];
export const validZone=zone=>{try{new Intl.DateTimeFormat("en",{timeZone:zone});return Boolean(zone);}catch{return false;}};
// What a clock on the wall of that zone shows: {day: "2027-01-31", time: "13:00"}.
export function inZone(moment,zone){
  const p=Object.fromEntries(new Intl.DateTimeFormat("en-GB",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).formatToParts(new Date(moment)).map(x=>[x.type,x.value]));return {day:`${p.year}-${p.month}-${p.day}`,time:`${p.hour}:${p.minute}`};
}
// The moment at which a clock in that zone shows this day and time. Two rounds settle the days on which clocks change.
export function fromZone(day,time,zone){
  const wanted=Date.parse(`${day}T${time}:00Z`);let at=wanted;for(let i=0;i<2;i++){const seen=inZone(at,zone);at+=wanted-Date.parse(`${seen.day}T${seen.time}:00Z`);}return new Date(at).toISOString();
}
export const zoneCity=zone=>zone.split("/").at(-1).replaceAll("_"," ");
