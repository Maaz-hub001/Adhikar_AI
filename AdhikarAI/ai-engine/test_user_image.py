from ultralytics import YOLO
from PIL import Image
import os
import sys

BASE_DIR = os.path.dirname(__file__)
sys.path.append(BASE_DIR)
from image_guardrails import comprehensive_safety_audit

model_path = os.path.join(BASE_DIR, "weights", "best.pt")
model = YOLO(model_path)

img_path = r"C:\Users\ac\.gemini\antigravity\brain\85e1395b-037b-4221-87a7-5091800f1cf1\.user_uploaded\media_1795627052500_85b30c8c.jpg"

if os.path.exists(img_path):
    print("Testing user uploaded image:", img_path)
    img = Image.open(img_path)
    
    with open(img_path, 'rb') as f:
        raw_bytes = f.read()
        
    is_safe, err_type, err_msg, audit_data = comprehensive_safety_audit(img, raw_bytes=raw_bytes)
    print("Guardrail Safety Result:")
    print("  is_safe:", is_safe)
    print("  err_type:", err_type)
    print("  err_msg:", err_msg)
    print("  audit_data:", audit_data)
    
    print("\nYOLOv8 Detection Result:")
    results = model.predict(source=img, conf=0.10, save=False)
    for r in results:
        print(f"Total boxes: {len(r.boxes)}")
        for box in r.boxes:
            cls_id = int(box.cls[0].item())
            cls_name = model.names[cls_id]
            conf = float(box.conf[0].item())
            print(f"  Detected: {cls_name} ({conf*100:.1f}%) box: {box.xyxy[0].tolist()}")
else:
    print("Image not found at", img_path)
