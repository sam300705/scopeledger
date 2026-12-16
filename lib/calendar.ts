// Calendar day in the organization's jurisdiction, independent of server TZ.
export function calendarDay(timeZone="UTC",instant=new Date()){
  const parts=new Intl.DateTimeFormat("en-GB",{timeZone,year:"numeric",month:"2-digit",day:"2-digit"}).formatToParts(instant);
  return ["year","month","day"].map(field=>parts.find(p=>p.type===field)?.value).join("-");
}
