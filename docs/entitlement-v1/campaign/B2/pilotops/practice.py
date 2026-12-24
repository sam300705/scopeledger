"""Public B1 budget vector, no study cases."""
import copy
import packet as p

DAY = '2026-03-20T23:59:59.999Z'
NEXT = '2026-03-21T00:00:00.000Z'


def example():
    # B1/test_views.py public Editing vector with dummy scope IDs.
    scope = dict(tenant='demo', project='P', contract='C', service='Editing',
                 unit='round', timezone='UTC', cutoff=DAY, known=DAY)
    base = dict(version=p.VERSION, scope=scope)
    record = dict(tenant='demo', source='g', revision='r1', recorded=DAY,
                  effective=DAY, text='é'*1001)
    view = dict(records=[record], demand=6, request='Editing', summary='', highlights=[])
    packet = dict(base, view=view)
    return (copy.deepcopy(dict(base, sha256=p.digest(packet))),
            copy.deepcopy(dict(base, records=[record])), packet)
