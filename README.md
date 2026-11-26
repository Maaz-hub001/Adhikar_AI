# Adhikar AI — National Citizen Innovation & Grievance Ecosystem

> **Authoritative Citizen Grievance Redressal, Geodesic Clustering & University Collaboration Platform**  
> Aligned with the **National Education Policy (NEP 2020)** and **Digital Personal Data Protection (DPDP) Act 2023**.

---

## 🌟 Overview
**Adhikar AI** is a multi-modal civic grievance and societal challenge resolution ecosystem. It bridges individual citizens, gram panchayats, residential welfare associations (RWAs), and higher education institutions (HEIs/universities) into a verified, 8-stage resolution pipeline.

### Core Capabilities
1. **Multi-Stage Computer Vision & AI Guardrails:**
   - **4-Class YOLOv8 Detection:** Real-time visual verification for potholes, open garbage heaps, broken streetlights, and fallen trees.
   - **Synthetic AI & NSFW Forensic Filter:** Blocks AI-generated fakes, synthetic deepfakes, explicit content, and watermark stock photos.
   - **DPDP Act 2023 Privacy:** Automatic face anonymization and privacy protection on all field evidence photos.
2. **Deterministic Priority & Severity Triage:**
   - Computes authoritative priority (`CRITICAL`, `HIGH`, `MODERATE`, `LOW`) from physical evidence severity and road blockage risk.
3. **Smart Geodesic Deduplication:**
   - **200m Smart Perimeter:** Clusters independent citizen reports of the same physical hazard into a Master Cluster to eliminate duplicate municipal tickets.
   - **Corroboration Escalation:** Automatically escalates urgency when multiple independent citizens verify the defect.
4. **Pan-India University Capability Database:**
   - Matches civic challenges with specialized research labs and faculty mentors across premier institutions (IITs, DTU, NITs, AIIMS).
5. **Multi-Platform Access:**
   - **Mobile PWA & Native Android APK:** Field-tested citizen reporting with camera evidence capture.
   - **Dedicated Nodal Admin Command Console:** Isolated municipal operations dashboard for state nodal officers.

---

## 🚀 Quick Start (1-Click Run)

### Prerequisites
- Node.js (v18+)
- Python (3.10+)

### Running on Windows
Simply double-click:
```cmd
START_ALL.bat
```
This automatically launches all services:
- **Citizen Portal (Frontend):** `http://localhost:5173`
- **Dedicated Admin Portal:** `http://localhost:5174`
- **Unified Backend API & Activity Dashboard:** `http://localhost:8085`
- **AI Vision Microservice:** `http://localhost:5000`

---

## 🏗️ System Architecture

```
                  +-----------------------------------+
                  |         Citizen Mobile App        |
                  |     (Web PWA / Flutter Android)   |
                  +-----------------+-----------------+
                                    |
                    +---------------+---------------+
                    |                               |
                    v                               v
         +--------------------+          +--------------------+
         |   Vite Frontend    |          |   Python YOLOv8    |
         |   (Port 5173)      |          |   Vision Engine    |
         +----------+---------+          |   (Port 5000)      |
                    |                    +----------+---------+
                    |                               |
                    +---------------+---------------+
                                    |
                                    v
                    +-------------------------------+
                    |     Unified Node.js Server    |
                    |    (Ports 8085 & 5174 Admin)  |
                    +---------------+---------------+
                                    |
                    +---------------+---------------+
                    |                               |
                    v                               v
         +--------------------+          +--------------------+
         |   Admin Dashboard  |          | Activity & Audit   |
         |   Gateway (5174)   |          | Console (8085)     |
         +--------------------+          +--------------------+
```

---

## 📁 Repository Structure
```
AHIKAR_AI!/
├── AdhikarAI/
│   ├── ai-engine/               # YOLOv8 4-class detector & safety guardrails
│   │   ├── app.py               # Flask microservice
│   │   ├── image_guardrails.py  # NSFW, AI-generation & watermark checks
│   │   ├── weights/best.pt      # Pinned trained YOLOv8 model weights
│   │   └── requirements.txt     # Python dependencies
│   ├── frontend/                # React Vite Citizen Application
│   │   ├── src/                 # Pages, components, maps & triage UI
│   │   ├── public/              # Manifest, PWA icons & service workers
│   │   └── package.json
│   └── mobile_flutter/          # Native Flutter Android mobile codebase
├── unified_server.js            # Node backend, evidence bridge & Admin gateway
├── START_ALL.bat                # 1-click Windows launcher
├── docker-compose.yml           # Container orchestration
└── adhikar-ai-citizen.apk       # Compiled Android mobile application
```

---

## 📜 License
Developed for National Innovation, Grievance Redressal & NEP 2020 Student Research Initiatives.
