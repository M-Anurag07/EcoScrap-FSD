import { AppLang } from '../i18n/translations';
import { EXACT_TRANSLATIONS } from '../i18n/domDictionary';

interface RulebookResponse {
  reply: string;
  language: AppLang;
  suggested_actions: string[];
  relevant_links: string[];
  is_offline_rulebook: true;
}

const RATES_TABLE = [
  {
    keys: ['pcb', 'circuit', 'motherboard', 'बोर्ड', 'सर्किट', 'போர்டு', 'బోర్డు', 'ബോർഡ്', 'ಬೋರ್ಡ್', 'બોર્ડ'],
    name: 'Printed Circuit Boards (PCBs)',
    rate: 580,
    hazard: 'medium',
  },
  {
    keys: ['copper', 'cable', 'wire', 'तांबा', 'तांबे', 'तांब्याच्या', 'तार', 'वायर', 'केबल', 'தாமிரம்', 'கம்பி', 'రాగి', 'వైర్', 'ചെമ്പ്', 'കമ്പി', 'ತಾಮ್ರ', 'ವೈರ್', 'તાંબુ', 'વાયર'],
    name: 'Copper Cables',
    rate: 450,
    hazard: 'low',
  },
  {
    keys: ['battery', 'li-ion', 'lithium', 'बैटरी', 'बॅटरी', 'பேட்டரி', 'బ్యాటరీ', 'ബാറ്ററി', 'ಬ್ಯಾಟರಿ', 'બેટરી'],
    name: 'Lithium-ion Batteries',
    rate: 320,
    hazard: 'critical',
  },
  {
    keys: ['lcd', 'screen', 'panel', 'स्क्रीन', 'पॅनेल', 'திரை', 'స్క్రీన్', 'സ്ക്രീൻ', 'ಸ್ಕ್ರೀನ್', 'સ્ક્રીન'],
    name: 'LCD Panels',
    rate: 140,
    hazard: 'medium',
  },
  {
    keys: ['crt', 'monitor', 'tv', 'टीवी', 'टीव्ही', 'டிவி', 'టీవీ', 'ടിവി', 'ಟಿವಿ', 'ટીવી'],
    name: 'CRT Monitors and Televisions',
    rate: 65,
    hazard: 'high',
  },
  {
    keys: ['motor', 'मोटर', 'மோட்டார்', 'మోటార్', 'മോട്ടോർ', 'ಮೋಟಾರ್', 'મોટર'],
    name: 'Electric Motors',
    rate: 190,
    hazard: 'low',
  },
  {
    keys: ['magnet', 'hdd', 'चुंबक', 'காந்தம்', 'అయస్కాంతం', 'കാന്തം', 'ಆಯಸ್ಕಾಂತ', 'ચુંબક'],
    name: 'Magnet-bearing Assemblies',
    rate: 280,
    hazard: 'low',
  },
  {
    keys: ['plastic', 'प्लास्टिक', 'பிளாஸ்டிக்', 'ప్లాస్టిక్', 'പ്ലാസ്റ്റിക്', 'ಪ್ಲಾಸ್ಟಿಕ್', 'પ્લાસ્ટિક'],
    name: 'Mixed Electronic Plastics',
    rate: 45,
    hazard: 'medium',
  },
  {
    keys: ['cpu', 'ram', 'computer', 'कंप्यूटर', 'संगणक', 'கணினி', 'కంప్యూటర్', 'കമ്പ്യൂട്ടർ', 'ಕಂಪ್ಯೂಟರ್', 'કમ્પ્યુટર'],
    name: 'Computer Components',
    rate: 850,
    hazard: 'low',
  },
];

