# Draws the brand files. Usage: python3 scripts/logo.py public/narrow.woff2 brand (needs fonttools and brotli)
import sys
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
src,out=sys.argv[1:3]
f=instantiateVariableFont(TTFont(src),{"wght":850})
gs=f.getGlyphSet(); cm=f.getBestCmap(); x=0; scale=30/f['OS/2'].sCapHeight if getattr(f['OS/2'],'sCapHeight',0) else .042
d=[]
for ch in "Chalklot":
    g=cm[ord(ch)]; p=SVGPathPen(gs,ntos=lambda v:f"{v:.1f}".rstrip('0').rstrip('.')); gs[g].draw(TransformPen(p,(scale,0,0,-scale,52+x,35))); d.append(p.getCommands()); x+=gs[g].width*scale+.3
w=round(52+x+1)
sym='<rect x="0" y="0" width="40" height="40" rx="7" fill="{bg}"/><path d="M31 11.500H10.500V28.500H31" fill="none" stroke="{line}" stroke-width="4.600"/><circle cx="28.500" cy="20" r="3.700" fill="{ball}"/>'
def svg(vb,body,t="Chalklot"): return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" role="img" aria-label="{t}">{body}</svg>\n'
a=dict(bg="#17603F",line="#FAFCF7",ball="#FFD23F"); b=dict(bg="#FAFCF7",line="#14281C",ball="#17603F"); one=dict(bg="#14281C",line="#fff",ball="#fff")
word="".join(d)
import os
for name,s in {"logo.svg":svg(f"0 0 {w} 40",sym.format(**a)+f'<path d="{word}" fill="#14281C"/>'),"logo-white.svg":svg(f"0 0 {w} 40",sym.format(**b)+f'<path d="{word}" fill="#FAFCF7"/>'),"symbol.svg":svg("0 0 40 40",sym.format(**a)),"symbol-white.svg":svg("0 0 40 40",sym.format(**b)),"icon.svg":svg("0 0 40 40",sym.format(**a)),"logo-one-color.svg":svg(f"0 0 {w} 40",sym.format(**one)+f'<path d="{word}" fill="#14281C"/>')}.items():
    open(os.path.join(out,name),"w").write(s)
print(w)
