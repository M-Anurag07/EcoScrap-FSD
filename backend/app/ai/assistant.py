import re
import threading
from typing import Any

from sqlalchemy import func
from sqlalchemy.orm import Session

from backend.app.core.config import settings
from backend.app.models.models import (
    Handover,
    Lot,
    MaterialCategory,
    Recycler,
    RecyclerRate,
    SafetyDocument,
    Transaction,
)

LANG_NAMES: dict[str, str] = {
    "en": "English",
    "hi": "Hindi",
    "mr": "Marathi",
    "ta": "Tamil",
    "te": "Telugu",
    "ml": "Malayalam",
    "kn": "Kannada",
    "gu": "Gujarati",
}

LOCALIZED_SUGGESTIONS: dict[str, dict[str, str]] = {
    "en": {
        "safety": "View Safety Directory",
        "lot": "Create Scrap Lot",
        "recyclers": "Find Recyclers",
        "prices": "View Price Board",
    },
    "hi": {
        "safety": "सुरक्षा नियम देखें",
        "lot": "स्क्रैप लॉट बनाएं",
        "recyclers": "रीसायकलर खोजें",
        "prices": "भाव बोर्ड देखें",
    },
    "mr": {
        "safety": "सुरक्षा नियम पहा",
        "lot": "स्क्रॅप लॉट तयार करा",
        "recyclers": "रिसायकलर शोधा",
        "prices": "दर फलक पहा",
    },
    "ta": {
        "safety": "பாதுகாப்பு விதிகள்",
        "lot": "ஸ்கிராப் லாட் உருவாக்கு",
        "recyclers": "மறுசுழற்சியாளர்களைக் கண்டறி",
        "prices": "விலை பலகை",
    },
    "te": {
        "safety": "భద్రతా నియమాలు",
        "lot": "స్క్రాప్ లాట్ సృష్టించు",
        "recyclers": "రీసైక్లర్లను కనుగొనండి",
        "prices": "ధరల పట్టిక",
    },
    "ml": {
        "safety": "സുരക്ഷാ നിയമങ്ങൾ",
        "lot": "സ്ക്രാപ്പ് ലോട്ട് നിർമ്മിക്കുക",
        "recyclers": "റീസൈക്ലർമാരെ കണ്ടെത്തുക",
        "prices": "വിലവിവരപ്പട്ടിക",
    },
    "kn": {
        "safety": "ಸುರಕ್ಷತಾ ನಿಯಮಗಳು",
        "lot": "ಸ್ಕ್ರ್ಯಾಪ್ ಲಾಟ್ ರಚಿಸಿ",
        "recyclers": "ರೀಸೈಕ್ಲರ್‌ಗಳನ್ನು ಹುಡುಕಿ",
        "prices": "ದರ ಪಟ್ಟಿ",
    },
    "gu": {
        "safety": "સુરક્ષા નિયમો જુઓ",
        "lot": "સ્ક્રેપ લોટ બનાવો",
        "recyclers": "રિસાયકલર્સ શોધો",
        "prices": "ભાવ બોર્ડ જુઓ",
    },
}

