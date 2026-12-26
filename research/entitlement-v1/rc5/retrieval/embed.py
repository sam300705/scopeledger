"""Private CPU-only process. Data files only, never load model-supplied code."""
from pathlib import Path
import hashlib, os, sys, json
root=Path(os.getenv('SL5_HOME','/workspace/scratch/rc5-offline'))
sys.path.insert(0,str(root/'deps'))
import numpy as np
import onnxruntime as ort
from tokenizers import Tokenizer
base=root/'package/data/Xenova/all-MiniLM-L6-v2'
def verified(name,digest):
    data=(base/name).read_bytes()
    if hashlib.sha256(data).hexdigest()!=digest:
        raise ValueError('MODEL_DIGEST')
    return data
tokenizer=Tokenizer.from_str(verified('tokenizer.json','da0e79933b9ed51798a3ae27893d3c5fa4a201126cef75586296df9b4d2c62a0').decode())
tokenizer.enable_truncation(max_length=256)
tokenizer.no_padding()
options=ort.SessionOptions()
options.intra_op_num_threads=1
options.inter_op_num_threads=1
session=ort.InferenceSession(verified('onnx/model_quantized.onnx','afdb6f1a0e45b715d0bb9b11772f032c399babd23bfc31fed1c170afc848bdb1'),options,providers=['CPUExecutionProvider'])
def embed(text):
    # Single-example runs avoid order-dependent dynamic quantization across passages.
    ids=np.asarray(tokenizer.encode(text[:4096]).ids,dtype=np.int64)[None,:]
    matrix=session.run(None,{'input_ids':ids,'attention_mask':np.ones_like(ids),'token_type_ids':np.zeros_like(ids)})[0]
    vector=matrix[0].mean(axis=0)
    return (vector/max(1e-12,np.linalg.norm(vector))).astype('<f4').tobytes()
for line in sys.stdin.buffer:
    rows=json.loads(line)
    sys.stdout.buffer.write(b''.join(embed(s) for s in rows))
    sys.stdout.buffer.flush()
