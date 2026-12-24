"""Extract text/notes of the original PPTX lectures into src/data/slides.json.

Usage: pip install python-pptx && python scripts/extract_slides.py principles=a.pptx concepts=b.pptx frames=c.pptx
Slide numbers are the original PowerPoint numbers (hidden and blank slides included).
Images are expected in public/slides/<course>/NN.webp (thumbnails: NN.t.webp).
"""
import json, sys, unicodedata
from pptx import Presentation

A = '{http://schemas.openxmlformats.org/drawingml/2006/main}'
M = '{http://schemas.openxmlformats.org/officeDocument/2006/math}'
P = '{http://schemas.openxmlformats.org/presentationml/2006/main}'
MC = '{http://schemas.openxmlformats.org/markup-compatibility/2006}'

def text_of(el):
    """Linear text of a paragraph; OMML fractions become (num/den)."""
    if el.tag in (A + 't', M + 't'):
        return el.text or ''
    if el.tag == A + 'br':
        return ' '
    if el.tag == M + 'f':
        num = ''.join(text_of(c) for c in el.find(M + 'num'))
        den = ''.join(text_of(c) for c in el.find(M + 'den'))
        return f'({num}/{den})'
    if el.tag == M + 'd':
        inner = ''.join(text_of(c) for c in el)
        return inner if inner.startswith('(') and inner.endswith(')') else f'({inner})'
    return ''.join(text_of(c) for c in el)

def paragraphs(el, skip_tables=False):
    out = []
    for p in el.iter(A + 'p'):
        tags = {a.tag for a in p.iterancestors()}
        if MC + 'Fallback' in tags or (skip_tables and A + 'tbl' in tags):
            continue
        t = unicodedata.normalize('NFKC', text_of(p)).strip()
        if t:
            out.append(t)
    return out

def main():
    result = []
    for arg in sys.argv[1:]:
        course, path = arg.split('=', 1)
        for n, s in enumerate(Presentation(path).slides, 1):
            title = s.shapes.title.text_frame.text.strip().replace('\x0b', ' ').replace('\n', ' ') if s.shapes.title is not None else ''
            tables = []
            for tbl in s._element.iter(A + 'tbl'):
                if any(a.tag == MC + 'Fallback' for a in tbl.iterancestors()):
                    continue
                tables.append([[' '.join(paragraphs(c)) for c in r.iter(A + 'tc')] for r in tbl.iter(A + 'tr')])
            lines = [t for t in paragraphs(s._element, True) if t != title and not t.isdigit()]
            notes = s.notes_slide.notes_text_frame.text.strip() if s.has_notes_slide and s.notes_slide.notes_text_frame else ''
            result.append(dict(course=course, n=n, title=title, text=lines, tables=tables, notes=notes,
                               hidden=s._element.get('show') == '0',
                               images=sum(1 for _ in s._element.iter(P + 'pic')),
                               blank=not (title or lines or tables or any(True for _ in s._element.iter(P + 'pic')))))
    json.dump(result, open('src/data/slides.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(len(result), 'slides')

main()
