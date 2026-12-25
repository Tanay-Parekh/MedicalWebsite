import type { SupportedLang } from "../i18n";

export type ClinicalPathway =
  | "CHEST_PAIN"
  | "ABDOMINAL_PAIN"
  | "RESPIRATORY"
  | "HEADACHE"
  | "GENERAL";

export type ClinicalSectionKey =
  | "chiefComplaint"
  | "hpi"
  | "pmh"
  | "psh"
  | "medications"
  | "allergies"
  | "familyHistory"
  | "personalHistory"
  | "ros";

export interface ExtractedFieldPatch {
  section: ClinicalSectionKey;
  fieldKey: string;
  label: string;
  value: string;
  status: "VERIFIED" | "NEEDS_REVIEW" | "NOT_PROVIDED" | "CLARIFICATION_NEEDED";
}

export interface InterviewStepDef {
  id: string;
  section: ClinicalSectionKey;
  fieldKey: string;
  label: string;
  question: Record<SupportedLang, string>;
  options: Record<SupportedLang, string[]>;
}

const SECTION_LABELS: Record<ClinicalSectionKey, string> = {
  chiefComplaint: "Chief Complaint",
  hpi: "History of Present Illness",
  pmh: "Past Medical History",
  psh: "Past Surgical History",
  medications: "Current Medications",
  allergies: "Drug & Food Allergies",
  familyHistory: "Family History",
  personalHistory: "Personal History",
  ros: "Review of Systems",
};

export function getSectionLabel(key: ClinicalSectionKey): string {
  return SECTION_LABELS[key];
}

export const ALL_SECTIONS: ClinicalSectionKey[] = [
  "chiefComplaint",
  "hpi",
  "pmh",
  "psh",
  "medications",
  "allergies",
  "familyHistory",
  "personalHistory",
  "ros",
];

export const INITIAL_GREETING: InterviewStepDef = {
  id: "chief_complaint",
  section: "chiefComplaint",
  fieldKey: "primary_complaint",
  label: "Chief Complaint",
  question: {
    en: "Hello! I am the CareBridge intake assistant. What is the main health problem bringing you to the hospital today?",
    hi: "नमस्ते! मैं केयरब्रिज सहायक हूँ। आज आप अस्पताल किस मुख्य स्वास्थ्य समस्या के लिए आए हैं?",
    gu: "નમસ્તે! હું કેરબ્રિજ સહાયક છું. આજે તમે કઈ મુખ્ય આરોગ્ય સમસ્યા માટે હોસ્પિટલ આવ્યા છો?",
  },
  options: {
    en: ["Chest pain", "Abdominal pain", "Cough & fever", "Headache / dizziness", "Routine follow-up"],
    hi: ["सीने में दर्द", "पेट में दर्द", "खांसी और बुखार", "सिरदर्द / चक्कर", "नियमित फॉलो-अप"],
    gu: ["છાતીમાં દુખાવો", "પેટમાં દુખાવો", "ઉધરસ અને તાવ", "માથાનો દુખાવો / ચક્કર", "નિયમિત ફોલો-અપ"],
  },
};

