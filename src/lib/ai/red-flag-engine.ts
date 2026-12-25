export interface RedFlagDetection {
  ruleCode: string;
  severity: "HIGH" | "CRITICAL";
  title: string;
  triggerSymptoms: string[];
  guidanceMessage: Record<"en" | "hi" | "gu", string>;
}

const CHEST_PAIN_TERMS = [
  "chest pain",
  "chest tightness",
  "chest pressure",
  "heaviness in chest",
  "pain in chest",
  "heart pain",
  "सीने में दर्द",
  "छाती में दर्द",
  "छाती में भारीपन",
  "છાતીમાં દુખાવો",
  "છાતીમાં ભારેપણું",
];

const BREATHLESSNESS_TERMS = [
  "breathless",
  "breathlessness",
  "shortness of breath",
  "difficulty breathing",
  "trouble breathing",
  "can't breathe",
  "cannot breathe",
  "gasping",
  "सांस लेने में तकलीफ",
  "सांस फूलना",
  "सांस नहीं",
  "શ્વાસ લેવામાં તકલીફ",
  "શ્વાસ ચડે",
];

const SEVERE_BREATH_TERMS = [
  "severe breathing",
  "severe shortness of breath",
  "can't breathe",
  "cannot breathe",
  "cannot speak",
  "gasping",
  "choking",
  "bluish lips",
  "blue lips",
  "बहुत सांस फूल",
  "सांस नहीं आ रही",
  "શ્વાસ બંધ",
];

const CARDIAC_RADIATION_TERMS = [
  "left arm",
  "jaw pain",
  "radiating to jaw",
  "radiating to arm",
  "sweating",
  "cold sweat",
  "diaphoresis",
  "पसीना",
  "बाएं हाथ",
  "ડાબા હાથ",
  "પરસેવો",
];

const STROKE_TERMS = [
  "facial drooping",
  "face drooping",
  "slurred speech",
  "speech difficulty",
  "cannot speak clearly",
  "trouble speaking",
  "weakness on one side",
  "arm weakness",
  "चेहरा टेढ़ा",
  "बोलने में दिक्कत",
  "મોઢું વાંકું",
  "બોલવામાં તકલીફ",
];

const GI_BLEED_TERMS = [
  "vomiting blood",
  "blood in vomit",
  "black stool",
  "black tarry stool",
  "melena",
  "coughing blood",
  "fainted",
  "loss of consciousness",
  "खून की उल्टी",
  "काला मल",
  "લોહીની ઉલટી",
];

const SEVERE_HEADACHE_TERMS = [
  "thunderclap",
  "worst headache ever",
  "sudden severe headache",
  "sudden severe onset",
  "सबसे तेज सिरदर्द",
  "સૌથી તીવ્ર",
];

const MENINGEAL_TERMS = [
  "neck stiffness",
  "stiff neck",
  "fever",
  "blurred vision",
  "गर्दन अकड़ना",
  "बुखार",
  "ગરદનમાં જકડાટ",
  "તાવ",
];

function findMatches(text: string, terms: string[]): string[] {
  const lower = text.toLowerCase();
  const hits: string[] = [];
  for (const t of terms) {
    if (lower.includes(t.toLowerCase())) {
      hits.push(t);
    }
  }
  return Array.from(new Set(hits));
}

/**
 * Clinician-reviewed deterministic red-flag escalation engine.
 * Note: This engine does NOT diagnose medical conditions; it identifies
 * high-risk symptom combinations requiring immediate human triage.
 */
