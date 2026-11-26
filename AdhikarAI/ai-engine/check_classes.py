from ultralytics import YOLO
import os

BASE_DIR = os.path.dirname(__file__)
model_path = os.path.join(BASE_DIR, "weights", "best.pt")
model = YOLO(model_path)
print("Model classes:", model.names)