const COMMON_HISTORY_STEPS: InterviewStepDef[] = [
  {
    id: "pmh",
    section: "pmh",
    fieldKey: "chronic_conditions",
    label: "Past Medical History",
    question: {
      en: "Do you have any long-term medical conditions such as diabetes, high blood pressure, asthma, heart disease, or thyroid issues?",
      hi: "क्या आपको मधुमेह (शुगर), उच्च रक्तचाप (बीपी), दमा, हृदय रोग या थायरॉयड जैसी कोई पुरानी बीमारी है?",
      gu: "શું તમને ડાયાબિટીસ, હાઈ બ્લડ પ્રેશર, અસ્થમા, હૃદયરોગ કે થાઈરોઈડ જેવી કોઈ જૂની બીમારી છે?",
    },
    options: {
      en: ["No known conditions", "Diabetes", "High Blood Pressure", "Diabetes & BP", "Asthma / Thyroid"],
      hi: ["कोई पुरानी बीमारी नहीं", "मधुमेह (शुगर)", "हाई बीपी", "शुगर और बीपी दोनों", "दमा / थायरॉयड"],
      gu: ["કોઈ જૂની બીમારી નથી", "ડાયાબિટીસ", "હાઈ બીપી", "ડાયાબિટીસ અને બીપી", "અસ્થમા / થાઈરોઈડ"],
    },
  },
  {
    id: "psh",
    section: "psh",
    fieldKey: "past_surgeries",
    label: "Past Surgical History",
    question: {
      en: "Have you had any previous surgeries, hospitalizations, or major procedures?",
      hi: "क्या आपका पहले कभी कोई ऑपरेशन हुआ है या अस्पताल में भर्ती होना पड़ा है?",
      gu: "શું તમારું અગાઉ કોઈ ઓપરેશન થયું છે કે હોસ્પિટલમાં દાખલ થવું પડ્યું છે?",
    },
    options: {
      en: ["No previous surgeries", "Appendectomy", "Gallbladder surgery", "C-section", "Heart procedure / Stent"],
      hi: ["कोई ऑपरेशन नहीं", "अपेंडिक्स ऑपरेशन", "पित्ताशय ऑपरेशन", "सिजेरियन", "हृदय प्रक्रिया / स्टेंट"],
      gu: ["કોઈ ઓપરેશન નથી", "એપેન્ડિક્સ", "પિત્તાશય ઓપરેશન", "સિઝેરિયન", "હૃદય સ્ટેન્ટ"],
    },
  },
  {
    id: "medications",
    section: "medications",
    fieldKey: "current_medications",
    label: "Current Medications",
    question: {
      en: "Are you currently taking any regular prescription medicines, over-the-counter drugs, or herbal supplements?",
      hi: "क्या आप वर्तमान में कोई नियमित दवाइयाँ या घरेलू/हर्बल सप्लीमेंट ले रहे हैं?",
      gu: "શું તમે હાલમાં કોઈ નિયમિત દવાઓ અથવા હર્બલ સપ્લીમેન્ટ લો છો?",
    },
    options: {
      en: ["No regular medicines", "BP tablets", "Diabetes tablets", "Painkillers recently", "Will upload prescription"],
      hi: ["कोई नियमित दवा नहीं", "बीपी की दवा", "शुगर की दवा", "हाल में दर्द की दवा", "पर्ची अपलोड करूंगा"],
      gu: ["કોઈ નિયમિત દવા નથી", "બીપીની દવા", "ડાયાબિટીસની દવા", "દર્દની દવા", "પ્રિસ્ક્રિપ્શન અપલોડ કરીશ"],
    },
  },
  {
    id: "allergies",
    section: "allergies",
    fieldKey: "drug_food_allergies",
    label: "Allergies",
    question: {
      en: "Do you have any known allergies to medicines, foods, or dust? (Important for safe care.)",
      hi: "क्या आपको किसी दवा, भोजन या धूल से एलर्जी है?",
      gu: "શું તમને કોઈ દવા, ખોરાક અથવા ધૂળની એલર્જી છે?",
    },
    options: {
      en: ["No known allergies", "Penicillin / Antibiotics", "NSAIDs / Painkillers", "Food allergy", "Not sure"],
      hi: ["कोई एलर्जी नहीं", "पेनिसिलिन / एंटीबायोटिक", "दर्द निवारक दवा", "भोजन एलर्जी", "पता नहीं"],
      gu: ["કોઈ એલર્જી નથી", "પેનિસિલિન / એન્ટિબાયોટિક", "દર્દની દવા", "ખોરાકની એલર્જી", "ખબર નથી"],
    },
  },
  {
    id: "familyHistory",
    section: "familyHistory",
    fieldKey: "family_conditions",
    label: "Family History",
    question: {
      en: "Does anyone in your immediate family (parents or siblings) have diabetes, high BP, heart disease, or similar problems?",
      hi: "क्या आपके परिवार में किसी को मधुमेह, हाई बीपी, हृदय रोग या इसी तरह की समस्या है?",
      gu: "શું તમારા પરિવારમાં કોઈને ડાયાબિટીસ, હાઈ બીપી, હૃદયરોગ કે આવી કોઈ તકલીફ છે?",
    },
    options: {
      en: ["No major family history", "Diabetes in family", "Heart disease / BP", "Asthma / Allergies", "Not sure"],
      hi: ["कोई विशेष पारिवारिक इतिहास नहीं", "परिवार में शुगर", "हृदय रोग / बीपी", "दमा / एलर्जी", "पता नहीं"],
      gu: ["કોઈ ખાસ ઇતિહાસ નથી", "પરિવારમાં ડાયાબિટીસ", "હૃદયરોગ / બીપી", "અસ્થમા", "ખબર નથી"],
    },
  },
  {
    id: "personalHistory",
    section: "personalHistory",
    fieldKey: "lifestyle_habits",
    label: "Personal History",
    question: {
      en: "Briefly share your lifestyle habits: diet, sleep, tobacco/smoking, and alcohol use.",
      hi: "अपनी जीवनशैली के बारे में संक्षेप में बताएं: आहार, नींद, धूम्रपान/तंबाकू और शराब का सेवन।",
      gu: "તમારી જીવનશૈલી વિશે ટૂંકમાં જણાવો: ખોરાક, ઊંઘ, તમાકુ/ધૂમ્રપાન અને દારૂ.",
    },
    options: {
      en: ["Non-smoker, no alcohol, vegetarian", "Non-smoker, no alcohol, mixed diet", "Occasional smoking/tobacco", "Irregular sleep / high stress"],
      hi: ["धूम्रपान व शराब नहीं, शाकाहारी", "धूम्रपान व शराब नहीं, मिश्रित आहार", "कभी-कभी तंबाकू/धूम्रपान", "अनिद्रा / तनाव"],
      gu: ["વ્યસન નથી, શાકાહારી", "વ્યસન નથી, મિશ્ર આહાર", "ક્યારેક તમાકુ/ધૂમ્રપાન", "ઊંઘ ઓછી / તણાવ"],
    },
  },
  {
    id: "ros",
    section: "ros",
    fieldKey: "system_review",
    label: "Review of Systems",
    question: {
      en: "Are you experiencing any other symptoms such as fever, weight loss, dizziness, swelling in legs, or trouble sleeping?",
      hi: "क्या आपको बुखार, वजन घटना, चक्कर, पैरों में सूजन या कोई अन्य लक्षण महसूस हो रहा है?",
      gu: "શું તમને તાવ, વજન ઘટવું, ચક્કર, પગમાં સોજો કે અન્ય કોઈ લક્ષણો છે?",
    },
    options: {
      en: ["No other symptoms", "Mild fever / fatigue", "Dizziness / headache", "Poor appetite", "Swelling in ankles"],
      hi: ["कोई अन्य लक्षण नहीं", "हल्का बुखार / थकान", "चक्कर / सिरदर्द", "भूख कम लगना", "पैरों में सूजन"],
      gu: ["અન્ય કોઈ લક્ષણ નથી", "હળવો તાવ / થાક", "ચક્કર / માથાનો દુખાવો", "ભૂખ ઓછી", "પગમાં સોજો"],
    },
  },
];

