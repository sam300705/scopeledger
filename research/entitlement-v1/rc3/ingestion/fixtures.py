"""Generate synthetic inputs without reading documents or external assets."""
import base64
import io
import json
import sys
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

W = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
REL = "http://schemas.openxmlformats.org/package/2006/relationships"
OFFICE = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"
CONTENT = "application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"
TXT = " A\u0301 🪐 \r\n\t\rRepeated\nRepeated".encode()
PAGES = ("Page one", "", "Repeated", "Page four", "Repeated")


def pdf(pages=PAGES, protected=False, active=False, image=False):
    from pypdf import PdfWriter
    from pypdf.generic import DictionaryObject, DecodedStreamObject, NameObject as N, NumberObject
    writer = PdfWriter()
    font = DictionaryObject({N("/Type"): N("/Font"), N("/Subtype"): N("/Type1"),
                             N("/BaseFont"): N("/Helvetica")})
    for text in pages:
        page = writer.add_blank_page(width=400, height=500)
        if text:
            page[N("/Resources")] = DictionaryObject({
                N("/Font"): DictionaryObject({N("/F1"): font})})
            stream = DecodedStreamObject()
            stream.set_data(b"BT /F1 12 Tf 20 300 Td <" + text.encode().hex().encode() + b"> Tj ET")
            page[N("/Contents")] = writer._add_object(stream)
        if image:
            pixel = DecodedStreamObject()
            pixel.update({N("/Type"): N("/XObject"), N("/Subtype"): N("/Image"),
                          N("/Width"): NumberObject(1), N("/Height"): NumberObject(1),
                          N("/ColorSpace"): N("/DeviceGray"), N("/BitsPerComponent"): NumberObject(8)})
            pixel.set_data(bytes(1))
            page[N("/Resources")][N("/XObject")] = DictionaryObject({N("/Im"): writer._add_object(pixel)})
    if active:
        writer.root_object[N("/OpenAction")] = DictionaryObject({N("/S"): N("/JavaScript")})
    if protected:
        writer.encrypt("synthetic")
    out = io.BytesIO()
    writer.write(out)
    return out.getvalue()


def para(text):
    return f'<w:p><w:r><w:t xml:space="preserve">{text}</w:t></w:r></w:p>'


BODY = (para(" First ") + "<w:tbl><w:tr>" +
        ("<w:tc>" + para("Repeated") + "</w:tc>")*2 +
        "</w:tr></w:tbl>" + para("End 🪐"))


def docx(body=BODY, extra=None):
    entries = {
        "[Content_Types].xml": '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
        f'<Override PartName="/word/document.xml" ContentType="{CONTENT}"/></Types>',
        "_rels/.rels": f'<Relationships xmlns="{REL}"><Relationship Id="rId1" '
        f'Type="{OFFICE}/officeDocument" Target="word/document.xml"/></Relationships>',
        "word/document.xml": f'<w:document xmlns:w="{W}"><w:body>{body}</w:body></w:document>'
    }
    entries.update(extra or {})
    out = io.BytesIO()
    with ZipFile(out, "w") as z:
        for name, value in entries.items():
            z.writestr(ZipInfo(name), value, compress_type=ZIP_DEFLATED)
    return out.getvalue()


if __name__ == "__main__":
    fmt = sys.argv[1]
    raw = {"txt": lambda: TXT, "pdf": pdf, "docx": docx}[fmt]()
    print(json.dumps(dict(v=1, id="example", revision="r1", format=fmt,
                          base64=base64.b64encode(raw).decode())))
