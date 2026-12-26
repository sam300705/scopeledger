"""Validate the isolated Plus 1 CLI result using its versioned local schema."""
import json, subprocess, sys, pathlib, resource
from jsonschema import Draft202012Validator

def unique(pairs):
    out={}
    for k,v in pairs:
        if k in out: raise ValueError('duplicate')
        out[k]=v
    return out

def decode(raw):
    return json.loads(raw.decode('utf8'),object_pairs_hook=unique,parse_constant=lambda _: int('invalid'))

def limit():
    resource.setrlimit(resource.RLIMIT_AS,(512<<20,512<<20))
    resource.setrlimit(resource.RLIMIT_CPU,(6,6))

def main():
    root=pathlib.Path(sys.argv[1])
    data=sys.stdin.buffer.read((16<<20)+1)
    if len(data)>16<<20: raise ValueError()
    decode(data)
    child=subprocess.run([sys.executable,'-B',str(root/'analyze.py')],input=data,
        timeout=8,capture_output=True,check=True,preexec_fn=limit)
    if child.stderr or len(child.stdout)>16<<20: raise ValueError()
    result=decode(child.stdout)
    schema=decode((root/'schema.json').read_bytes())
    Draft202012Validator(schema).validate(result)
    print(json.dumps(result,ensure_ascii=False,separators=(',',':')))

if __name__=='__main__':
    try: main()
    except Exception: sys.exit(1)