// SOCRATES pathway for Chest Pain
const CHEST_PAIN_STEPS: InterviewStepDef[] = [
  {
    id: "cp_onset",
    section: "hpi",
    fieldKey: "onset",
    label: "Onset (SOCRATES)",
    question: {
      en: "I'm sorry you're having chest pain. When did it start, and did it come on suddenly or gradually?",
      hi: "सीने में दर्द कब शुरू हुआ, और क्या यह अचानक शुरू हुआ या धीरे-धीरे?",
      gu: "છાતીમાં દુખાવો ક્યારે શરૂ થયો, અને શું તે અચાનક થયો કે ધીમે ધીમે?",
    },
    options: {
      en: ["Sudden — less than 1 hour ago", "Today (few hours ago)", "Gradual over 2–3 days", "Comes and goes for weeks"],
      hi: ["अचानक — 1 घंटे से कम पहले", "आज (कुछ घंटे पहले)", "2-3 दिनों से धीरे-धीरे", "हफ्तों से आता-जाता है"],
      gu: ["અચાનક — 1 કલાકથી ઓછું", "આજે (થોડા કલાકો પહેલા)", "2-3 દિવસથી ધીમે ધીમે", "અઠવાડિયાથી આવે-જાય છે"],
    },
  },
  {
    id: "cp_site",
    section: "hpi",
    fieldKey: "location",
    label: "Site / Location (SOCRATES)",
    question: {
      en: "Where exactly do you feel the chest pain?",
      hi: "आपको सीने में दर्द ठीक कहाँ महसूस हो रहा है?",
      gu: "તમને છાતીમાં દુખાવો બરાબર ક્યાં થાય છે?",
    },
    options: {
      en: ["Center of chest", "Left side of chest", "Right side of chest", "Upper chest / epigastric"],
      hi: ["सीने के बीच में", "सीने के बाईं ओर", "सीने के दाईं ओर", "ऊपरी पेट / नीचे सीने में"],
      gu: ["છાતીની વચ્ચે", "છાતીની ડાબી બાજુ", "છાતીની જમણી બાજુ", "ઉપરના પેટ પાસે"],
    },
  },
  {
    id: "cp_character",
    section: "hpi",
    fieldKey: "character",
    label: "Character (SOCRATES)",
    question: {
      en: "How would you describe the pain? Is it tight/heavy, sharp, burning, or dull?",
      hi: "यह दर्द कैसा लगता है — भारीपन/दबाव, चुभने जैसा, जलन या हल्का दर्द?",
      gu: "આ દુખાવો કેવો લાગે છે — ભારેપણું/દબાણ, તીક્ષ્ણ, બળતરા કે ધીમો?",
    },
    options: {
      en: ["Heavy pressure / squeezing", "Sharp stabbing", "Burning sensation", "Dull ache"],
      hi: ["भारीपन / दबाव जैसा", "तेज चुभने जैसा", "जलन जैसा", "हल्का दर्द"],
      gu: ["ભારેપણું / દબાણ", "તીક્ષ્ણ દુખાવો", "બળતરા", "ધીમો દુખાવો"],
    },
  },
  {
    id: "cp_radiation",
    section: "hpi",
    fieldKey: "radiation",
    label: "Radiation (SOCRATES)",
    question: {
      en: "Does the pain spread (radiate) anywhere else, such as your left arm, back, neck, or jaw?",
      hi: "क्या यह दर्द आपके बाएं हाथ, पीठ, गर्दन या जबड़े तक फैलता है?",
      gu: "શું આ દુખાવો તમારા ડાબા હાથ, પીઠ, ગળા કે જડબામાં ફેલાય છે?",
    },
    options: {
      en: ["No, stays in chest", "Spreads to left arm", "Spreads to jaw / neck", "Spreads to back"],
      hi: ["नहीं, केवल सीने में", "बाएं हाथ में जाता है", "जबड़े / गर्दन में", "पीठ में जाता है"],
      gu: ["ના, માત્ર છાતીમાં", "ડાબા હાથમાં જાય છે", "જડબા / ગળામાં", "પીઠમાં જાય છે"],
    },
  },
  {
    id: "cp_associated",
    section: "hpi",
    fieldKey: "associated_symptoms",
    label: "Associated Symptoms (SOCRATES)",
    question: {
      en: "Along with the chest pain, are you having breathlessness, sweating, nausea, or dizziness?",
      hi: "क्या सीने में दर्द के साथ सांस फूलना, पसीना आना, जी मिचलाना या चक्कर आ रहे हैं?",
      gu: "શું દુખાવા સાથે શ્વાસ ચડવો, પરસેવો, ઉબકા કે ચક્કર આવે છે?",
    },
    options: {
      en: ["None of these", "Shortness of breath", "Sweating / cold sweat", "Nausea / dizziness"],
      hi: ["इनमें से कोई नहीं", "सांस लेने में तकलीफ", "पसीना आना", "जी मिचलाना / चक्कर"],
      gu: ["આમાંથી કંઈ નહીં", "શ્વાસ લેવામાં તકલીફ", "પરસેવો આવવો", "ઉબકા / ચક્કર"],
    },
  },
  {
    id: "cp_factors",
    section: "hpi",
    fieldKey: "aggravating_relieving",
    label: "Aggravating / Relieving & Duration",
    question: {
      en: "How long does each episode last, and what makes it worse or better?",
      hi: "दर्द कितनी देर रहता है, और किस चीज़ से बढ़ता या कम होता है?",
      gu: "દુખાવો કેટલો સમય રહે છે, અને શેનાથી વધે કે ઓછો થાય છે?",
    },
    options: {
      en: ["Worse on walking, better with rest", "Worse after meals, better with antacid", "Worse on deep breath", "Constant pain (over 20 mins)"],
      hi: ["चलने पर बढ़ता है, आराम से कम", "खाने के बाद बढ़ता है", "गहरी सांस लेने पर बढ़ता है", "लगातार 20 मिनट से अधिक"],
      gu: ["ચાલવાથી વધે, આરામથી ઓછો", "જમ્યા પછી વધે", "ઊંડા શ્વાસથી વધે", "સતત 20 મિનિટથી વધુ"],
    },
  },
  {
    id: "cp_severity",
    section: "hpi",
    fieldKey: "severity",
    label: "Severity (SOCRATES)",
    question: {
      en: "On a scale of 1 to 10 (10 being worst pain ever), how severe is the pain right now?",
      hi: "1 से 10 के पैमाने पर (10 सबसे तेज), अभी दर्द कितना गंभीर है?",
      gu: "1 થી 10 ના માપમાં (10 સૌથી વધુ), અત્યારે દુખાવો કેટલો છે?",
    },
    options: {
      en: ["Mild (1–3 / 10)", "Moderate (4–6 / 10)", "Severe (7–8 / 10)", "Extreme (9–10 / 10)"],
      hi: ["हल्का (1–3 / 10)", "मध्यम (4–6 / 10)", "तेज (7–8 / 10)", "अत्यधिक (9–10 / 10)"],
      gu: ["હળવો (1–3 / 10)", "મધ્યમ (4–6 / 10)", "તીવ્ર (7–8 / 10)", "અસહ્ય (9–10 / 10)"],
    },
  },
];

