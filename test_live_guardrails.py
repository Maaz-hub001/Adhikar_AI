import requests
import io
import numpy as np
from PIL import Image, PngImagePlugin

BASE = "http://127.0.0.1:5000"

print("--- 1. Testing Pitch Black Photo ---")
black_img = Image.fromarray(np.zeros((300, 300, 3), dtype=np.uint8))
buf1 = io.BytesIO()
black_img.save(buf1, format="JPEG")
res1 = requests.post(f"{BASE}/api/v1/detect", files={"file": ("black.jpg", buf1.getvalue(), "image/jpeg")})
print("Status:", res1.status_code)
print("Response:", res1.json())

print("\n--- 2. Testing AI-Generated Photo (Synthetic Parameter metadata) ---")
ai_meta = PngImagePlugin.PngInfo()
ai_meta.add_text("parameters", "A broken streetlight on highway, Steps: 30, Sampler: Euler a, CFG: 7")
buf2 = io.BytesIO()
random_img = Image.fromarray(np.random.normal(128, 20, (200, 200, 3)).clip(0, 255).astype(np.uint8))
random_img.save(buf2, format="PNG", pnginfo=ai_meta)
res2 = requests.post(f"{BASE}/api/v1/detect", files={"file": ("synthetic.png", buf2.getvalue(), "image/png")})
print("Status:", res2.status_code)
print("Response:", res2.json())

print("\n--- 3. Testing Non-Civic Object (e.g. plain desktop or white noise) ---")
buf3 = io.BytesIO()
noise_img = Image.fromarray(np.random.normal(150, 10, (300, 300, 3)).clip(0, 255).astype(np.uint8))
noise_img.save(buf3, format="JPEG")
res3 = requests.post(f"{BASE}/api/v1/detect", files={"file": ("noise.jpg", buf3.getvalue(), "image/jpeg")})
print("Status:", res3.status_code)
print("Response:", res3.json())
