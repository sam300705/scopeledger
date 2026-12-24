"""Fit an offline, small public vocabulary model. No document or query inputs."""
import json
from pathlib import Path
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer

groups = [
    'release free unlock unreserve return', 'hold reserve reservation earmark setaside',
    'grant entitlement allowance allotment quota', 'consume usage spend debit used',
    'convert apply transfer finalize', 'reverse undo restore refund',
    'withdraw revoke terminate revocation', 'prohibit deny forbid ban disallow',
    'allow permit authorize approval authorize', 'delegate delegation assign deputize',
    'round rounds revision revisions batch', 'amend change adjust amendment',
    'expiry expires expiration lapse', 'sign signatory signature cosign',
    'notice receipt delivery received', 'priority precedence supersede controls',
]
corpus = [g for g in groups] + [' '.join(g.split()[:3]) for g in groups]
corpus += ['release hold', 'grant rounds', 'allow delegate', 'withdraw notice', 'reverse consume']
vectorizer = TfidfVectorizer()
matrix = vectorizer.fit_transform(corpus).toarray()
_, values, axes = np.linalg.svd(matrix, full_matrices=False)
vectors = axes[:16].T * values[:16]
Path(__file__).with_name('terms.json').write_text(json.dumps(
    dict(zip(vectorizer.get_feature_names_out(), vectors.round(6).tolist())),sort_keys=True,indent=1)+'\n')