// Abdominal pain adaptive pathway
const ABDOMINAL_PAIN_STEPS: InterviewStepDef[] = [
  {
    id: "ap_site",
    section: "hpi",
    fieldKey: "location",
    label: "Location of Abdominal Pain",
    question: {
      en: "Which part of your abdomen (stomach) hurts the most?",
      hi: "आपके पेट के किस हिस्से में सबसे अधिक दर्द है?",
      gu: "તમારા પેટના કયા ભાગમાં સૌથી વધુ દુખાવો છે?",
    },
    options: {
      en: ["Upper center (epigastric)", "Upper right", "Lower right", "Lower left / pelvis", "All over / around navel"],
      hi: ["ऊपरी मध्य भाग", "ऊपरी दाहिना भाग", "निचला दाहिना भाग", "निचला बायां भाग", "नाभि के चारों ओर / पूरा पेट"],
      gu: ["ઉપર વચ્ચે (છાતી નીચે)", "ઉપર જમણી બાજુ", "નીચે જમણી બાજુ", "નીચે ડાબી બાજુ", "ડૂંટીની આસપાસ"],
    },
  },
  {
    id: "ap_onset_duration",
    section: "hpi",
    fieldKey: "onset_duration",
    label: "Onset & Duration",
    question: {
      en: "When did the pain begin, and has it been constant or coming in waves?",
      hi: "दर्द कब शुरू हुआ, और क्या यह लगातार है या रुक-रुक कर आता है?",
      gu: "દુખાવો ક્યારે શરૂ થયો, અને શું તે સતત રહે છે કે રહી-રહીને થાય છે?",
    },
    options: {
      en: ["Started today (constant)", "2–3 days (intermittent)", "Over 1 week (after meals)", "Over 1 month (recurrent)"],
      hi: ["आज शुरू हुआ (लगातार)", "2–3 दिनों से (रुक-रुक कर)", "1 सप्ताह से अधिक", "1 महीने से अधिक"],
      gu: ["આજે શરૂ થયો (સતત)", "2–3 દિવસથી", "1 અઠવાડિયાથી વધુ", "1 મહિનાથી વધુ"],
    },
  },
  {
    id: "ap_character_meals",
    section: "hpi",
    fieldKey: "character_and_triggers",
    label: "Character & Meal Relation",
    question: {
      en: "What does it feel like (burning, cramping, sharp), and how does eating affect it?",
      hi: "दर्द कैसा है (जलन, मरोड़, तेज), और खाना खाने से इस पर क्या असर होता है?",
      gu: "દુખાવો કેવો લાગે છે (બળતરા, ચૂંક, તીક્ષ્ણ), અને જમવાથી શું ફેર પડે છે?",
    },
    options: {
      en: ["Burning — worse after spicy/oily meals", "Cramping — better after passing stool", "Sharp — hurts when pressing/moving", "Dull ache — worse when empty stomach"],
      hi: ["जलन — तला/मसालेदार खाने से बढ़ती है", "मरोड़ — शौच के बाद आराम", "तेज — दबाने या हिलने पर दर्द", "खाली पेट बढ़ता है"],
      gu: ["બળતરા — તળેલા ખોરાકથી વધે", "ચૂંક — શૌચ પછી રાહત", "તીક્ષ્ણ — દબાવવાથી વધે", "ખાલી પેટે વધે"],
    },
  },
  {
    id: "ap_associated",
    section: "hpi",
    fieldKey: "associated_symptoms",
    label: "Associated GI / Urinary Symptoms",
    question: {
      en: "Are you experiencing nausea, vomiting, acidity, loose motions, constipation, fever, or burning urination?",
      hi: "क्या आपको जी मिचलाना, उल्टी, एसिडिटी, दस्त, कब्ज, बुखार या पेशाब में जलन है?",
      gu: "શું તમને ઉબકા, ઉલટી, એસિડિટી, ઝાડા, કબજિયાત, તાવ કે પેશાબમાં બળતરા છે?",
    },
    options: {
      en: ["Acidity / bloating only", "Nausea / vomiting", "Loose motions / fever", "Burning urination", "Constipation"],
      hi: ["केवल एसिडिटी / गैस", "जी मिचलाना / उल्टी", "दस्त / बुखार", "पेशाब में जलन", "कब्ज"],
      gu: ["ફક્ત એસિડિટી / ગેસ", "ઉબકા / ઉલટી", "ઝાડા / તાવ", "પેશાબમાં બળતરા", "કબજિયાત"],
    },
  },
  {
    id: "ap_severity",
    section: "hpi",
    fieldKey: "severity",
    label: "Pain Severity",
    question: {
      en: "How severe is your abdominal pain on a scale of 1 to 10?",
      hi: "1 से 10 के पैमाने पर पेट दर्द कितना तेज है?",
      gu: "1 થી 10 ના માપમાં પેટનો દુખાવો કેટલો છે?",
    },
    options: {
      en: ["Mild (1–3 / 10)", "Moderate (4–6 / 10)", "Severe (7–8 / 10)", "Extreme (9–10 / 10)"],
      hi: ["हल्का (1–3 / 10)", "मध्यम (4–6 / 10)", "तेज (7–8 / 10)", "अत्यधिक (9–10 / 10)"],
      gu: ["હળવો (1–3 / 10)", "મધ્યમ (4–6 / 10)", "તીવ્ર (7–8 / 10)", "અસહ્ય (9–10 / 10)"],
    },
  },
];

