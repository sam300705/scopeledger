"""Printable two-visit plan. Output only, no invitations or file writes."""
from datetime import datetime,timedelta
import csv
import io
import secrets
from zoneinfo import ZoneInfo
from model import UTC, GAP, SLOTS, CONTROL, frozen, read, instant, stamp, need, ms

CONFIG = 'start_date local_time timezone training_minutes break_minutes visit_gap_days'.split()
BUSY = ['start_utc','end_utc']


def local_start(day, clock, zone):
    naive = datetime.strptime(day+' '+clock,'%Y-%m-%d %H:%M')
    candidates = set()
    for fold in (0,1):
        utc = naive.replace(tzinfo=zone,fold=fold).astimezone(UTC)
        if utc.astimezone(zone).replace(tzinfo=None)==naive:
            candidates.add(utc)
    need(len(candidates)==1, 'dst_ambiguous_or_missing')
    return candidates.pop()


def plan(config, busy='start_utc,end_utc\n'):
    settings = read(config,CONFIG)
    need(len(settings)==1,'config')
    day,clock,name,training,rest,gap = settings[0].values()
    need(name and not name.startswith(('/', 'posix/', 'right/')) and '..' not in name,'zone')
    zone = ZoneInfo(name)
    training,rest,gap = map(ms,(training,rest,gap))
    need(1<=training<=120 and 1<=rest<=60 and 7<=gap<=365,'config_range')
    unavailable = []
    for row in read(busy,BUSY):
        a,b = map(instant,row.values())
        need(a<b,'busy_range')
        unavailable.append((a,b))
    start = local_start(day,clock,zone)
    schedule = frozen()
    events = []

    def reserve(kind, minutes, slot):
        nonlocal cursor
        end = cursor+timedelta(minutes=minutes)
        need(not any(cursor<b and end>a for a,b in unavailable),'busy')
        need(not events or cursor>=events[-1][1], 'operator_overlap')
        events.append((cursor,end,kind,slot))
        cursor = end

    for p in '12':
        if p=='1':
            cursor = start
        else:
            last = events[-1][1]
            second = last.astimezone(zone).date()+timedelta(days=gap)
            cursor = local_start(second.isoformat(),clock,zone)
            if cursor-last<GAP:
                cursor = local_start((second+timedelta(days=1)).isoformat(),clock,zone)
            need(cursor-last>=GAP,'gap')
        for r in ('R1','R2'):
            group = [s for s in schedule if s['period']==p and s['reviewer']==r]
            reserve('training',training,group[0])
            for s in group:
                if s['position'] in ('5','9'):
                    reserve('rest',rest,s)
                reserve('review',10,s)
                reserve('wrap',1,s)
            if r=='R1':
                reserve('handoff',rest,group[-1])
    return events,zone


def render(events,zone,kind):
    buf = io.StringIO()
    writer = csv.writer(buf,lineterminator='\n')
    if kind=='control':
        writer.writerow(CONTROL)
    elif kind=='ics':
        buf.write('BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//ScopeLedger//Local//EN\r\n')
    else:
        buf.write('Operator only · '+zone.key+' · start to end (local offsets)\n')
    for i,(a,b,task,slot) in enumerate(events,1):
        if kind=='control':
            if task=='review':
                writer.writerow([slot[k] for k in SLOTS]+[secrets.token_hex(16),
                                 secrets.token_hex(16),stamp(a),'',''])
        elif kind=='ics':
            fmt = '%Y%m%dT%H%M%SZ'
            lines = ['BEGIN:VEVENT','UID:'+secrets.token_hex(16)+'@local',
                     'DTSTAMP:'+datetime.now(UTC).strftime(fmt),'DTSTART:'+a.strftime(fmt),
                     'DTEND:'+b.strftime(fmt),'SUMMARY:Practice '+task,'END:VEVENT']
            buf.write('\r\n'.join(lines)+'\r\n')
        else:
            times = [x.astimezone(zone).isoformat(timespec='minutes') for x in (a,b)]
            buf.write(f"{i:02} {times[0]} / {times[1]} P{slot['period']} {slot['reviewer']} "
                      f"{task} {slot['position'] if task=='review' else ''}\n")
    if kind=='ics':
        buf.write('END:VCALENDAR\r\n')
    return buf.getvalue()
