# Genera estáticas limpias de Manrope desde la fuente variable, con familia "Manrope"
# correcta (Regular y Bold en la misma familia RIBBI; SemiBold/ExtraBold como familias propias).
from fontTools import ttLib
from fontTools.varLib.instancer import instantiateVariableFont
import os

SRC = "memoria/fonts/Manrope-VF.ttf"
OUT = "memoria/fonts"

# weight -> (familia, subfamilia, bold_bit)
TARGETS = {
    400: ("Manrope", "Regular", False),
    700: ("Manrope", "Bold", True),
    600: ("Manrope SemiBold", "Regular", False),
    800: ("Manrope ExtraBold", "Regular", False),
}

def set_name(font, nid, value):
    font["name"].setName(value, nid, 3, 1, 0x409)  # Windows, Unicode BMP, en-US

for wght, (family, subfamily, bold) in TARGETS.items():
    f = ttLib.TTFont(SRC)
    instantiateVariableFont(f, {"wght": wght}, inplace=True)
    full = family if subfamily == "Regular" else f"{family} {subfamily}"
    ps = full.replace(" ", "")
    name = f["name"]
    # Limpia y reescribe los registros relevantes (Win + Mac)
    set_name(f, 1, family)       # Family
    set_name(f, 2, subfamily)    # Subfamily (Regular/Bold)
    set_name(f, 4, full)         # Full name
    set_name(f, 6, ps)           # PostScript name
    name.setName(family, 1, 1, 0, 0)
    name.setName(subfamily, 2, 1, 0, 0)
    name.setName(full, 4, 1, 0, 0)
    name.setName(ps, 6, 1, 0, 0)
    # Quita los nombres tipográficos (16/17) para que Windows use family/subfamily RIBBI
    for nid in (16, 17):
        name.removeNames(nameID=nid)
    # Pesos y flags de estilo
    f["OS/2"].usWeightClass = wght
    if bold:
        f["OS/2"].fsSelection = (f["OS/2"].fsSelection & ~0x40) | 0x20  # quita REGULAR, pon BOLD
        f["head"].macStyle |= 0x01
    else:
        f["OS/2"].fsSelection = (f["OS/2"].fsSelection & ~0x20) | 0x40  # pon REGULAR, quita BOLD
        f["head"].macStyle &= ~0x01
    out = os.path.join(OUT, full.replace(" ", "-") + ".ttf")
    f.save(out)
    print("OK", out, "->", repr(full))