// Respiratory / Fever pathway
const RESPIRATORY_STEPS: InterviewStepDef[] = [
  {
    id: "resp_onset",
    section: "hpi",
    fieldKey: "onset_duration",
    label: "Onset & Duration",
    question: {
      en: "How many days have you had the cough or fever, and did it start suddenly?",
      hi: "आपको खांसी या बुखार कितने दिनों से है?",
      gu: "તમને ઉધરસ કે તાવ કેટલા દિવસથી છે?",
    },
    options: {
      en: ["1–2 days", "3–5 days", "1–2 weeks", "More than 2 weeks"],
      hi: ["1–2 दिन", "3–5 दिन", "1–2 सप्ताह", "2 सप्ताह से अधिक"],
      gu: ["1–2 દિવસ", "3–5 દિવસ", "1–2 અઠવાડિયા", "2 અઠવાડિયાથી વધુ"],
    },
  },
  {
    id: "resp_cough",
    section: "hpi",
    fieldKey: "cough_character",
    label: "Cough Type",
    question: {
      en: "Is your cough dry, or are you bringing up phlegm (sputum)?",
      hi: "क्या आपकी खांसी सूखी है या बलगम आ रहा है?",
      gu: "શું તમને સૂકી ઉધરસ છે કે કફ આવે છે?",
    },
    options: {
      en: ["Dry cough", "White / clear phlegm", "Yellow / green phlegm", "No cough, fever only"],
      hi: ["सूखी खांसी", "सफेद बलगम", "पीला / हरा बलगम", "खांसी नहीं, केवल बुखार"],
      gu: ["સૂકી ઉધરસ", "સફેદ કફ", "પીળો / લીલો કફ", "ઉધરસ નથી, ફક્ત તાવ"],
    },
  },
  {
    id: "resp_associated",
    section: "hpi",
    fieldKey: "associated_symptoms",
    label: "Associated Symptoms",
    question: {
      en: "Are you also having sore throat, body ache, chills, wheezing, or mild shortness of breath?",
      hi: "क्या आपको गले में खराश, बदन दर्द, ठंड लगना या घरघराहट भी है?",
      gu: "શું તમને ગળામાં દુખાવો, શરીરનો દુખાવો, ઠંડી કે શ્વાસમાં તકલીફ છે?",
    },
    options: {
      en: ["Sore throat & body ache", "Chills / high fever", "Wheezing / mild tightness", "Fatigue only"],
      hi: ["गले में खराश और बदन दर्द", "ठंड / तेज बुखार", "घरघराहट / हल्की जकड़न", "केवल थकान"],
      gu: ["ગળામાં ખરાશ / શરીર દુખાવો", "ઠંડી / તેજ તાવ", "શ્વાસમાં ઘરઘરાટી", "ફક્ત થાક"],
    },
  },
];

