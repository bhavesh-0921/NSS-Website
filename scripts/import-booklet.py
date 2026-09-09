import fitz, os, pathlib

SRC = "ग्रामोत्थान'26 Convocation Booklet.pdf"
OUT_PAGES = pathlib.Path("client/public/images/brochure")
OUT_PDF = pathlib.Path("client/public/brochure.pdf")

# 1) render every page to a web-resolution JPEG for the flipbook
OUT_PAGES.mkdir(parents=True, exist_ok=True)
for f in OUT_PAGES.glob("page-0*.svg"):
    f.unlink()

doc = fitz.open(SRC)
zoom = 900 / doc[0].rect.width
mat = fitz.Matrix(zoom, zoom)
paths = []
for i in range(doc.page_count):
    pix = doc[i].get_pixmap(matrix=mat, alpha=False)
    p = OUT_PAGES / f"page-{i+1:03d}.jpg"
    pix.save(str(p), jpg_quality=70)
    pix = None
    paths.append(str(p))
    if (i + 1) % 25 == 0:
        print(f"rendered {i+1}/{doc.page_count}")

# 2) rebuild a compact image-only PDF for the download button
out = fitz.open()
for p in paths:
    img = fitz.open(p)
    rect = img[0].rect
    w, h = 596, 842
    pdfbytes = img.convert_to_pdf()
    img.close()
    src = fitz.open("pdf", pdfbytes)
    page = out.new_page(width=w, height=h)
    page.show_pdf_page(page.rect, src, 0)
    src.close()

out.save(str(OUT_PDF), deflate=True, garbage=3)
print("pages:", doc.page_count)
print("pdf:", round(OUT_PDF.stat().st_size / 1e6, 1), "MB")
total = sum(f.stat().st_size for f in OUT_PAGES.glob("*.jpg"))
print("page images:", round(total / 1e6, 1), "MB total")