const SAFETY_REPLIES: Record<AppLang, string> = {
  en:
    `**CPCB E-Waste Safety Rulebook:**\n\n` +
    `• **Li-ion Batteries:** Insulate terminals with tape; store in dry sand-filled metal bins.\n` +
    `• **Cables & PCBs:** Zero open burning or acid leaching (strictly banned under E-Waste Rules 2022).\n` +
    `• **CRT Glass:** Never break vacuum tubes; contains lead oxide and toxic phosphor.`,
  hi:
    `**CPCB ई-कचरा सुरक्षा नियम:**\n\n` +
    `• **बैटरी:** टर्मिनलों पर बिजली का टेप लगाएं और सूखी रेत के डिब्बे में रखें। कभी न कुचलें।\n` +
    `• **तांबा तार / PCB:** खुले में आग लगाना या एसिड का उपयोग करना कानूनन अपराध है।\n` +
    `• **CRT मॉनिटर:** कांच न तोड़ें — इसमें जहरीला सीसा (Lead) होता है।`,
  mr:
    `**CPCB ई-कचरा सुरक्षा नियमावली:**\n\n` +
    `• **बॅटरी:** टर्मिनल्सना इन्सुलेशन टेप लावा आणि कोरड्या वाळूच्या डब्यात ठेवा.\n` +
    `• **तांब्याच्या केबल्स / PCB:** उघड्यावर जाळणे किंवा आम्ल वापरणे कायद्याने गुन्हा आहे.\n` +
    `• **CRT मॉनिटर:** काच फोडू नका — त्यात शिसे (Lead) आणि विषारी धूळ असते.`,
  ta:
    `**CPCB மின்-கழிவு பாதுகாப்பு விதிகள்:**\n\n` +
    `• **பேட்டரிகள்:** முனைகளில் இன்சுலேஷன் டேப் ஒட்டி உலர்ந்த மணல் தொட்டியில் வைக்கவும்.\n` +
    `• **கம்பிகள் / PCB:** திறந்தவெளியில் எரிப்பது அல்லது அமிலம் பயன்படுத்துவது சட்டப்படி குற்றம்.\n` +
    `• **CRT திரை:** கண்ணாடியை உடைக்க வேண்டாம் — இதில் நச்சு ஈயம் (Lead) உள்ளது.`,
  te:
    `**CPCB ఇ-వ్యర్థాల భద్రతా నియమాలు:**\n\n` +
    `• **బ్యాటరీలు:** టెర్మినల్స్‌కు టేప్ వేసి పొడి ఇసుక డబ్బాలో భద్రపరచండి.\n` +
    `• **కేబుల్స్ / PCB:** బహిరంగంగా కాల్చడం లేదా యాసిడ్ వాడటం చట్టరీత్యా నేరం.\n` +
    `• **CRT మానిటర్లు:** గాజును పగలగొట్టవద్దు — ఇందులో విషపూరిత సీసం (Lead) ఉంటుంది.`,
  ml:
    `**CPCB ഇ-മാലിന്യ സുരക്ഷാ നിയമങ്ങൾ:**\n\n` +
    `• **ബാറ്ററികൾ:** ടെർമിനലുകളിൽ ടേപ്പ് ഒട്ടിച്ച് ഉണങ്ങിയ മണൽ നിറച്ച പാത്രത്തിൽ സൂക്ഷിക്കുക.\n` +
    `• **കേബിളുകൾ / PCB:** തുറസ്സായ സ്ഥലത്ത് കത്തിക്കുന്നതും ആസിഡ് ഉപയോഗിക്കുന്നതും നിയമവിരുദ്ധമാണ്.\n` +
    `• **CRT മോണിറ്ററുകൾ:** ഗ്ലാസ് പൊട്ടിക്കരുത് — ഇതിൽ വിഷാംശമുള്ള ലെഡ് അടങ്ങിയിട്ടുണ്ട്.`,
  kn:
    `**CPCB ಇ-ತ್ಯಾಜ್ಯ ಸುರಕ್ಷತಾ ನಿಯಮಗಳು:**\n\n` +
    `• **ಬ್ಯಾಟರಿಗಳು:** ಟರ್ಮಿನಲ್‌ಗಳಿಗೆ ಟೇಪ್ ಹಚ್ಚಿ ಒಣ ಮರಳಿನ ಡಬ್ಬಿಯಲ್ಲಿ ಇರಿಸಿ.\n` +
    `• **ಕೇಬಲ್‌ಗಳು / PCB:** ತೆರೆದ ಜಾಗದಲ್ಲಿ ಸುಡುವುದು ಅಥವಾ ಆಸಿಡ್ ಬಳಸುವುದು ಕಾನೂನುಬಾಹಿರ.\n` +
    `• **CRT ಮಾನಿಟರ್‌ಗಳು:** ಗಾಜನ್ನು ಒಡೆಯಬೇಡಿ — ಇದರಲ್ಲಿ ವಿಷಕಾರಿ ಸೀಸ (Lead) ಇರುತ್ತದೆ.`,
  gu:
    `**CPCB ઇ-કચરા સુરક્ષા નિયમો:**\n\n` +
    `• **બેટરી:** ટર્મિનલ્સ પર ઇન્સ્યુલેશન ટેપ લગાવો અને સૂકી રેતીના ડબ્બામાં રાખો.\n` +
    `• **કેબલ્સ / PCB:** ખુલ્લામાં બાળવું કે એસિડનો ઉપયોગ કરવો કાયદેસર ગુનો છે.\n` +
    `• **CRT મોનિટર:** કાચ તોડશો નહીં — તેમાં ઝેરી સીસું (Lead) હોય છે.`,
};

