import io
import zipfile
import xml.etree.ElementTree as ET

W = "{http://schemas.openxmlformats.org/wordprocessingml/2006/main}"


def normalize(text):
    return text.replace("\r\n", "\n").replace("\r", "\n")


def extract(fmt, data, require, pages, expanded):
    if fmt == "txt":
        for line in normalize(data.decode("utf-8")).split("\n"):
            yield None, line
    elif fmt == "pdf":
        import pypdf
        require(pypdf.__version__ == "6.21.4", "UNSUPPORTED")
        require(data.startswith(b"%PDF-") and data.rstrip().endswith(b"%%EOF"))
        reader = pypdf.PdfReader(io.BytesIO(data), strict=True)
        require(not reader.is_encrypted, "UNSUPPORTED")
        root = reader.root_object
        require(not set(root).intersection(("/OpenAction", "/AA", "/Names", "/AcroForm",
                                            "/Collection", "/OCProperties")), "UNSUPPORTED")
        require(len(reader.pages) <= pages, "LIMIT")
        for number, page in enumerate(reader.pages, 1):
            require(number <= pages, "LIMIT")
            require(not any(k in page for k in ("/AA", "/Annots")), "UNSUPPORTED")
            yield number, normalize(page.extract_text())
    else:
        for paragraph in paragraphs(data, require, expanded):
            yield None, normalize(paragraph)


def paragraphs(data, require, expanded):
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        require(sum(i.file_size for i in z.infolist()) <= expanded, "LIMIT")
        root = ET.fromstring(z.read("word/document.xml"))
        require(root.tag == W+"document" and root.find(W+"body") is not None)
        for p in root.find(W+"body").iter(W+"p"):
            pieces = []
            for node in p.iter():
                if node.tag == W+"t":
                    pieces.append(node.text or "")
                elif node.tag == W+"tab":
                    pieces.append("\t")
                elif node.tag in (W+"br", W+"cr"):
                    pieces.append("\n")
            yield "".join(pieces)
