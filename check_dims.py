from PIL import Image
import os

files = ['logo.png', 'logo_transparent.png']
for f in files:
    if os.path.exists(f):
        with Image.open(f) as img:
            print(f"{f}: {img.size[0]}x{img.size[1]}")
    else:
        print(f"{f} not found")