// Headache adaptive pathway
const HEADACHE_STEPS: InterviewStepDef[] = [
  {
    id: "ha_onset",
    section: "hpi",
    fieldKey: "onset_duration",
    label: "Onset & Duration (Headache)",
    question: {
      en: "When did your headache start, and did it build up gradually or come on suddenly?",
      hi: "सिरदर्द कब शुरू हुआ, और क्या यह अचानक शुरू हुआ या धीरे-धीरे बढ़ा?",
      gu: "માથાનો દુખાવો ક્યારે શરૂ થયો, અને શું તે અચાનક થયો કે ધીમે ધીમે?",
    },
    options: {
      en: ["Started today (gradual)", "Sudden severe onset (thunderclap)", "Comes and goes for days", "Chronic / weeks or months"],
      hi: ["आज शुरू हुआ (धीरे-धीरे)", "अचानक तेज सिरदर्द", "कई दिनों से आता-जाता है", "पुराना / हफ्तों या महीनों से"],
      gu: ["આજે શરૂ થયો (ધીમે ધીમે)", "અચાનક ખૂબ જ તીવ્ર", "થોડા દિવસથી આવે-જાય છે", "જૂનો / અઠવાડિયા કે મહિનાઓથી"],
    },
  },
  {
    id: "ha_location",
    section: "hpi",
    fieldKey: "location",
    label: "Location & Character (Headache)",
    question: {
      en: "Where do you feel the headache most, and does it throb, press like a tight band, or feel sharp?",
      hi: "सिरदर्द किस हिस्से में अधिक है, और यह कैसा लगता है (धड़कता हुआ, जकड़न जैसा या तेज)?",
      gu: "માથાનો દુખાવો કયા ભાગમાં વધુ છે, અને કેવો લાગે છે (ધબકતો, દબાણ જેવો કે તીક્ષ્ણ)?",
    },
    options: {
      en: ["One side (throbbing)", "Both sides / tight band", "Behind eyes / forehead", "Back of head / neck"],
      hi: ["एक तरफ (धड़कता दर्द)", "दोनों तरफ / जकड़न", "आँखों के पीछे / माथे पर", "सिर के पीछे / गर्दन"],
      gu: ["એક બાજુ (ધબકતો)", "બંને બાજુ / દબાણ", "આંખોની પાછળ / કપાળ", "માથાની પાછળ / ગરદન"],
    },
  },
  {
    id: "ha_associated",
    section: "hpi",
    fieldKey: "associated_symptoms",
    label: "Associated Symptoms (Headache)",
    question: {
      en: "Are you experiencing nausea, sensitivity to light/sound, blurred vision, fever, or neck stiffness?",
      hi: "क्या इसके साथ जी मिचलाना, रोशनी/आवाज़ से परेशानी, धुंधला दिखना, बुखार या गर्दन में अकड़न है?",
      gu: "શું તેની સાથે ઉબકા, પ્રકાશ/અવાજથી તકલીફ, ઝાંખું દેખાવું, તાવ કે ગરદનમાં જકડાટ છે?",
    },
    options: {
      en: ["No other symptoms", "Nausea / light sensitivity", "Fever / neck stiffness", "Blurred vision / dizziness"],
      hi: ["कोई अन्य लक्षण नहीं", "जी मिचलाना / रोशनी से परेशानी", "बुखार / गर्दन अकड़ना", "धुंधला दिखना / चक्कर"],
      gu: ["અન્ય લક્ષણ નથી", "ઉબકા / પ્રકાશથી તકલીફ", "તાવ / ગરદનમાં જકડાટ", "ઝાંખું દેખાવું / ચક્કર"],
    },
  },
  {
    id: "ha_triggers",
    section: "hpi",
    fieldKey: "triggers_and_severity",
    label: "Triggers & Severity",
    question: {
      en: "What seems to trigger or worsen it (stress, lack of sleep, screen time, skipping meals), and how severe is it (1–10)?",
      hi: "यह किस कारण बढ़ता है (तनाव, नींद की कमी, स्क्रीन, खाना छूटना), और दर्द कितना है (1–10)?",
      gu: "આ શેનાથી વધે છે (તણાવ, ઓછી ઊંઘ, સ્ક્રીન, ભૂખ્યા રહેવું), અને દુખાવો કેટલો છે (1–10)?",
    },
    options: {
      en: ["Mild (1–3 / 10) — screen/stress", "Moderate (4–6 / 10) — poor sleep", "Severe (7–8 / 10) — disrupts work", "Worst headache ever (9–10 / 10)"],
      hi: ["हल्का (1–3 / 10) — तनाव/स्क्रीन", "मध्यम (4–6 / 10) — कम नींद", "तेज (7–8 / 10) — काम में बाधा", "सबसे तेज सिरदर्द (9–10 / 10)"],
      gu: ["હળવો (1–3 / 10) — તણાવ/સ્ક્રીન", "મધ્યમ (4–6 / 10) — ઓછી ઊંઘ", "તીવ્ર (7–8 / 10) — કામમાં અડચણ", "અત્યાર સુધીનો સૌથી તીવ્ર (9–10 / 10)"],
    },
  },
];

