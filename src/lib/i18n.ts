export type SupportedLang = "en" | "hi" | "gu";

export const SPEECH_LANG_MAP: Record<SupportedLang, string> = {
  en: "en-IN",
  hi: "hi-IN",
  gu: "gu-IN",
};

export const LANGUAGE_LABELS: Record<SupportedLang, { native: string; english: string; desc: string }> = {
  en: { native: "English", english: "English", desc: "Continue in English" },
  hi: { native: "हिन्दी", english: "Hindi", desc: "हिन्दी में जारी रखें" },
  gu: { native: "ગુજરાતી", english: "Gujarati", desc: "ગુજરાતીમાં આગળ વધો" },
};

export const UI_COPY: Record<
  SupportedLang,
  {
    kioskTitle: string;
    stepLabel: string;
    step1Title: string;
    step1Subtitle: string;
    step2Title: string;
    step2Subtitle: string;
    step3Title: string;
    step3Subtitle: string;
    step4Title: string;
    step4Subtitle: string;
    fullName: string;
    age: string;
    dob: string;
    gender: string;
    male: string;
    female: string;
    other: string;
    mobile: string;
    abhaLabel: string;
    abhaHint: string;
    patientType: string;
    newPatient: string;
    existingPatient: string;
    next: string;
    back: string;
    edit: string;
    acceptConsent: string;
    declineConsent: string;
    listenAudio: string;
    stopAudio: string;
    consentItems: {
      dataCollection: string;
      purposeProcessing: string;
      historyRecording: string;
      documentProcessing: string;
      hospitalSharing: string;
    };
    consentAudioText: string;
    consentIntro: string;
    declinedTitle: string;
    declinedBody: string;
    startAllopathic: string;
    startAyush: string;
    uploadDocsLater: string;
    interviewTitle: string;
    typePlaceholder: string;
    send: string;
    speak: string;
    listening: string;
    repeatQuestion: string;
    changeLanguage: string;
    completenessTitle: string;
    proceedToDocuments: string;
    finishIntake: string;
    emergencyTitle: string;
    emergencyNotice: string;
    emergencyFooter: string;
    callStaffHelp: string;
  }