const QUICK_SUMMARY: Record<AppLang, string> = {
  en: `**EcoScrap AI Quick Rates:** PCBs ₹580/kg • Copper ₹450/kg • Batteries ₹320/kg. Ask with weight, e.g. *"10kg copper cables"*.`,
  hi: `**EcoScrap AI मानक दरें:** PCB ₹580/किलो • तांबा ₹450/किलो • बैटरी ₹320/किलो। वजन लिखकर पूछें, जैसे *"5 किलो PCB"*।`,
  mr: `**EcoScrap AI प्रमाणित दर:** PCB ₹580/किलो • तांबे ₹450/किलो • बॅटरी ₹320/किलो. वजन टाकून विचारा, उदा. *"5 किलो PCB"*.`,
  ta: `**EcoScrap AI நிலையான விலைகள்:** PCB ₹580/கிலோ • தாமிரம் ₹450/கிலோ • பேட்டரி ₹320/கிலோ. எடையுடன் கேளுங்கள், எ.கா. *"5 கிலோ PCB"*.`,
  te: `**EcoScrap AI ప్రామాణిక ధరలు:** PCB ₹580/కిలో • రాగి ₹450/కిలో • బ్యాటరీ ₹320/కిలో. బరువుతో అడగండి, ఉదా. *"5 కిలోల PCB"*.`,
  ml: `**EcoScrap AI അടിസ്ഥാന നിരക്കുകൾ:** PCB ₹580/കിലോ • ചെമ്പ് ₹450/കിലോ • ബാറ്ററി ₹320/കിലോ. ഭാരം ചേർത്ത് ചോദിക്കുക, ഉദാ. *"5 കിലോ PCB"*.`,
  kn: `**EcoScrap AI ಪ್ರಮಾಣಿತ ದರಗಳು:** PCB ₹580/ಕೆಜಿ • ತಾಮ್ರ ₹450/ಕೆಜಿ • ಬ್ಯಾಟರಿ ₹320/ಕೆಜಿ. ತೂಕದೊಂದಿಗೆ ಕೇಳಿ, ಉದಾ. *"5 ಕೆಜಿ PCB"*.`,
  gu: `**EcoScrap AI પ્રમાણિત ભાવ:** PCB ₹580/કિલો • તાંબુ ₹450/કિલો • બેટરી ₹320/કિલો. વજન સાથે પૂછો, દા.ત. *"5 કિલો PCB"*.`,
};

const ACTION_LABELS: Record<AppLang, { safety: string; lot: string; recyclers: string; prices: string }> = {
  en: { safety: 'View Safety Directory', lot: 'Create Scrap Lot', recyclers: 'Find Recyclers', prices: 'View Price Board' },
  hi: { safety: 'सुरक्षा नियम देखें', lot: 'स्क्रैप लॉट बनाएं', recyclers: 'रीसायकलर खोजें', prices: 'भाव बोर्ड देखें' },
  mr: { safety: 'सुरक्षा नियम पहा', lot: 'स्क्रॅप लॉट तयार करा', recyclers: 'रिसायकलर शोधा', prices: 'दर फलक पहा' },
  ta: { safety: 'பாதுகாப்பு விதிகள்', lot: 'ஸ்கிராப் லாட் உருவாக்கு', recyclers: 'மறுசுழற்சியாளர்களைக் கண்டறி', prices: 'விலை பலகை' },
  te: { safety: 'భద్రతా నియమాలు', lot: 'స్క్రాప్ లాట్ సృష్టించు', recyclers: 'రీసైక్లర్లను కనుగొనండి', prices: 'ధరల పట్టిక' },
  ml: { safety: 'സുരക്ഷാ നിയമങ്ങൾ', lot: 'സ്ക്രാപ്പ് ലോട്ട് നിർമ്മിക്കുക', recyclers: 'റീസൈക്ലർമാരെ കണ്ടെത്തുക', prices: 'വിലവിവരപ്പട്ടിക' },
  kn: { safety: 'ಸುರಕ್ಷತಾ ನಿಯಮಗಳು', lot: 'ಸ್ಕ್ರ್ಯಾಪ್ ಲಾಟ್ ರಚಿಸಿ', recyclers: 'ರೀಸೈಕ್ಲರ್‌ಗಳನ್ನು ಹುಡುಕಿ', prices: 'ದರ ಪಟ್ಟಿ' },
  gu: { safety: 'સુરક્ષા નિયમો જુઓ', lot: 'સ્ક્રેપ લોટ બનાવો', recyclers: 'રિસાયકલર્સ શોધો', prices: 'ભાવ બોર્ડ જુઓ' },
};