// General pathway
const GENERAL_STEPS: InterviewStepDef[] = [
  {
    id: "gen_onset",
    section: "hpi",
    fieldKey: "onset_duration",
    label: "Onset & Duration",
    question: {
      en: "When did you first notice this problem, and how has it changed over time?",
      hi: "आपने यह समस्या सबसे पहले कब महसूस की, और समय के साथ इसमें क्या बदलाव आया?",
      gu: "તમને આ તકલીફ સૌપ્રથમ ક્યારે જણાઈ, અને સમય સાથે તેમાં શું ફેરફાર થયો?",
    },
    options: {
      en: ["Started today", "Few days ago (getting worse)", "Few weeks (stable)", "Routine check-up / no new issue"],
      hi: ["आज शुरू हुआ", "कुछ दिनों से (बढ़ रही है)", "कुछ हफ्तों से (स्थिर)", "नियमित जांच"],
      gu: ["આજે શરૂ થયું", "થોડા દિવસથી (વધી રહ્યું છે)", "થોડા અઠવાડિયાથી", "નિયમિત તપાસ"],
    },
  },
  {
    id: "gen_factors",
    section: "hpi",
    fieldKey: "associated_symptoms",
    label: "Severity & Triggers",
    question: {
      en: "How much is this affecting your daily routine, and what makes it better or worse?",
      hi: "यह आपकी दिनचर्या को कितना प्रभावित कर रहा है, और किस चीज़ से आराम मिलता है?",
      gu: "આ તમારા દૈનિક જીવનને કેટલી અસર કરે છે અને શેનાથી રાહત મળે છે?",
    },
    options: {
      en: ["Mild — manageable", "Moderate — interrupts work/sleep", "Severe — unable to do daily tasks", "No active discomfort"],
      hi: ["हल्का — संभाला जा सकता है", "मध्यम — काम/नींद में बाधा", "तेज — दैनिक कार्य में दिक्कत", "कोई सक्रिय परेशानी नहीं"],
      gu: ["હળવું — સહ્ય", "મધ્યમ — કામ/ઊંઘમાં અડચણ", "તીવ્ર — કામ કરવામાં મુશ્કેલી", "કોઈ તકલીફ નથી"],
    },
  },
];

export function detectPathway(text: string): ClinicalPathway {
  const lower = text.toLowerCase();
  if (
    lower.includes("chest") ||
    lower.includes("heart") ||
    lower.includes("सीने") ||
    lower.includes("छाती") ||
    lower.includes("છાતી")
  ) {
    return "CHEST_PAIN";
  }
  if (
    lower.includes("abdom") ||
    lower.includes("stomach") ||
    lower.includes("belly") ||
    lower.includes("acidity") ||
    lower.includes("gastric") ||
    lower.includes("पेट") ||
    lower.includes("પેટ")
  ) {
    return "ABDOMINAL_PAIN";
  }
  if (
    lower.includes("cough") ||
    lower.includes("fever") ||
    lower.includes("cold") ||
    lower.includes("breath") ||
    lower.includes("throat") ||
    lower.includes("खांसी") ||
    lower.includes("बुखार") ||
    lower.includes("ઉધરસ") ||
    lower.includes("તાવ")
  ) {
    return "RESPIRATORY";
  }
  if (
    lower.includes("headache") ||
    lower.includes("migraine") ||
    lower.includes("head pain") ||
    lower.includes("सिरदर्द") ||
    lower.includes("सिर में दर्द") ||
    lower.includes("માથાનો દુખાવો")
  ) {
    return "HEADACHE";
  }
  return "GENERAL";
}

export function getStepsForPathway(pathway: ClinicalPathway): InterviewStepDef[] {
  const specific =
    pathway === "CHEST_PAIN"
      ? CHEST_PAIN_STEPS
      : pathway === "ABDOMINAL_PAIN"
      ? ABDOMINAL_PAIN_STEPS
      : pathway === "RESPIRATORY"
      ? RESPIRATORY_STEPS
      : pathway === "HEADACHE"
      ? HEADACHE_STEPS
      : GENERAL_STEPS;
  return [INITIAL_GREETING, ...specific, ...COMMON_HISTORY_STEPS];
}

