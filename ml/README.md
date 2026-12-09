# EcoScrap AI — Vision Model Architecture & Experiments

## AI Material Classification Strategy

Under the requirements of EcoScrap AI:
- We utilize a pretrained vision-capable model (Google Gemini 1.5 Flash via configurable provider abstraction) rather than training fragile custom computer vision from scratch.
- The model outputs strictly structured JSON schema validated against Pydantic models.
- If external API keys are unavailable, a high-fidelity, deterministic demonstration classifier provides realistic outputs based on scrap image metadata and file names, explicitly labelled with `is_demo_classification: True`.

## Supported E-Waste Material Classes
1. **Printed Circuit Boards (PCBs)**: Class A motherboards, server boards, RAM modules, gold contact fingers.
2. **Copper Cables**: Multi-strand industrial cables, domestic PVC wiring, flexible ribbon cables.
3. **Lithium-ion Batteries**: 18650 cylindrical cells, Li-Po pouch packs, EV battery assemblies.
4. **CRT Monitors and Televisions**: Cathode ray tubes with leaded glass funnels and phosphor coatings.
5. **LCD Panels**: TFT display glass, CCFL backlights, driver PCBs.
6. **Electric Motors**: Induction motors, copper stator windings, iron cores.
7. **Magnet-bearing Assemblies**: Hard disk drives (HDDs), neodymium-iron-boron (NdFeB) magnets.
8. **Mixed Electronic Plastics**: ABS, polycarbonate printer housings, flame-retardant polymers.
9. **Computer Components**: Processors (CPUs), memory chips, heat sinks.
10. **Other Electronic Waste**: Small household electronic appliances.

## RAG Multilingual Knowledge Base
The assistant incorporates Retrieval-Augmented Generation (RAG) based on:
- Official Central Pollution Control Board (CPCB) Guidelines 2022
- Maharashtra Pollution Control Board (MPCB) Circulars
- Active database reference prices and recycler buying rates
- Multilingual prompts in English, Hindi (हिंदी), and Marathi (मराठी).
