"""Disposable in-memory metadata only. No files generated."""
import platform
from statistics import median
from time import perf_counter_ns
from model import OPS, CONTROL, validate
from planner import plan
from test_ops import synthetic, encode, CONFIG_TEXT


def run():
    controls,rows = synthetic()
    control,operations = encode(controls,CONTROL),encode(rows,OPS)
    print(platform.system(),platform.machine(),platform.python_version(),
          len(control.encode()),len(operations.encode()),len(CONFIG_TEXT.encode()))
    for name,call in [('validate',lambda:validate(control,operations)['valid']),
                      ('calendar',lambda:len(plan(CONFIG_TEXT)[0])==110)]:
        samples = []
        for i in range(210):
            start = perf_counter_ns()
            if not call():
                raise RuntimeError('benchmark check failed')
            if i>=10:
                samples.append((perf_counter_ns()-start)/1e6)
        print(name,'ms median / nearest-rank p95',median(samples),sorted(samples)[189])


if __name__=='__main__':
    run()