LOCALIZED_GREETING_FALLBACK: dict[str, str] = {
    "en": (
        "Hello! I am your **EcoScrap AI Assistant**.\n\n"
        "Ask me about:\n"
        "• **Live Rates**: 'What is the price of 10kg copper cables?'\n"
        "• **Safety Protocols**: 'How to safely handle Li-ion batteries?'\n"
        "• **Verified Recyclers**: 'Show verified recyclers near me.'"
    ),
    "hi": (
        "नमस्ते! मैं आपका **EcoScrap AI सहायक** हूँ।\n\n"
        "मुझसे पूछें:\n"
        "• **लाइव भाव**: '10 किलो तांबे के तार का भाव क्या है?'\n"
        "• **सुरक्षा नियम**: 'बैटरी को सुरक्षित कैसे संभालें?'\n"
        "• **सत्यापित रीसायकलर**: 'मेरे पास अधिकृत रीसायकलर दिखाएं।'"
    ),
    "mr": (
        "नमस्कार! मी तुमचा **EcoScrap AI सहाय्यक** आहे.\n\n"
        "मला विचारा:\n"
        "• **लाइव्ह दर**: '१० किलो तांब्याच्या केबलचा दर काय आहे?'\n"
        "• **सुरक्षा नियम**: 'बॅटरी सुरक्षित कशी हाताळावी?'\n"
        "• **प्रमाणित रिसायकलर्स**: 'जवळचे अधिकृत रिसायकलर दाखवा.'"
    ),
    "ta": (
        "வணக்கம்! நான் உங்கள் **EcoScrap AI உதவியாளர்**.\n\n"
        "என்னிடம் கேளுங்கள்:\n"
        "• **நேரடி விலைகள்**: '10 கிலோ தாமிர கம்பியின் விலை என்ன?'\n"
        "• **பாதுகாப்பு விதிகள்**: 'பேட்டரியை பாதுகாப்பாக கையாள்வது எப்படி?'\n"
        "• **சான்றளிக்கப்பட்ட மறுசுழற்சியாளர்கள்**: 'அருகிலுள்ள மையங்களைக் காட்டு.'"
    ),
    "te": (
        "నమస్కారం! నేను మీ **EcoScrap AI సహాయకుడిని**.\n\n"
        "నన్ను అడగండి:\n"
        "• **ప్రత్యక్ష ధరలు**: '10 కిలోల రాగి వైర్ల ధర ఎంత?'\n"
        "• **భద్రతా నియమాలు**: 'బ్యాటరీలను సురక్షితంగా ఎలా నిర్వహించాలి?'\n"
        "• **ధృవీకరించబడిన రీసైక్లర్లు**: 'సమీప రీసైక్లర్లను చూపించు.'"
    ),
    "ml": (
        "നമസ്കാരം! ഞാൻ നിങ്ങളുടെ **EcoScrap AI സഹായി** ആണ്.\n\n"
        "ചോദിക്കുക:\n"
        "• **തത്സമയ നിരക്കുകൾ**: '10 കിലോ ചെമ്പ് കേബിളിന്റെ വില എത്ര?'\n"
        "• **സുരക്ഷാ നിയമങ്ങൾ**: 'ബാറ്ററി സുരക്ഷിതമായി എങ്ങനെ കൈകാര്യം ചെയ്യാം?'\n"
        "• **അംഗീകൃത റീസൈക്ലർമാർ**: 'അടുത്തുള്ള റീസൈക്ലർമാരെ കാണിക്കുക.'"
    ),
    "kn": (
        "ನಮಸ್ಕಾರ! ನಾನು ನಿಮ್ಮ **EcoScrap AI ಸಹಾಯಕ**.\n\n"
        "ನನ್ನನ್ನು ಕೇಳಿ:\n"
        "• **ನೇರ ದರಗಳು**: '10 ಕೆಜಿ ತಾಮ್ರದ ಕೇಬಲ್ ಬೆಲೆ ಎಷ್ಟು?'\n"
        "• **ಸುರಕ್ಷತಾ ನಿಯಮಗಳು**: 'ಬ್ಯಾಟರಿಯನ್ನು ಸುರಕ್ಷಿತವಾಗಿ ನಿರ್ವಹಿಸುವುದು ಹೇಗೆ?'\n"
        "• **ಅಧಿಕೃತ ರೀಸೈಕ್ಲರ್‌ಗಳು**: 'ಹತ್ತಿರದ ರೀಸೈಕ್ಲರ್‌ಗಳನ್ನು ತೋರಿಸಿ.'"
    ),
    "gu": (
        "નમસ્તે! હું તમારો **EcoScrap AI સહાયક** છું.\n\n"
        "મને પૂછો:\n"
        "• **લાઇવ ભાવ**: '10 કિલો તાંબાના વાયરનો ભાવ શું છે?'\n"
        "• **સુરક્ષા નિયમો**: 'બેટરીને સુરક્ષિત રીતે કેવી રીતે સંભાળવી?'\n"
        "• **પ્રમાણિત રિસાયકલર્સ**: 'નજીકના અધિકૃત રિસાયકલર્સ બતાવો.'"
    ),
}

