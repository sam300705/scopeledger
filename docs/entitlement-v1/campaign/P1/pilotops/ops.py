"""Operator-only metadata checks. Never pass responses or keys."""
import csv
import json
import sys
from pathlib import Path
from model import validate, frozen, Invalid, need
from planner import plan, render

HELP = """Pilot operations v1
  python3 -B ops.py roster
  python3 -B ops.py calendar print|control|ics CONFIG.csv [BUSY.csv]
  python3 -B ops.py check CONTROL.csv OPERATIONS.csv
Calendar output is private. Redirect only to a new protected local file.
Exit 0 structural check or generation, 1 inconsistent/incomplete, 2 input error,
3 incident. No study approval or decision. See README.md for field rules."""


def load(path):
    with Path(path).open('rb') as stream:
        data = stream.read(2000001)
    need(len(data)<=2000000, 'size')
    return data.decode('utf8')


def main(args):
    try:
        if args in (['--help'], ['-h']):
            print(HELP)
            return 0
        if args==['roster']:
            print(json.dumps({'version':1,'slots':len(frozen())}))
            return 0
        if len(args) in (3,4) and args[0]=='calendar' and args[1] in ('print','control','ics'):
            events,zone = plan(*map(load,args[2:]))
            sys.stdout.write(render(events,zone,args[1]))
            return 0
        if len(args)==3 and args[0]=='check':
            inputs = []
            unreadable = False
            for path in args[1:]:
                try:
                    inputs.append(load(path))
                except (OSError,ValueError):
                    inputs.append('')
                    unreadable = True
            report = validate(*inputs)
            if unreadable:
                report['errors'].append(['input',0,'unreadable'])
            print(json.dumps(report,sort_keys=True))
            if report['incident']:
                return 3
            if unreadable:
                return 2
            return 0 if report['valid'] else 1
        raise Invalid('usage')
    except (csv.Error,ValueError,KeyError,OverflowError,OSError) as e:
        code = str(e) if isinstance(e,Invalid) else 'input'
        print(json.dumps({'version':1,'error':code,'valid':False}),file=sys.stderr)
        return 2


if __name__=='__main__':
    sys.exit(main(sys.argv[1:]))
