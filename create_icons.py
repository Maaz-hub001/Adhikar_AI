import os
import shutil
from PIL import Image, ImageDraw, ImageFont

public_dir = r"E:\AHIKAR_AI!\AdhikarAI\frontend\public"
os.makedirs(public_dir, exist_ok=True)

for size in [192, 512]:
    img = Image.new("RGBA", (size, size), (2, 132, 199, 255))
    draw = ImageDraw.Draw(img)
    
    # Draw rounded shield / icon aesthetic
    margin = int(size * 0.12)
    radius = int(size * 0.2)
    draw.rounded_rectangle(
        [margin, margin, size - margin, size - margin],
        radius=radius,
        fill=(14, 165, 233, 255),
        outline=(255, 255, 255, 255),
        width=max(2, int(size * 0.025))
    )
    
    # Draw central emblem / A shape
    center_x = size // 2
    center_y = size // 2
    poly = [
        (center_x, int(size * 0.28)),
        (int(size * 0.72), int(size * 0.72)),
        (int(size * 0.60), int(size * 0.72)),
        (center_x, int(size * 0.45)),
        (int(size * 0.40), int(size * 0.72)),
        (int(size * 0.28), int(size * 0.72))
    ]
    draw.polygon(poly, fill=(255, 255, 255, 255))
    
    bar_y = int(size * 0.58)
    bar_h = max(3, int(size * 0.05))
    draw.rectangle([int(size * 0.36), bar_y, int(size * 0.64), bar_y + bar_h], fill=(255, 255, 255, 255))
    
    out_path = os.path.join(public_dir, f"icon-{size}.png")
    img.save(out_path, "PNG")
    print(f"Generated {out_path} ({size}x{size})")

# Also copy APK to public folder
apk_src = r"E:\AHIKAR_AI!\adhikar-ai-citizen.apk"
apk_dst = os.path.join(public_dir, "adhikar-ai-citizen.apk")
if os.path.exists(apk_src):
    shutil.copy2(apk_src, apk_dst)
    print(f"Copied APK to {apk_dst} ({os.path.getsize(apk_dst)} bytes)")