LOCALIZED_SAFETY_FALLBACK: dict[str, str] = {
    "en": "**CPCB Safety Protocols:**\n• Insulate Li-ion battery terminals with tape & store in dry sand.\n• Never burn cables or leach PCBs in open acid (banned under E-Waste Rules 2022).\n• Handover intact items only to CPCB-authorized recyclers.",
    "hi": "**CPCB सुरक्षा नियम:**\n• Li-ion बैटरी के टर्मिनल पर टेप लगाएं और सूखी रेत में रखें।\n• तार जलाना या खुले में एसिड डालना कानूनन अपराध है (ई-कचरा नियम 2022)।\n• सामग्री केवल CPCB-प्रमाणित रीसायकलर को सौंपें।",
    "mr": "**CPCB सुरक्षा नियमावली:**\n• Li-ion बॅटरीच्या टर्मिनल्सना टेप लावून कोरड्या वाळूत ठेवा.\n• केबल्स जाळणे किंवा आम्ल वापरणे कायद्याने गुन्हा आहे.\n• ई-कचरा फक्त CPCB-प्रमाणित रिसायकलरकडे सुपूर्द करा.",
    "ta": "**CPCB பாதுகாப்பு விதிகள்:**\n• Li-ion பேட்டரி முனைகளில் டேப் ஒட்டி உலர்ந்த மணலில் வைக்கவும்.\n• கம்பிகளை எரிப்பது அல்லது அமிலம் பயன்படுத்துவது சட்டப்படி குற்றம்.\n• CPCB அங்கீகரிக்கப்பட்ட மையங்களுக்கு மட்டுமே வழங்கவும்.",
    "te": "**CPCB భద్రతా నియమాలు:**\n• Li-ion బ్యాటరీ టెర్మినల్స్‌కు టేప్ వేసి పొడి ఇసుకలో ఉంచండి.\n• కేబుల్స్ కాల్చడం లేదా యాసిడ్ వాడటం చట్టరీత్యా నేరం.\n• CPCB ధృవీకరించబడిన రీసైక్లర్లకు మాత్రమే అందజేయండి.",
    "ml": "**CPCB സുരക്ഷാ നിയമങ്ങൾ:**\n• Li-ion ബാറ്ററി ടെർമിനലുകളിൽ ടേപ്പ് ഒട്ടിച്ച് ഉണങ്ങിയ മണലിൽ സൂക്ഷിക്കുക.\n• കേബിളുകൾ കത്തിക്കുന്നതും ആസിഡ് ഉപയോഗിക്കുന്നതും നിയമവിരുദ്ധമാണ്.\n• CPCB അംഗീകൃത റീസൈക്ലർമാർക്ക് മാത്രം കൈമാറുക.",
    "kn": "**CPCB ಸುರಕ್ಷತಾ ನಿಯಮಗಳು:**\n• Li-ion ಬ್ಯಾಟರಿ ಟರ್ಮಿನಲ್‌ಗಳಿಗೆ ಟೇಪ್ ಹಚ್ಚಿ ಒಣ ಮರಳಿನಲ್ಲಿ ಇರಿಸಿ.\n• ಕೇಬಲ್ ಸುಡುವುದು ಅಥವಾ ಆಸಿಡ್ ಬಳಸುವುದು ಕಾನೂನುಬಾಹಿರ.\n• CPCB ಪ್ರಮಾಣೀಕೃತ ರೀಸೈಕ್ಲರ್‌ಗಳಿಗೆ ಮಾತ್ರ ಹಸ್ತಾಂತರಿಸಿ.",
    "gu": "**CPCB સુરક્ષા નિયમો:**\n• Li-ion બેટરી ટર્મિનલ્સ પર ટેપ લગાવી સૂકી રેતીમાં રાખો.\n• કેબલ બાળવા કે એસિડનો ઉપયોગ કરવો કાયદેસર ગુનો છે.\n• માત્ર CPCB-પ્રમાણિત રિસાયકલર્સને જ હેન્ડઓવર કરો.",
}