export function queryLocalRulebook(message: string, lang: AppLang): RulebookResponse {
  const msg = message.toLowerCase();
  const weightMatch = msg.match(
    /(\d+(?:\.\d+)?)\s*(?:kg|kilo|किलो|किलोग्राम|किग्रॅ|கிலோ|కిలో|కిలోల|കിലോ|ಕೆಜಿ|કિલો)/
  );
  const weight = weightMatch ? parseFloat(weightMatch[1]) : 1;

  const isSafety = [
    'safety', 'safe', 'handle', 'hazard', 'burn', 'acid', 'fire',
    'सुरक्षित', 'संभालें', 'धोका', 'काळजी', 'हाताळावी',
    'பாதுகாப்பு', 'భద్రత', 'സുരക്ഷ', 'ಸುರಕ್ಷತೆ', 'સુરક્ષા',
  ].some((w) => msg.includes(w));

  const matched = RATES_TABLE.find((item) => item.keys.some((k) => msg.includes(k)));
  const actions = ACTION_LABELS[lang] || ACTION_LABELS.en;

  if (isSafety) {
    return {
      reply: SAFETY_REPLIES[lang] || SAFETY_REPLIES.en,
      language: lang,
      suggested_actions: [actions.safety, actions.lot],
      relevant_links: ['/safety', '/create-lot'],
      is_offline_rulebook: true,
    };
  }

  if (matched) {
    const total = (matched.rate * weight).toLocaleString('en-IN');
    const localName =
      lang === 'en' ? matched.name : EXACT_TRANSLATIONS[matched.name]?.[lang] || matched.name;
    const localHazard =
      lang === 'en' ? matched.hazard.toUpperCase() : EXACT_TRANSLATIONS[matched.hazard]?.[lang] || matched.hazard;

    const formatted: Record<AppLang, string> = {
      en: `**${localName}**\n• Reference Rate: **₹${matched.rate}/kg**\n• Estimated Value (${weight} kg): **₹${total}**\n• Hazard Level: ${localHazard}`,
      hi: `**${localName}**\n• संदर्भ दर: **₹${matched.rate}/किलो**\n• अनुमानित मूल्य (${weight} किलो): **₹${total}**\n• जोखिम स्तर: ${localHazard}`,
      mr: `**${localName}**\n• संदर्भ दर: **₹${matched.rate}/किलो**\n• अंदाजे किंमत (${weight} किलो): **₹${total}**\n• धोका पातळी: ${localHazard}`,
      ta: `**${localName}**\n• அடிப்படை விலை: **₹${matched.rate}/கிலோ**\n• மதிப்பிடப்பட்ட தொகை (${weight} கிலோ): **₹${total}**\n• அபாய நிலை: ${localHazard}`,
      te: `**${localName}**\n• ప్రామాణిక ధర: **₹${matched.rate}/కిలో**\n• అంచనా విలువ (${weight} కిలోలు): **₹${total}**\n• ప్రమాద స్థాయి: ${localHazard}`,
      ml: `**${localName}**\n• അടിസ്ഥാന നിരക്ക്: **₹${matched.rate}/കിലോ**\n• ഏകദേശ മൂല്യം (${weight} കിലോ): **₹${total}**\n• അപകട നില: ${localHazard}`,
      kn: `**${localName}**\n• ಪ್ರಮಾಣಿತ ದರ: **₹${matched.rate}/ಕೆಜಿ**\n• ಅಂದಾಜು ಮೌಲ್ಯ (${weight} ಕೆಜಿ): **₹${total}**\n• ಅಪಾಯದ ಮಟ್ಟ: ${localHazard}`,
      gu: `**${localName}**\n• પ્રમાણિત ભાવ: **₹${matched.rate}/કિલો**\n• અંદાજિત કિંમત (${weight} કિલો): **₹${total}**\n• જોખમ સ્તર: ${localHazard}`,
    };

    return {
      reply: formatted[lang] || formatted.en,
      language: lang,
      suggested_actions: [actions.lot, actions.recyclers],
      relevant_links: ['/create-lot', '/matching'],
      is_offline_rulebook: true,
    };
  }

  return {
    reply: QUICK_SUMMARY[lang] || QUICK_SUMMARY.en,
    language: lang,
    suggested_actions: [actions.prices, actions.safety, actions.recyclers],
    relevant_links: ['/prices', '/safety', '/matching'],
    is_offline_rulebook: true,
  };
}
