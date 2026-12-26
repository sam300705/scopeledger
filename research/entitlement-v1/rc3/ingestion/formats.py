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
        image = False
        visible = False
        for number, page in enumerate(reader.pages, 1):
            require(number <= pages, "LIMIT")
            require(not any(k in page for k in ("/AA", "/Annots")), "UNSUPPORTED")
            resources = page.get("/Resources")
            if resources:
                objects = resources.get_object().get("/XObject")
                if objects:
                    for ref in objects.get_object().values():
                        obj = ref.get_object()
                        require(obj.get("/Subtype") == "/Image", "UNSUPPORTED")
                        image = True
            text = normalize(page.extract_text())
            visible |= bool(text.strip())
            yield number, text
        require(not (image and visible), "UNSUPPORTED")
    else:
        for paragraph in paragraphs(data, require, expanded):
            yield None, normalize(paragraph)


REL = "{http://schemas.openxmlformats.org/package/2006/relationships}"
CT = "{http://schemas.openxmlformats.org/package/2006/content-types}"
OFFICE = "http://schemas.openxmlformats.org/officeDocument/2006/relationships/"
MAIN = "application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"
META = {"customXml/item1.xml", "customXml/itemProps1.xml", "customXml/_rels/item1.xml.rels",
        "docProps/core.xml", "docProps/app.xml", "docProps/custom.xml",
        "word/settings.xml", "word/styles.xml", "word/stylesWithEffects.xml",
        "word/fontTable.xml", "word/webSettings.xml", "word/numbering.xml",
        "word/theme/theme1.xml", "docProps/thumbnail.jpeg"}
CORE = {"[Content_Types].xml", "_rels/.rels", "word/document.xml"}


def xml(data, require):
    # Accept UTF-8 only. Exclude declarations capable of defining entities.
    text = data.decode("utf-8-sig")
    require("\x00" not in text)
    require("<!DOCTYPE" not in text and "<!ENTITY" not in text, "UNSUPPORTED")
    return ET.fromstring(text)


def relationships(root, require, name):
    main = name == "_rels/.rels"
    require(root.tag == REL+"Relationships")
    found = False
    ids = set()
    for rel in root:
        require(rel.tag == REL+"Relationship" and rel.get("Id") and rel.get("Id") not in ids)
        ids.add(rel.get("Id"))
        require(rel.get("TargetMode", "Internal") == "Internal", "UNSUPPORTED")
        target, kind = rel.attrib["Target"], rel.attrib["Type"]
        if (name == "word/_rels/document.xml.rels" and kind == OFFICE+"customXml"
                and target == "../customXml/item1.xml"):
            continue
        require(target and not any(c in target for c in (":", "\\", "..", "//", "%")), "UNSUPPORTED")
        if kind == OFFICE+"officeDocument":
            require(main and not found and target.lstrip("/") == "word/document.xml")
            found = True
        else:
            require(kind.split("/")[-1] in {
                "core-properties", "extended-properties", "custom-properties", "thumbnail",
                "settings", "styles", "stylesWithEffects", "fontTable", "webSettings",
                "numbering", "theme", "customXmlProps"}, "UNSUPPORTED")
    require(found == main)


def package(data, require, expanded):
    require(not data.startswith(bytes.fromhex("d0cf11e0a1b11ae1")), "UNSUPPORTED")
    with zipfile.ZipFile(io.BytesIO(data)) as z:
        members = z.infolist()
        require(sum(i.file_size for i in members) <= expanded, "LIMIT")
        names = set(z.namelist())
        require(len(names) == len(members) and CORE <= names)
        total = 0
        document = None
        for info in members:
            name = info.filename
            require(info.orig_filename == name and (info.external_attr >> 28) != 10)
            require(not info.flag_bits & 1 and info.compress_type in
                    (zipfile.ZIP_STORED, zipfile.ZIP_DEFLATED), "UNSUPPORTED")
            if info.is_dir():
                require(not info.file_size and ".." not in name and not name.startswith("/"))
                continue
            require(name in META | CORE | {"word/_rels/document.xml.rels"}, "UNSUPPORTED")
            with z.open(info) as stream:
                raw = stream.read(expanded-total+1)
            total += len(raw)
            require(total <= expanded, "LIMIT")
            require(len(raw) == info.file_size)
            if name.endswith(".jpeg"):
                continue
            root = xml(raw, require)
            if name.endswith(".rels"):
                relationships(root, require, name)
            elif name == "customXml/item1.xml":
                require(root.tag == "{http://schemas.openxmlformats.org/officeDocument/2006/bibliography}Sources",
                        "UNSUPPORTED")
            elif name == "word/settings.xml":
                require(all(i.tag not in (W+"documentProtection", W+"writeProtection",
                                          W+"attachedTemplate", W+"mailMerge") for i in root.iter()),
                        "UNSUPPORTED")
            elif name == "[Content_Types].xml":
                require(root.tag == CT+"Types")
                overrides = []
                for item in root:
                    mime = item.attrib["ContentType"]
                    require(not any(x in mime.lower() for x in ("macro", "vba", "activex", "oleobject")),
                            "UNSUPPORTED")
                    if item.get("PartName") == "/word/document.xml":
                        require(item.tag == CT+"Override")
                        overrides.append(mime)
                require(len(overrides) == 1)
                require(overrides == [MAIN], "UNSUPPORTED")
            elif name == "word/document.xml":
                document = root
        return document


CHILDREN = {
    "body": {"p", "tbl", "sectPr"},
    "tbl": {"tblPr", "tblGrid", "tr"},
    "tr": {"trPr", "tc"},
    "tc": {"tcPr", "p", "tbl"},
    "p": {"pPr", "r", "bookmarkStart", "bookmarkEnd", "proofErr"},
    "r": {"rPr", "t", "tab", "br", "cr", "lastRenderedPageBreak"},
}


def paragraphs(data, require, expanded):
    root = package(data, require, expanded)
    require(root.tag == W+"document" and len(root) == 1 and root[0].tag == W+"body")
    require(not (root.text or "").strip() and not (root[0].tail or "").strip())

    def walk(node, pieces=None):
        require(not (node.text or "").strip())
        for child in node:
            require(not (child.tail or "").strip())
            tag = child.tag.removeprefix(W)
            require(child.tag.startswith(W) and tag in CHILDREN[node.tag.removeprefix(W)],
                    "UNSUPPORTED")
            if tag == "p":
                paragraph = []
                yield from walk(child, paragraph)
                yield "".join(paragraph)
            elif tag in CHILDREN:
                yield from walk(child, pieces)
            elif tag in ("t", "tab", "br", "cr"):
                require(len(child) == 0)
                if tag == "t":
                    pieces.append(child.text or "")
                else:
                    require(not child.text)
                    pieces.append("\t" if tag == "tab" else "\n")
            else:
                # Formatting is opaque. Refuse alternate text, hidden runs and references.
                for item in child.iter():
                    require(not (item.text or "").strip() and not (item.tail or "").strip()
                            and item.tag.startswith(W) and item.tag[len(W):] not in
                            {"t", "vanish", "webHidden", "headerReference", "footerReference",
                             "instrText", "drawing", "object", "altChunk", "del", "ins"},
                            "UNSUPPORTED")

    yield from walk(root[0])