def _format_valuation_reply(
    language: str,
    cat_name: str,
    weight: float,
    ref_rate: float,
    total_ref: float,
    best_fac: str | None,
    best_rate: float | None,
) -> str:
    best_total = round(weight * best_rate, 2) if best_rate else None
    templates: dict[str, str] = {
        "en": (
            f"**Valuation & Offers for {cat_name} ({weight:.1f} kg):**\n\n"
            f"• Reference Benchmark: ₹{ref_rate:.2f}/kg\n"
            f"• Estimated Lot Gross: ₹{total_ref:,.2f}\n"
            + (f"• Top Verified Offer: **{best_fac}** at ₹{best_rate:.2f}/kg (Total: ₹{best_total:,.2f})\n" if best_fac and best_rate and best_total else "")
            + "All quoted rates are backed by CPCB-verified facilities."
        ),
        "hi": (
            f"**{cat_name} ({weight:.1f} किग्रा) का मूल्यांकन और ऑफ़र:**\n\n"
            f"• मानक संदर्भ दर: ₹{ref_rate:.2f}/किग्रा\n"
            f"• अनुमानित कुल मूल्य: ₹{total_ref:,.2f}\n"
            + (f"• शीर्ष सत्यापित ऑफ़र: **{best_fac}** — ₹{best_rate:.2f}/किग्रा (कुल: ₹{best_total:,.2f})\n" if best_fac and best_rate and best_total else "")
            + "सभी दरें CPCB-सत्यापित रीसायकलिंग केंद्रों द्वारा समर्थित हैं।"
        ),
        "mr": (
            f"**{cat_name} ({weight:.1f} किग्रॅ) मूल्यांकन आणि ऑफर्स:**\n\n"
            f"• प्रमाणित संदर्भ दर: ₹{ref_rate:.2f}/किग्रॅ\n"
            f"• अंदाजे एकूण मूल्य: ₹{total_ref:,.2f}\n"
            + (f"• सर्वोच्च प्रमाणित ऑफर: **{best_fac}** — ₹{best_rate:.2f}/किग्रॅ (एकूण: ₹{best_total:,.2f})\n" if best_fac and best_rate and best_total else "")
            + "सर्व दर CPCB-प्रमाणित केंद्रांकडून दिलेले आहेत."
        ),
        "ta": (
            f"**{cat_name} ({weight:.1f} கிலோ) மதிப்பீடு & சலுகைகள்:**\n\n"
            f"• அடிப்படை விலை: ₹{ref_rate:.2f}/கிலோ\n"
            f"• மதிப்பிடப்பட்ட மொத்த மதிப்பு: ₹{total_ref:,.2f}\n"
            + (f"• சிறந்த சான்றளிக்கப்பட்ட சலுகை: **{best_fac}** — ₹{best_rate:.2f}/கிலோ (மொத்தம்: ₹{best_total:,.2f})\n" if best_fac and best_rate and best_total else "")
            + "அனைத்து விலைகளும் CPCB-சான்றளிக்கப்பட்ட மையங்களால் வழங்கப்படுகின்றன."
        ),
        "te": (
            f"**{cat_name} ({weight:.1f} కిలోలు) విలువ & ఆఫర్లు:**\n\n"
            f"• ప్రామాణిక ధర: ₹{ref_rate:.2f}/కిలో\n"
            f"• అంచనా మొత్తం విలువ: ₹{total_ref:,.2f}\n"
            + (f"• అత్యధిక ధృవీకరించబడిన ఆఫర్: **{best_fac}** — ₹{best_rate:.2f}/కిలో (మొత్తం: ₹{best_total:,.2f})\n" if best_fac and best_rate and best_total else "")
            + "అన్ని ధరలు CPCB-ధృవీకరించబడిన కేంద్రాల ద్వారా మద్దతు పొందాయి."
        ),
        "ml": (
            f"**{cat_name} ({weight:.1f} കിലോ) മൂല്യനിർണ്ണയവും ഓഫറുകളും:**\n\n"
            f"• അടിസ്ഥാന നിരക്ക്: ₹{ref_rate:.2f}/കിലോ\n"
            f"• ഏകദേശ ആകെ മൂല്യം: ₹{total_ref:,.2f}\n"
            + (f"• മികച്ച അംഗീകൃത ഓഫർ: **{best_fac}** — ₹{best_rate:.2f}/കിലോ (ആകെ: ₹{best_total:,.2f})\n" if best_fac and best_rate and best_total else "")
            + "എല്ലാ നിരക്കുകളും CPCB-അംഗീകൃത കേന്ദ്രങ്ങൾ നൽകുന്നവയാണ്."
        ),
        "kn": (
            f"**{cat_name} ({weight:.1f} ಕೆಜಿ) ಮೌಲ್ಯಮಾಪನ ಮತ್ತು ಕೊಡುಗೆಗಳು:**\n\n"
            f"• ಪ್ರಮಾಣಿತ ದರ: ₹{ref_rate:.2f}/ಕೆಜಿ\n"
            f"• ಅಂದಾಜು ಒಟ್ಟು ಮೌಲ್ಯ: ₹{total_ref:,.2f}\n"
            + (f"• ಅತ್ಯುತ್ತಮ ದೃಢೀಕೃತ ಕೊಡುಗೆ: **{best_fac}** — ₹{best_rate:.2f}/ಕೆಜಿ (ಒಟ್ಟು: ₹{best_total:,.2f})\n" if best_fac and best_rate and best_total else "")
            + "ಎಲ್ಲಾ ದರಗಳು CPCB-ದೃಢೀಕೃತ ಕೇಂದ್ರಗಳಿಂದ ಬೆಂಬಲಿತವಾಗಿವೆ."
        ),
        "gu": (
            f"**{cat_name} ({weight:.1f} કિગ્રા) મૂલ્યાંકન અને ઑફર્સ:**\n\n"
            f"• પ્રમાણિત ભાવ: ₹{ref_rate:.2f}/કિગ્રા\n"
            f"• અંદાજિત કુલ કિંમત: ₹{total_ref:,.2f}\n"
            + (f"• શ્રેષ્ઠ પ્રમાણિત ઑફર: **{best_fac}** — ₹{best_rate:.2f}/કિગ્રા (કુલ: ₹{best_total:,.2f})\n" if best_fac and best_rate and best_total else "")
            + "તમામ ભાવો CPCB-પ્રમાણિત કેન્દ્રો દ્વારા સમર્થિત છે."
        ),
    }
    return templates.get(language, templates["en"])