export function calculateCompleteness(fields: { section: string; value: string; status: string }[]): {
  score: number;
  completedSections: ClinicalSectionKey[];
  missingSections: ClinicalSectionKey[];
  clarificationSections: ClinicalSectionKey[];
} {
  const completedSet = new Set<ClinicalSectionKey>();
  const clarificationSet = new Set<ClinicalSectionKey>();

  for (const f of fields) {
    const sec = f.section as ClinicalSectionKey;
    if (!ALL_SECTIONS.includes(sec)) continue;
    if (f.status === "CLARIFICATION_NEEDED") {
      clarificationSet.add(sec);
    } else if (f.value && f.value.trim().length > 0 && f.status !== "NOT_PROVIDED") {
      completedSet.add(sec);
    }
  }

  const completedSections = ALL_SECTIONS.filter((s) => completedSet.has(s));
  const missingSections = ALL_SECTIONS.filter((s) => !completedSet.has(s));
  const clarificationSections = ALL_SECTIONS.filter((s) => clarificationSet.has(s));
  const score = Math.round((completedSections.length / ALL_SECTIONS.length) * 100);

  return { score, completedSections, missingSections, clarificationSections };
}

export function processDeterministicTurn(params: {
  pathway: ClinicalPathway;
  currentStepId: string;
  userAnswer: string;
  language: SupportedLang;
}): {
  assistantMessage: string;
  quickOptions: string[];
  detectedPathway: ClinicalPathway;
  nextStep: string;
  extractedFields: ExtractedFieldPatch[];
  isComplete: boolean;
} {
  const { language, userAnswer } = params;
  let activePathway = params.pathway;
  const extractedFields: ExtractedFieldPatch[] = [];

  // Step 0: detect adaptive pathway from Chief Complaint
  if (params.currentStepId === "chief_complaint") {
    activePathway = detectPathway(userAnswer);
  }

  const steps = getStepsForPathway(activePathway);
  const currentIdx = steps.findIndex((s) => s.id === params.currentStepId);
  const currentStep = currentIdx >= 0 ? steps[currentIdx] : steps[0];

  const isUnclear =
    userAnswer.trim().length < 2 ||
    ["?", "idk", "dont know", "don't know", "unsure"].includes(userAnswer.trim().toLowerCase());

  extractedFields.push({
    section: currentStep.section,
    fieldKey: currentStep.fieldKey,
    label: currentStep.label,
    value: userAnswer.trim(),
    status: isUnclear ? "CLARIFICATION_NEEDED" : "NEEDS_REVIEW",
  });

  const nextIdx = currentIdx >= 0 ? currentIdx + 1 : 1;
  if (nextIdx >= steps.length) {
    const doneMessages: Record<SupportedLang, string> = {
      en: "Thank you for completing your medical history interview. You can now upload any previous prescriptions or lab reports, or finish your check-in so your doctor can review the draft summary.",
      hi: "आपका स्वास्थ्य इतिहास साक्षात्कार पूरा करने के लिए धन्यवाद। अब आप पुरानी पर्ची या लैब रिपोर्ट अपलोड कर सकते हैं, या चेक-इन पूरा कर सकते हैं।",
      gu: "તમારો તબીબી ઇતિહાસ ઇન્ટરવ્યૂ પૂર્ણ કરવા બદલ આભાર. હવે તમે જૂના પ્રિસ્ક્રિપ્શન કે લેબ રિપોર્ટ્સ અપલોડ કરી શકો છો.",
    };
    return {
      assistantMessage: doneMessages[language],
      quickOptions: [],
      detectedPathway: activePathway,
      nextStep: "completed",
      extractedFields,
      isComplete: true,
    };
  }

  const nextDef = steps[nextIdx];
  const prefix =
    params.currentStepId === "chief_complaint" && activePathway === "CHEST_PAIN"
      ? language === "en"
        ? "Using the structured chest-pain (SOCRATES) checklist: "
        : language === "hi"
        ? "संरचित सीने में दर्द (SOCRATES) प्रश्नों के अनुसार: "
        : "સંરચિત છાતીના દુખાવા (SOCRATES) પ્રશ્નો મુજબ: "
      : params.currentStepId === "chief_complaint" && activePathway === "ABDOMINAL_PAIN"
      ? language === "en"
        ? "Got it — switching to the abdominal-pain pathway. "
        : language === "hi"
        ? "ठीक है — पेट दर्द के लिए विशेष प्रश्न पूछ रहे हैं। "
        : "બરાબર — પેટ દુખાવા માટે વિશેષ પ્રશ્નો પૂછી રહ્યા છીએ. "
      : params.currentStepId === "chief_complaint" && activePathway === "HEADACHE"
      ? language === "en"
        ? "Got it — switching to the headache assessment pathway. "
        : language === "hi"
        ? "ठीक है — सिरदर्द के लिए विशेष प्रश्न पूछ रहे हैं। "
        : "બરાબર — માથાના દુખાવા માટે વિશેષ પ્રશ્નો પૂછી રહ્યા છીએ. "
      : "";

  return {
    assistantMessage: `${prefix}${nextDef.question[language]}`,
    quickOptions: nextDef.options[language],
    detectedPathway: activePathway,
    nextStep: nextDef.id,
    extractedFields,
    isComplete: false,
  };
}
