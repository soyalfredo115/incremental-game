"""Escribe las capturas, reducidas, en el registro de GitHub como base64 para verlas sin descargar nada. Uso: al-registro.py carpeta"""
import base64, glob, io, sys
from PIL import Image
for f in sorted(glob.glob(sys.argv[1] + '/*.png')):
    try:
        im = Image.open(f).convert('RGB')
    except OSError:
        print('No se puede abrir', f)
        continue
    im.thumbnail((1000, 1000))
    b = io.BytesIO()
    im.save(b, 'JPEG', quality=70)
    print('CAPTURA', f.split('/')[-1], base64.b64encode(b.getvalue()).decode())
