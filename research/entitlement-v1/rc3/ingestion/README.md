# Offline synthetic ingestion for RC3

Use Linux CPython 3.12.14 and local pypdf 6.21.4. From ingestion/ check the preinstalled copy or install an already provisioned local wheel in a private environment.

~~~sh
python3 -c 'import pypdf; assert pypdf.__version__ == "6.21.4"'
# Alternative with the matching wheel under ignored wheels/
python3 -m venv .venv
. .venv/bin/activate
python3 -m pip install --no-index --no-cache-dir --find-links=./wheels -r requirements.txt
~~~

Use strict UTF-8 for TXT, pypdf strict mode for page text, and Python zipfile and XML parsing for a bounded DOCX body subset. No office suite, renderer, OCR, network fetch or macro execution. Hash decoded input before conversion. The captain owns duplicate revision persistence and all review and authority decisions.