export function evaluateRedFlags(conversationText: string): RedFlagDetection | null {
  const text = conversationText.toLowerCase();

  // Rule 1: Stroke FAST symptoms
  const strokeHits = findMatches(text, STROKE_TERMS);
  if (strokeHits.length > 0) {
    return {
      ruleCode: "RF_STROKE_FAST",
      severity: "CRITICAL",
      title: "Possible Neurological Emergency (Urgent Human Assessment Required)",
      triggerSymptoms: strokeHits,
      guidanceMessage: {
        en: "Facial drooping, speech difficulty, or sudden one-sided weakness requires immediate emergency evaluation. Please alert triage staff right away. This is not a diagnosis.",
        hi: "चेहरे का टेढ़ापन, बोलने में कठिनाई या शरीर के एक हिस्से में अचानक कमजोरी के लिए तुरंत डॉक्टर/ट्राइएज जांच आवश्यक है। यह निदान नहीं है।",
        gu: "મોઢું વાંકું થવું, બોલવામાં તકલીફ અથવા અચાનક નબળાઈ માટે તાત્કાલિક ડૉક્ટર/ટ્રાયજ તપાસ જરૂરી છે. આ નિદાન નથી.",
      },
    };
  }

  // Rule 2: Severe breathing difficulty
  const severeBreathHits = findMatches(text, SEVERE_BREATH_TERMS);
  if (severeBreathHits.length > 0) {
    return {
      ruleCode: "RF_SEVERE_RESP",
      severity: "CRITICAL",
      title: "Severe Breathing Difficulty Alert (Immediate Triage Required)",
      triggerSymptoms: severeBreathHits,
      guidanceMessage: {
        en: "Severe difficulty breathing requires immediate clinical assessment by emergency nursing/medical staff. Please stop the questionnaire and notify staff immediately.",
        hi: "सांस लेने में गंभीर कठिनाई के लिए तुरंत आपातकालीन चिकित्सा मूल्यांकन आवश्यक है। कृपया प्रश्नावली रोकें और स्टाफ को सूचित करें।",
        gu: "શ્વાસ લેવામાં ગંભીર તકલીફ માટે તાત્કાલિક તબીબી મૂલ્યાંકન જરૂરી છે. કૃપા કરીને સ્ટાફને તરત જાણ કરો.",
      },
    };
  }

  // Rule 3: Chest pain + breathlessness OR cardiac radiation/diaphoresis
  const chestHits = findMatches(text, CHEST_PAIN_TERMS);
  const breathHits = findMatches(text, BREATHLESSNESS_TERMS);
  const radHits = findMatches(text, CARDIAC_RADIATION_TERMS);

  if (chestHits.length > 0 && (breathHits.length > 0 || radHits.length > 0)) {
    const triggers = [...chestHits.slice(0, 1), ...breathHits.slice(0, 1), ...radHits.slice(0, 2)];
    return {
      ruleCode: "RF_CARDIAC_DYSPNEA",
      severity: "CRITICAL",
      title: "Chest Pain with Associated Red-Flag Symptoms (Immediate Assessment)",
      triggerSymptoms: triggers,
      guidanceMessage: {
        en: "Chest pain accompanied by breathlessness, sweating, or pain radiating to the left arm/jaw requires immediate human triage assessment. Interview paused. This is not an autonomous diagnosis.",
        hi: "सीने में दर्द के साथ सांस फूलना, पसीना आना या बाएं हाथ/जबड़े में दर्द के लिए तुरंत ट्राइएज जांच आवश्यक है। साक्षात्कार रोक दिया गया है।",
        gu: "છાતીમાં દુખાવા સાથે શ્વાસ ચડવો, પરસેવો થવો કે ડાબા હાથમાં દુખાવો હોય તો તાત્કાલિક ટ્રાયજ તપાસ જરૂરી છે. ઇન્ટરવ્યૂ રોકવામાં આવ્યો છે.",
      },
    };
  }

  // Rule 4: Potential GI bleed / syncope
  const bleedHits = findMatches(text, GI_BLEED_TERMS);
  if (bleedHits.length > 0) {
    return {
      ruleCode: "RF_GI_BLEED",
      severity: "HIGH",
      title: "Potential Bleeding or Fainting Alert (Urgent Triage Review)",
      triggerSymptoms: bleedHits,
      guidanceMessage: {
        en: "Vomiting blood, black stools, or sudden fainting requires urgent in-person evaluation by a nurse or doctor. This intake has been flagged for priority assessment.",
        hi: "खून की उल्टी, काला मल या बेहोशी के लिए तुरंत डॉक्टर/नर्स से जांच आवश्यक है। इस रोगी को प्राथमिकता मूल्यांकन के लिए चिह्नित किया गया है।",
        gu: "લોહીની ઉલટી, કાળા મળ અથવા બેભાન થવા પર તાત્કાલિક ડૉક્ટર/નર્સની તપાસ જરૂરી છે.",
      },
    };
  }

  // Rule 5: Severe / thunderclap headache with fever, neck stiffness, or vision change
  const haHits = findMatches(text, SEVERE_HEADACHE_TERMS);
  const menHits = findMatches(text, MENINGEAL_TERMS);
  if (haHits.length > 0 || (text.includes("headache") && text.includes("neck stiffness"))) {
    const triggers = Array.from(new Set([...haHits, ...menHits, ...(text.includes("headache") ? ["headache"] : [])]));
    return {
      ruleCode: "RF_HEADACHE_URGENT",
      severity: "HIGH",
      title: "Severe or Red-Flag Headache (Urgent Clinical Assessment)",
      triggerSymptoms: triggers,
      guidanceMessage: {
        en: "A sudden, worst-ever headache or headache with neck stiffness, fever, or vision changes needs urgent in-person evaluation by a doctor or nurse. Do not wait to finish this form.",
        hi: "अचानक बहुत तेज सिरदर्द या गर्दन अकड़न, बुखार व धुंधला दिखने के साथ सिरदर्द के लिए तुरंत डॉक्टर/नर्स की जांच आवश्यक है।",
        gu: "અચાનક ખૂબ જ તીવ્ર માથાનો દુખાવો અથવા ગરદન જકડાટ/તાવ સાથે દુખાવો હોય તો તરત જ ડૉક્ટરની તપાસ જરૂરી છે.",
      },
    };
  }

  return null;
}