class MultilingualAssistant:
    @staticmethod
    def _detect_category(db: Session, msg_lower: str) -> MaterialCategory | None:
        for cat in db.query(MaterialCategory).all():
            cname = cat.name.lower()
            sub = cat.subcategory.lower() if cat.subcategory else ""
            if cname in msg_lower or (sub and sub in msg_lower):
                return cat

        keyword_map = [
            (
                [
                    "pcb",
                    "circuit",
                    "motherboard",
                    "बोर्ड",
                    "सर्किट",
                    "போர்டு",
                    "బోర్డు",
                    "ബോർഡ്",
                    "ಬೋರ್ಡ್",
                    "બોર્ડ",
                ],
                "%circuit%",
            ),
            (
                [
                    "copper",
                    "cable",
                    "wire",
                    "तांबा",
                    "तांबे",
                    "तांब्याच्या",
                    "तार",
                    "वायर",
                    "केबल",
                    "தாமிரம்",
                    "கம்பி",
                    "రాగి",
                    "వైర్",
                    "ചെമ്പ്",
                    "കമ്പി",
                    "ತಾಮ್ರ",
                    "ವೈರ್",
                    "તાંબુ",
                    "વાયર",
                ],
                "%copper%",
            ),
            (
                [
                    "battery",
                    "li-ion",
                    "lithium",
                    "बैटरी",
                    "बॅटरी",
                    "பேட்டரி",
                    "బ్యాటరీ",
                    "ബാറ്ററി",
                    "ಬ್ಯಾಟರಿ",
                    "બેટરી",
                ],
                "%battery%",
            ),
            (
                [
                    "crt",
                    "monitor",
                    "tv",
                    "टीवी",
                    "टीव्ही",
                    "டிவி",
                    "టీవీ",
                    "ടിവി",
                    "ಟಿವಿ",
                    "ટીવી",
                ],
                "%crt%",
            ),
            (
                [
                    "lcd",
                    "screen",
                    "panel",
                    "स्क्रीन",
                    "पॅनेल",
                    "திரை",
                    "స్క్రీన్",
                    "സ്ക്രീൻ",
                    "ಸ್ಕ್ರೀನ್",
                    "સ્ક્રીન",
                ],
                "%lcd%",
            ),
            (["motor", "मोटर", "மோட்டார்", "మోటార్", "മോട്ടോർ", "ಮೋಟಾರ್", "મોટર"], "%motor%"),
            (
                [
                    "magnet",
                    "hdd",
                    "hard disk",
                    "चुंबक",
                    "காந்தம்",
                    "అయస్కాంతం",
                    "കാന്തം",
                    "ಆಯಸ್ಕಾಂತ",
                    "ચુંબક",
                ],
                "%magnet%",
            ),
            (
                [
                    "plastic",
                    "प्लास्टिक",
                    "பிளாஸ்டிக்",
                    "ప్లాస్టిక్",
                    "പ്ലാസ്റ്റിക്",
                    "ಪ್ಲಾಸ್ಟಿಕ್",
                    "પ્લાસ્ટિક",
                ],
                "%plastic%",
            ),
            (
                [
                    "cpu",
                    "ram",
                    "computer",
                    "कंप्यूटर",
                    "संगणक",
                    "கணினி",
                    "కంప్యూటర్",
                    "കമ്പ്യൂട്ടർ",
                    "ಕಂಪ್ಯೂಟರ್",
                    "કમ્પ્યુટર",
                ],
                "%computer%",
            ),
        ]
        for keywords, pattern in keyword_map:
            if any(k in msg_lower for k in keywords):
                found = (
                    db.query(MaterialCategory)
                    .filter(MaterialCategory.name.ilike(pattern))
                    .first()
                )
                if found:
                    return found
        return None

    @staticmethod
    def _llm_answer(message: str, language: str, context_summary: str) -> str | None:
        if not settings.GEMINI_API_KEY or len(settings.GEMINI_API_KEY) <= 5:
            return None
        try:
            import google.generativeai as genai  # type: ignore[import-untyped]

            genai.configure(api_key=settings.GEMINI_API_KEY)
            model = genai.GenerativeModel("gemini-1.5-flash")
            lang_name = LANG_NAMES.get(language, "English")
            prompt = (
                f"You are EcoScrap AI, an assistant for Indian scrap collectors under E-Waste (Management) Rules 2022. "
                f"Reply strictly in {lang_name} using simple, clear bullet points. "
                f"Live DB Context: {context_summary}\nUser Question: {message}"
            )

            result_box: list[str | None] = [None]

            def _generate() -> None:
                try:
                    result_box[0] = model.generate_content(
                        prompt,
                        request_options={"timeout": 4.0},
                    ).text.strip()
                except Exception:
                    result_box[0] = None

            worker = threading.Thread(target=_generate, daemon=True)
            worker.start()
            worker.join(timeout=4.5)
            return result_box[0]
        except Exception:
            return None

    @staticmethod
    def answer_query(
        db: Session,
        message: str,
        language: str = "en",
        collector_id: int | None = None,
        lot_id: int | None = None,
    ) -> dict[str, Any]:
        _ = (collector_id, lot_id)
        lang = language if language in LANG_NAMES else "en"
        sug = LOCALIZED_SUGGESTIONS[lang]
        msg_lower = message.lower()
        weight_match = re.search(
            r"(\d+(?:\.\d+)?)\s*(?:kg|kilo|किलो|किलोग्राम|किग्रॅ|கிலோ|కిలో|కిలోల|കിലോ|ಕೆಜಿ|કિલો)",
            msg_lower,
        )
        weight = float(weight_match.group(1)) if weight_match else None
        detected_cat = MultilingualAssistant._detect_category(db, msg_lower)

        is_safety = any(
            w in msg_lower
            for w in [
                "safety",
                "surakshit",
                "सुरक्षित",
                "संभालें",
                "handle",
                "precaution",
                "hazard",
                "risk",
                "धोका",
                "काळजी",
                "हाताळावी",
                "साठवावी",
                "burn",
                "acid",
                "பாதுகாப்பு",
                "భద్రత",
                "സുരക്ഷ",
                "ಸುರಕ್ಷತೆ",
                "સુરક્ષા",
            ]
        )

        # 1. Safety query
        if is_safety and detected_cat:
            safety_doc = (
                db.query(SafetyDocument)
                .filter(
                    SafetyDocument.material_category.ilike(f"%{detected_cat.name}%")
                )
                .first()
            )
            content = (
                safety_doc.content
                if safety_doc
                else "Follow CPCB e-waste safety guidelines. Never incinerate or acid leach."
            )
            if lang != "en":
                llm_translated = MultilingualAssistant._llm_answer(
                    f"Explain safety rules for {detected_cat.name} (Hazard: {detected_cat.hazard_level}): {content}",
                    lang,
                    content,
                )
                if llm_translated:
                    return {
                        "reply": llm_translated,
                        "language": lang,
                        "suggested_actions": [sug["safety"], sug["lot"]],
                        "relevant_links": ["/safety", "/create-lot"],
                    }
                return {
                    "reply": LOCALIZED_SAFETY_FALLBACK.get(lang, LOCALIZED_SAFETY_FALLBACK["en"]),
                    "language": lang,
                    "suggested_actions": [sug["safety"], sug["lot"]],
                    "relevant_links": ["/safety", "/create-lot"],
                }

            reply = (
                f"**Safety Protocols for {detected_cat.name}:**\n\n{content}\n\n"
                f"• Hazard Classification: {detected_cat.hazard_level.upper()}\n"
                f"• Source: CPCB E-Waste Management Guidelines 2022."
            )
            return {
                "reply": reply,
                "language": lang,
                "suggested_actions": [sug["safety"], sug["lot"]],
                "relevant_links": ["/safety", "/create-lot"],
            }

        if is_safety:
            return {
                "reply": LOCALIZED_SAFETY_FALLBACK.get(lang, LOCALIZED_SAFETY_FALLBACK["en"]),
                "language": lang,
                "suggested_actions": [sug["safety"], sug["lot"]],
                "relevant_links": ["/safety", "/create-lot"],
            }

        # 2. Material valuation query
        if detected_cat:
            ref_rate = detected_cat.base_reference_price
            best_rate_obj = (
                db.query(RecyclerRate, Recycler)
                .join(Recycler, RecyclerRate.recycler_id == Recycler.id)
                .filter(
                    RecyclerRate.category_id == detected_cat.id,
                    Recycler.authorization_status == "verified",
                )
                .order_by(RecyclerRate.rate_per_kg.desc())
                .first()
            )
            calc_weight = weight or 1.0
            total_ref = round(calc_weight * ref_rate, 2)
            best_fac = best_rate_obj[1].facility_name if best_rate_obj else None
            best_rate = best_rate_obj[0].rate_per_kg if best_rate_obj else None

            localized_summary = _format_valuation_reply(
                lang,
                detected_cat.name,
                calc_weight,
                ref_rate,
                total_ref,
                best_fac,
                best_rate,
            )

            if lang != "en":
                llm_localized = MultilingualAssistant._llm_answer(
                    message,
                    lang,
                    localized_summary,
                )
                if llm_localized:
                    return {
                        "reply": llm_localized,
                        "language": lang,
                        "suggested_actions": [sug["lot"], sug["recyclers"], sug["prices"]],
                        "relevant_links": ["/create-lot", "/matching", "/prices"],
                    }

            return {
                "reply": localized_summary,
                "language": lang,
                "suggested_actions": [sug["lot"], sug["recyclers"], sug["prices"]],
                "relevant_links": ["/create-lot", "/matching", "/prices"],
            }

        # 3. General query via Gemini in target language, with structured localized fallback
        cats = db.query(MaterialCategory).all()
        ctx = ", ".join([f"{c.name}: ₹{c.base_reference_price}/kg" for c in cats])
        llm_reply = MultilingualAssistant._llm_answer(message, lang, ctx)
        if llm_reply:
            return {
                "reply": llm_reply,
                "language": lang,
                "suggested_actions": [sug["prices"], sug["lot"]],
                "relevant_links": ["/prices", "/create-lot"],
            }

        return {
            "reply": LOCALIZED_GREETING_FALLBACK.get(lang, LOCALIZED_GREETING_FALLBACK["en"]),
            "language": lang,
            "suggested_actions": [sug["prices"], sug["safety"], sug["recyclers"]],
            "relevant_links": ["/prices", "/safety", "/matching"],
        }