> = {
  en: {
    kioskTitle: "Patient Self Check-In Kiosk",
    stepLabel: "Step",
    step1Title: "Patient Identification",
    step1Subtitle: "Enter basic details to begin your consultation intake. No Aadhaar required.",
    step2Title: "Select Preferred Language",
    step2Subtitle: "Choose the language you are most comfortable reading and speaking.",
    step3Title: "Informed Consent",
    step3Subtitle: "Please review how your health information is collected and used for your visit.",
    step4Title: "Confirm Your Details",
    step4Subtitle: "Verify your information before starting the guided medical history intake.",
    fullName: "Full Name",
    age: "Age (Years)",
    dob: "Date of Birth (Optional)",
    gender: "Gender",
    male: "Male",
    female: "Female",
    other: "Other",
    mobile: "Mobile Number (Demo)",
    abhaLabel: "ABHA Health ID (Optional — Demo Only)",
    abhaHint: "Leave blank if you do not have one. Demo mode does not verify live ABHA.",
    patientType: "Visit Type",
    newPatient: "New Patient",
    existingPatient: "Existing Patient",
    next: "Continue",
    back: "Back",
    edit: "Edit Details",
    acceptConsent: "I Accept & Continue",
    declineConsent: "Decline",
    listenAudio: "Play Audio Explanation",
    stopAudio: "Stop Audio",
    consentIntro:
      "CareBridge helps record your symptoms and past reports so your doctor can spend more time listening to you. This tool does NOT diagnose or prescribe medicines.",
    consentItems: {
      dataCollection: "I understand my basic details, symptoms, and uploaded reports are collected for this demonstration visit.",
      purposeProcessing: "I understand this information is processed solely to prepare a structured draft summary for my treating doctor.",
      historyRecording: "I consent to recording my typed or spoken answers during this intake interview.",
      documentProcessing: "I consent to digital text extraction from any prescriptions or lab reports I choose to upload.",
      hospitalSharing: "I consent to sharing this draft summary with the assigned doctor and triage staff in this hospital.",
    },
    consentAudioText:
      "Welcome to CareBridge. We will ask a few questions about how you are feeling and organize your answers for your doctor. This system does not diagnose or prescribe medicines. Your information is shared only with your treating team. Press Accept to continue or Decline to speak directly with the reception desk.",
    declinedTitle: "Consent Not Given",
    declinedBody:
      "No medical interview data has been recorded. Please proceed directly to the hospital reception desk for in-person registration.",
    startAllopathic: "Start AI History Intake",
    startAyush: "Start AYUSH Assessment",
    uploadDocsLater: "You can upload previous prescriptions and lab reports right after the interview.",
    interviewTitle: "Guided Medical History Interview",
    typePlaceholder: "Type your answer or tap an option above...",
    send: "Send",
    speak: "Speak Answer",
    listening: "Listening...",
    repeatQuestion: "Hear Question",
    changeLanguage: "Language",
    completenessTitle: "Clinical Completeness",
    proceedToDocuments: "Upload Previous Reports",
    finishIntake: "Complete Check-In",
    emergencyTitle: "Immediate Medical Attention Required",
    emergencyNotice:
      "Your responses include symptoms that may need urgent evaluation by a doctor or nurse right now. This interview has been paused and triage staff have been notified.",
    emergencyFooter:
      "CareBridge is NOT a substitute for emergency medical care. Please remain seated or alert the nearest hospital staff immediately.",
    callStaffHelp: "Staff Alerted — Priority Triage",
  },
  hi: {
    kioskTitle: "रोगी स्वयं चेक-इन कियोस्क",
    stepLabel: "चरण",
    step1Title: "रोगी पहचान",
    step1Subtitle: "परामर्श शुरू करने के लिए अपनी बुनियादी जानकारी दर्ज करें। आधार आवश्यक नहीं है।",
    step2Title: "पसंदीदा भाषा चुनें",
    step2Subtitle: "वह भाषा चुनें जिसे आप सबसे आराम से पढ़ और बोल सकते हैं।",
    step3Title: "सूचित सहमति (Consent)",
    step3Subtitle: "कृपया समझें कि आपकी स्वास्थ्य जानकारी कैसे एकत्र और उपयोग की जाएगी।",
    step4Title: "अपनी जानकारी की पुष्टि करें",
    step4Subtitle: "स्वास्थ्य इतिहास साक्षात्कार शुरू करने से पहले विवरण जांच लें।",
    fullName: "पूरा नाम",
    age: "आयु (वर्ष)",
    dob: "जन्म तिथि (वैकल्पिक)",
    gender: "लिंग",
    male: "पुरुष",
    female: "महिला",
    other: "अन्य",
    mobile: "मोबाइल नंबर (डेमो)",
    abhaLabel: "ABHA हेल्थ आईडी (वैकल्पिक — केवल डेमो)",
    abhaHint: "यदि उपलब्ध नहीं है तो खाली छोड़ दें। डेमो मोड में लाइव सत्यापन नहीं होता।",
    patientType: "विज़िट प्रकार",
    newPatient: "नया रोगी",
    existingPatient: "पुराना रोगी",
    next: "आगे बढ़ें",
    back: "पीछे",
    edit: "विवरण बदलें",
    acceptConsent: "मैं सहमत हूँ, आगे बढ़ें",
    declineConsent: "अस्वीकार करें",
    listenAudio: "ऑडियो में सुनें",
    stopAudio: "ऑडियो रोकें",
    consentIntro:
      "केयरब्रिज आपके लक्षणों और पुरानी रिपोर्टों को व्यवस्थित करता है ताकि डॉक्टर आपको बेहतर समय दे सकें। यह प्रणाली स्वयं निदान या दवा तय नहीं करती।",
    consentItems: {
      dataCollection: "मैं समझता/समझती हूँ कि इस डेमो विज़िट के लिए मेरा विवरण, लक्षण और रिपोर्ट एकत्र किए जाएंगे।",
      purposeProcessing: "मेरी जानकारी का उपयोग केवल डॉक्टर के लिए संरचित ड्राफ्ट सारांश बनाने हेतु किया जाएगा।",
      historyRecording: "मैं इस साक्षात्कार के दौरान अपने लिखित या बोले गए उत्तर दर्ज करने की सहमति देता/देती हूँ।",
      documentProcessing: "मैं अपलोड की गई पर्ची और लैब रिपोर्ट से टेक्स्ट निकालने की सहमति देता/देती हूँ।",
      hospitalSharing: "मैं इस सारांश को अस्पताल के डॉक्टर और ट्राइएज स्टाफ के साथ साझा करने की सहमति देता/देती हूँ।",
    },
    consentAudioText:
      "केयरब्रिज में आपका स्वागत है। हम आपके लक्षणों के बारे में कुछ प्रश्न पूछेंगे और उन्हें डॉक्टर के लिए तैयार करेंगे। यह प्रणाली बीमारी का निदान नहीं करती। कृपया आगे बढ़ने के लिए सहमत दबाएँ।",
    declinedTitle: "सहमति नहीं दी गई",
    declinedBody:
      "कोई भी मेडिकल साक्षात्कार डेटा सहेजा नहीं गया है। कृपया सीधे रिसेप्शन डेस्क पर संपर्क करें।",
    startAllopathic: "AI स्वास्थ्य इतिहास शुरू करें",
    startAyush: "आयुष मूल्यांकन शुरू करें",
    uploadDocsLater: "साक्षात्कार के बाद आप पुरानी पर्ची और लैब रिपोर्ट अपलोड कर सकते हैं।",
    interviewTitle: "मार्गदर्शित स्वास्थ्य इतिहास साक्षात्कार",
    typePlaceholder: "अपना उत्तर लिखें या ऊपर से विकल्प चुनें...",
    send: "भेजें",
    speak: "बोलकर बताएं",
    listening: "सुन रहे हैं...",
    repeatQuestion: "प्रश्न सुनें",
    changeLanguage: "भाषा",
    completenessTitle: "जानकारी पूर्णता",
    proceedToDocuments: "पुरानी रिपोर्ट अपलोड करें",
    finishIntake: "चेक-इन पूरा करें",
    emergencyTitle: "तुरंत चिकित्सकीय सहायता आवश्यक है",
    emergencyNotice:
      "आपके उत्तरों में ऐसे लक्षण हैं जिनकी तुरंत डॉक्टर या नर्स द्वारा जांच आवश्यक हो सकती है। यह साक्षात्कार रोक दिया गया है और स्टाफ को सूचित कर दिया गया है।",
    emergencyFooter:
      "केयरब्रिज आपातकालीन चिकित्सा सेवा का विकल्प नहीं है। कृपया तुरंत नजदीकी अस्पताल स्टाफ से संपर्क करें।",
    callStaffHelp: "स्टाफ को सूचित किया गया — तत्काल ट्राइएज",
  },
  gu: {
    kioskTitle: "દર્દી સ્વ-ચેક-ઇન કિયોસ્ક",
    stepLabel: "પગલું",
    step1Title: "દર્દીની ઓળખ",
    step1Subtitle: "તમારી મુલાકાત શરૂ કરવા માટે મૂળભૂત વિગતો દાખલ કરો. આધાર જરૂરી નથી.",
    step2Title: "પસંદગીની ભાષા પસંદ કરો",
    step2Subtitle: "તમે જે ભાષા સરળતાથી વાંચી અને બોલી શકો તે પસંદ કરો.",
    step3Title: "જાણકારી સાથે સંમતિ (Consent)",
    step3Subtitle: "તમારી આરોગ્ય માહિતી કેવી રીતે લેવામાં અને વાપરવામાં આવે છે તે સમજો.",
    step4Title: "તમારી વિગતોની પુષ્ટિ કરો",
    step4Subtitle: "તબીબી ઇતિહાસ શરૂ કરતા પહેલા વિગતો ચકાસી લો.",
    fullName: "પૂરું નામ",
    age: "ઉંમર (વર્ષ)",
    dob: "જન્મ તારીખ (વૈકલ્પિક)",
    gender: "જાતિ",
    male: "પુરુષ",
    female: "સ્ત્રી",
    other: "અન્ય",
    mobile: "મોબાઇલ નંબર (ડેમો)",
    abhaLabel: "ABHA હેલ્થ ID (વૈકલ્પિક — ફક્ત ડેમો)",
    abhaHint: "જો ઉપલબ્ધ ન હોય તો ખાલી રાખો. ડેમો મોડમાં લાઇવ ચકાસણી થતી નથી.",
    patientType: "મુલાકાતનો પ્રકાર",
    newPatient: "નવો દર્દી",
    existingPatient: "જૂનો દર્દી",
    next: "આગળ વધો",
    back: "પાછળ",
    edit: "વિગતો સુધારો",
    acceptConsent: "હું સંમત છું, આગળ વધો",
    declineConsent: "અસ્વીકાર કરો",
    listenAudio: "ઓડિયોમાં સાંભળો",
    stopAudio: "ઓડિયો બંધ કરો",
    consentIntro:
      "કેરબ્રિજ તમારા લક્ષણો અને જૂના રિપોર્ટ્સને વ્યવસ્થિત કરે છે જેથી ડૉક્ટર તમારી વાત સારી રીતે સાંભળી શકે. આ સિસ્ટમ જાતે નિદાન કે દવા આપતી નથી.",
    consentItems: {
      dataCollection: "હું સમજું છું કે આ ડેમો મુલાકાત માટે મારી વિગતો, લક્ષણો અને રિપોર્ટ્સ એકત્રિત થશે.",
      purposeProcessing: "મારી માહિતીનો ઉપયોગ ફક્ત ડૉક્ટર માટે સારાંશ તૈયાર કરવા માટે થશે.",
      historyRecording: "હું આ ઇન્ટરવ્યૂ દરમિયાન મારા લખેલા અથવા બોલેલા જવાબો નોંધવાની સંમતિ આપું છું.",
      documentProcessing: "હું અપલોડ કરેલા પ્રિસ્ક્રિપ્શન અને લેબ રિપોર્ટ્સમાંથી ટેક્સ્ટ વાંચવાની સંમતિ આપું છું.",
      hospitalSharing: "હું આ સારાંશને હોસ્પિટલના ડૉક્ટર અને ટ્રાયજ સ્ટાફ સાથે શેર કરવાની સંમતિ આપું છું.",
    },
    consentAudioText:
      "કેરબ્રિજમાં તમારું સ્વાગત છે. અમે તમારા લક્ષણો વિશે કેટલાક પ્રશ્નો પૂછીશું અને ડૉક્ટર માટે સારાંશ તૈયાર કરીશું. આ સિસ્ટમ જાતે નિદાન કરતી નથી. આગળ વધવા માટે સંમત દબાવો.",
    declinedTitle: "સંમતિ આપવામાં આવી નથી",
    declinedBody:
      "કોઈ તબીબી માહિતી સાચવવામાં આવી નથી. કૃપા કરીને સીધા રિસેપ્શન ડેસ્ક પર સંપર્ક કરો.",
    startAllopathic: "AI તબીબી ઇતિહાસ શરૂ કરો",
    startAyush: "આયુષ મૂલ્યાંકન શરૂ કરો",
    uploadDocsLater: "ઇન્ટરવ્યૂ પછી તમે જૂના પ્રિસ્ક્રિપ્શન અને લેબ રિપોર્ટ્સ અપલોડ કરી શકો છો.",
    interviewTitle: "માર્ગદર્શિત તબીબી ઇતિહાસ ઇન્ટરવ્યૂ",
    typePlaceholder: "તમારો જવાબ લખો અથવા ઉપરથી વિકલ્પ પસંદ કરો...",
    send: "મોકલો",
    speak: "બોલીને જણાવો",
    listening: "સાંભળી રહ્યા છીએ...",
    repeatQuestion: "પ્રશ્ન સાંભળો",
    changeLanguage: "ભાષા",
    completenessTitle: "માહિતી પૂર્ણતા",
    proceedToDocuments: "જૂના રિપોર્ટ્સ અપલોડ કરો",
    finishIntake: "ચેક-ઇન પૂર્ણ કરો",
    emergencyTitle: "તાત્કાલિક તબીબી સારવારની જરૂર છે",
    emergencyNotice:
      "તમારા જવાબોમાં એવા લક્ષણો છે જેના માટે ડૉક્ટર અથવા નર્સ દ્વારા તાત્કાલિક તપાસ જરૂરી હોઈ શકે છે. આ ઇન્ટરવ્યૂ રોકી દેવામાં આવ્યો છે અને સ્ટાફને જાણ કરી દેવામાં આવી છે.",
    emergencyFooter:
      "કેરબ્રિજ ઇમરજન્સી તબીબી સેવાનો વિકલ્પ નથી. કૃપા કરીને તરત જ નજીકના હોસ્પિટલ સ્ટાફનો સંપર્ક કરો.",
    callStaffHelp: "સ્ટાફને જાણ કરી — તાત્કાલિક ટ્રાયજ",
  },
};
