'use strict';

// Bell times used in the school's iSAMS export.
const lessonPeriods = {
  '09:00': 1, '09:50': 2, '11:00': 3, '11:50': 4,
  '13:25': 5, '14:15': 6, '15:05': 7, '15:55': 8
};
const calendarTime = new Intl.DateTimeFormat('en-GB', {
  timeZone:'Europe/London', year:'numeric', month:'2-digit', day:'2-digit',
  hour:'2-digit', minute:'2-digit', hourCycle:'h23'
});

function readCalendarTime(property) {
  const [, , parameters, raw] = property;
  const parts = /^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)(Z?)$/.exec(raw);
  if (!parts || (parameters && parameters !== ';TZID=Europe/London')) {
    throw new Error('The file contains an unsupported date or time zone. Use the iSAMS timetable export.');
  }
  const [, year, month, day, hour, minute, second, utc] = parts;
  const date = year+'-'+month+'-'+day;
  const time = hour+':'+minute;
  const iso = date+'T'+time+':'+second+'Z';
  const instant = new Date(iso);
  if (Number.isNaN(instant.valueOf()) || instant.toISOString().slice(0,19)!==iso.slice(0,-1)) {
    throw new Error('The file contains an invalid calendar date.');
  }
  if (!utc) return {date,time};
  const local = Object.fromEntries(calendarTime.formatToParts(instant).map(({type,value})=>[type,value]));
  return {date:local.year+'-'+local.month+'-'+local.day,time:local.hour+':'+local.minute};
}

function calendarText(value) {
  return value.replace(/\\([nN,;\\])/g, (_, letter)=>letter.toLowerCase()==='n' ? ' ' : letter).trim();
}

function parseTimetableCalendar(text, assignedClasses) {
  const source = text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').replace(/\n[ \t]/g,'').trim();
  if (!source.startsWith('BEGIN:VCALENDAR\n') || !source.endsWith('\nEND:VCALENDAR')) {
    throw new Error('Choose an .ics timetable exported from iSAMS.');
  }
  const events = source.matchAll(/^BEGIN:VEVENT\n([\s\S]*?)^END:VEVENT$/gm);
  const assignedByGroup = new Map(Object.entries(assignedClasses).map(([id,detail])=>[detail[1].toLowerCase(),id]));
  const days = {};
  let lessonCount = 0;
  let eventCount = 0;

  for (const [, block] of events) {
    const properties = new Map();
    // Ignore properties nested in a VALARM component.
    for (const line of block.replace(/^BEGIN:VALARM\n[\s\S]*?^END:VALARM\n/gm,'').split('\n')) {
      const property = /^([A-Z-]+)(;[^:]*)?:(.*)$/i.exec(line);
      if (property) properties.set(property[1].toUpperCase(),property);
    }
    if (properties.get('STATUS')?.[3]==='CANCELLED') continue;
    if (['RRULE','RDATE','EXDATE','RECURRENCE-ID'].some(name=>properties.has(name))) {
      throw new Error('This import needs an iSAMS export with individual dated entries.');
    }
    const title = calendarText(properties.get('SUMMARY')?.[3] || '');
    if (!title || !properties.has('DTSTART') || !properties.has('DTEND')) {
      throw new Error('A calendar entry is missing its title, start or end time.');
    }
    const start = readCalendarTime(properties.get('DTSTART'));
    const end = readCalendarTime(properties.get('DTEND'));
    if (start.date!==end.date || start.time>=end.time) {
      throw new Error('The timetable contains an entry that extends beyond a single day.');
    }
    const day = days[start.date] ??= {lessons:{},events:[]};
    const fields = title.split(/\s+-\s+/);
    if (fields.length>=3 && fields[0] && fields[1] && !title.startsWith('Meeting:')) {
      const [subject, group, , room=''] = fields;
      const period = lessonPeriods[start.time];
      if (!period) throw new Error('The lesson at '+start.time+' on '+start.date+' does not match a school period.');
      const groupKey = group.toLowerCase();
      const id = assignedByGroup.get(groupKey) || 'ics'+Array.from(new TextEncoder().encode(groupKey),byte=>byte.toString(16).padStart(2,'0')).join('');
      const lesson = {id, subject, group, room, start:start.time, end:end.time};
      if (day.lessons[period]) {
        if (JSON.stringify(day.lessons[period])!==JSON.stringify(lesson)) {
          throw new Error('Two lessons use the same period on '+start.date+'. Check the export.');
        }
        continue;
      }
      day.lessons[period] = lesson;
      lessonCount++;
    } else {
      const room = calendarText(properties.get('LOCATION')?.[3] || '');
      const event = {title,room,start:start.time,end:end.time};
      if (!day.events.some(item=>JSON.stringify(item)===JSON.stringify(event))) {
        day.events.push(event);
        eventCount++;
      }
    }
  }
  if (!lessonCount) throw new Error('No lessons were recognised. Choose your teaching timetable export from iSAMS.');
  const dates = Object.keys(days).sort();
  return {days, start:dates[0], end:dates.at(-1), lessonCount, eventCount};
}