class AnalyticsAssistant:
    @staticmethod
    def answer_analytics_question(db: Session, query: str) -> dict[str, Any]:
        q = query.lower()

        if "highest" in q and (
            "volume" in q or "material" in q or "weight" in q or "scrap" in q
        ):
            top_cat = (
                db.query(
                    MaterialCategory.name,
                    func.sum(Lot.weight_kg).label("total_weight"),
                    func.count(Lot.id).label("lot_count"),
                )
                .join(Lot, MaterialCategory.id == Lot.category_id)
                .group_by(MaterialCategory.name)
                .order_by(func.sum(Lot.weight_kg).desc())
                .first()
            )
            if top_cat:
                name, total_weight, count = top_cat
                return {
                    "query": query,
                    "answer": (
                        f"**{name}** has the highest volume on EcoScrap AI with a total of "
                        f"**{total_weight:,.1f} kg** across **{count}** declared scrap lots."
                    ),
                    "data": {
                        "category": name,
                        "total_weight_kg": total_weight,
                        "lot_count": count,
                    },
                }

        if "top" in q and "recycler" in q:
            top_recyclers = (
                db.query(
                    Recycler.facility_name,
                    func.count(Transaction.id).label("completed_count"),
                    func.sum(Transaction.final_price).label("total_spent"),
                )
                .join(Transaction, Recycler.id == Transaction.recycler_id)
                .filter(Transaction.transaction_status == "completed")
                .group_by(Recycler.facility_name)
                .order_by(func.count(Transaction.id).desc())
                .limit(5)
                .all()
            )
            data_list = [
                {
                    "facility": r[0],
                    "completed_txns": r[1],
                    "total_payout_inr": round(r[2] or 0, 2),
                }
                for r in top_recyclers
            ]
            summary_lines = [
                f"{i + 1}. **{d['facility']}**: {d['completed_txns']} handovers (₹{d['total_payout_inr']:,.2f})"
                for i, d in enumerate(data_list)
            ]
            answer = "Top Recyclers by Completed Transactions:\n\n" + (
                "\n".join(summary_lines)
                if summary_lines
                else "No completed transactions recorded yet."
            )
            return {
                "query": query,
                "answer": answer,
                "data": data_list,
            }

        if "average" in q or "avg" in q or "buying price" in q or "rate" in q:
            cat = None
            if "pcb" in q or "circuit" in q:
                cat = (
                    db.query(MaterialCategory)
                    .filter(MaterialCategory.name.ilike("%circuit%"))
                    .first()
                )
            elif "copper" in q or "cable" in q:
                cat = (
                    db.query(MaterialCategory)
                    .filter(MaterialCategory.name.ilike("%copper%"))
                    .first()
                )
            elif "battery" in q:
                cat = (
                    db.query(MaterialCategory)
                    .filter(MaterialCategory.name.ilike("%battery%"))
                    .first()
                )

            if not cat:
                cat = db.query(MaterialCategory).first()

            if cat:
                avg_rate = (
                    db.query(func.avg(RecyclerRate.rate_per_kg))
                    .filter(RecyclerRate.category_id == cat.id)
                    .scalar()
                ) or cat.base_reference_price

                return {
                    "query": query,
                    "answer": (
                        f"The average active buying quotation for **{cat.name}** across all registered "
                        f"recycling facilities is **₹{avg_rate:.2f}/kg** (Reference benchmark: ₹{cat.base_reference_price:.2f}/kg)."
                    ),
                    "data": {
                        "category": cat.name,
                        "average_rate_per_kg": round(avg_rate, 2),
                        "reference_price": cat.base_reference_price,
                    },
                }

        if (
            "handed over" in q
            or "recycled" in q
            or "total weight" in q
            or "e-waste" in q
            or "week" in q
        ):
            total_weight = db.query(func.sum(Handover.confirmed_weight)).scalar() or 0.0
            total_txns = db.query(func.count(Handover.id)).scalar() or 0
            return {
                "query": query,
                "answer": (
                    f"Platform-wide, a total of **{total_weight:,.1f} kg** of certified e-waste has been "
                    f"officially handed over across **{total_txns}** verified weighbridge consignments."
                ),
                "data": {
                    "total_recycled_kg": total_weight,
                    "total_handover_records": total_txns,
                },
            }

        total_collectors = db.query(Lot.collector_id).distinct().count()
        total_lots = db.query(Lot).count()
        total_val = db.query(func.sum(Lot.estimated_value)).scalar() or 0.0
        return {
            "query": query,
            "answer": (
                f"EcoScrap AI currently tracks **{total_lots}** scrap lots valued at **₹{total_val:,.2f}** "
                f"from **{total_collectors}** active local collectors and aggregators."
            ),
            "data": {
                "total_lots": total_lots,
                "total_estimated_value": total_val,
                "collectors": total_collectors,
            },
        }
