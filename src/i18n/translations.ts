export type AppLanguage = 'en' | 'hinglish' | 'hi' | 'mr' | 'ta' | 'kn';

export interface LanguageOption {
  code: AppLanguage;
  label: string;
  nativeLabel: string;
  speechCode: 'en-IN' | 'hi-IN' | 'mr-IN' | 'ta-IN' | 'kn-IN';
}

export const LANGUAGES: LanguageOption[] = [
  { code: 'en', label: 'English', nativeLabel: 'English', speechCode: 'en-IN' },
  { code: 'hinglish', label: 'Hinglish', nativeLabel: 'Hinglish', speechCode: 'en-IN' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी', speechCode: 'hi-IN' },
  { code: 'mr', label: 'Marathi', nativeLabel: 'मराठी', speechCode: 'mr-IN' },
  { code: 'ta', label: 'Tamil', nativeLabel: 'தமிழ்', speechCode: 'ta-IN' },
  { code: 'kn', label: 'Kannada', nativeLabel: 'ಕನ್ನಡ', speechCode: 'kn-IN' },
];

export interface TranslationStrings {
  brandName: string;
  counterTag: string;
  navHome: string;
  navPending: string;
  navSuppliers: string;
  eyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  snapProof: string;
  photoReady: string;
  newVoiceParchee: string;
  trySaying: string;
  clickToTest: string;
  metricPending: string;
  metricOpen: string;
  metricPromiseSingular: string;
  metricPromisePlural: string;
  metricRecovered: string;
  dueLabel: string;
  pendingLedgerTitle: string;
  openPromisesLabel: string;
  settledLabel: string;
  allClearTitle: string;
  allClearSubtitle: string;
  remindWhatsapp: string;
  markAdjusted: string;
  suppliersTitle: string;
  suppliersSubtitle: string;
  addSupplier: string;
  resetDemo: string;
  voiceModalTag: string;
  voiceModalTitle: string;
  voiceTapPrompt: string;
  voiceListening: string;
  extractBtn: string;
  cancel: string;
  edit: string;
  preview: string;
  confirmSave: string;
  newParchee: string;
  heardLabel: string;
  distributorLabel: string;
  settlementLabel: string;
  whatsappSendBtn: string;
  copyMessage: string;
  copied: string;
  confirmSettled: string;
  actualRecoveredLabel: string;
}

export const TRANSLATIONS: Record<AppLanguage, TranslationStrings> = {
  en: {
    brandName: 'Saathi Parchee',
    counterTag: 'Counter #1',
    navHome: 'Home',
    navPending: 'Pending',
    navSuppliers: 'Suppliers',
    eyebrow: 'Counter Co-Pilot',
    heroTitle: 'Tell Saathi what happened.',
    heroSubtitle:
      'Speak in Hindi, Hinglish, or English — we remember every distributor promise.',
    snapProof: 'Snap Proof',
    photoReady: 'Photo Ready',
    newVoiceParchee: 'New Voice Parchee',
    trySaying: 'Try saying to Saathi',
    clickToTest: 'Tap to test',
    metricPending: 'Pending',
    metricOpen: 'Open',
    metricPromiseSingular: 'Promise',
    metricPromisePlural: 'Promises',
    metricRecovered: 'Recovered',
    dueLabel: 'pending',
    pendingLedgerTitle: 'Total Unsettled Promises',
    openPromisesLabel: 'Open',
    settledLabel: 'Settled',
    allClearTitle: 'All accounts are settled',
    allClearSubtitle:
      'No open distributor adjustments right now. Record a new verbal promise anytime.',
    remindWhatsapp: 'Remind on WhatsApp',
    markAdjusted: 'Mark Adjusted',
    suppliersTitle: 'Suppliers',
    suppliersSubtitle: 'Distributor contacts & adjustment history',
    addSupplier: 'Add Supplier',
    resetDemo: 'Reset Demo Data',
    voiceModalTag: 'Voice Memory Capture',
    voiceModalTitle: 'Speak what needs to be adjusted',
    voiceTapPrompt: 'Tap mic & speak in Hindi, Hinglish, or English',
    voiceListening: 'Listening... tap to stop',
    extractBtn: 'Extract Parchee Details →',
    cancel: 'Cancel',
    edit: 'Edit',
    preview: 'Preview',
    confirmSave: 'Confirm & Save',
    newParchee: 'New Parchee',
    heardLabel: 'Heard',
    distributorLabel: 'Distributor',
    settlementLabel: 'Settlement',
    whatsappSendBtn: 'Send on WhatsApp',
    copyMessage: 'Copy Message',
    copied: 'Copied!',
    confirmSettled: 'Confirm Settled',
    actualRecoveredLabel: 'Actual Amount Recovered (₹)',
  },
  hinglish: {
    brandName: 'Saathi Parchee',
    counterTag: 'Counter #1',
    navHome: 'Home',
    navPending: 'Pending',
    navSuppliers: 'Suppliers',
    eyebrow: 'Counter Co-Pilot',
    heroTitle: 'Saathi ko batayein kya hua.',
    heroSubtitle:
      'Hindi, Hinglish ya English mein bolein — har supplier promise yaad rahega.',
    snapProof: 'Photo Lein',
    photoReady: 'Photo Ready',
    newVoiceParchee: 'Nayi Voice Parchee',
    trySaying: 'Aise bol kar test karein',
    clickToTest: 'Tap karein',
    metricPending: 'Pending',
    metricOpen: 'Open',
    metricPromiseSingular: 'Promise',
    metricPromisePlural: 'Promises',
    metricRecovered: 'Vasooli',
    dueLabel: 'baaki',
    pendingLedgerTitle: 'Total Baaki Adjustments',
    openPromisesLabel: 'Open',
    settledLabel: 'Settled',
    allClearTitle: 'Sab hisab clear hai!',
    allClearSubtitle:
      'Abhi koi distributor adjustment baaki nahi hai. Naya promise kabhi bhi record karein.',
    remindWhatsapp: 'WhatsApp Reminder',
    markAdjusted: 'Mark Adjusted',
    suppliersTitle: 'Suppliers',
    suppliersSubtitle: 'Distributor contacts aur hisab history',
    addSupplier: 'Naya Supplier',
    resetDemo: 'Demo Data Reset',
    voiceModalTag: 'Voice Memory Capture',
    voiceModalTitle: 'Boliye, kya adjust karna hai?',
    voiceTapPrompt: 'Mic tap karein aur Hindi, Hinglish ya English mein bolein',
    voiceListening: 'Sun raha hoon... rokne ke liye tap karein',
    extractBtn: 'Parchee Details Nikalein →',
    cancel: 'Cancel',
    edit: 'Edit',
    preview: 'Preview',
    confirmSave: 'Pakka Karein & Save',
    newParchee: 'Nayi Parchee',
    heardLabel: 'Suna gaya',
    distributorLabel: 'Distributor',
    settlementLabel: 'Adjustment Kab',
    whatsappSendBtn: 'WhatsApp Par Bhejein',
    copyMessage: 'Message Copy Karein',
    copied: 'Copy Ho Gaya!',
    confirmSettled: 'Settled Pakka Karein',
    actualRecoveredLabel: 'Kitne Rupaye Adjust Hue (₹)',
  },
  hi: {
    brandName: 'साथी पर्ची',
    counterTag: 'काउंटर #1',
    navHome: 'होम',
    navPending: 'बाक़ी',
    navSuppliers: 'सप्लायर्स',
    eyebrow: 'काउंटर को-पायलट',
    heroTitle: 'साथी को बताएं क्या हुआ।',
    heroSubtitle:
      'हिंदी, हिंग्लिश या अंग्रेज़ी में बोलें — हर सप्लायर का वादा सुरक्षित रहेगा।',
    snapProof: 'फ़ोटो लें',
    photoReady: 'फ़ोटो तैयार',
    newVoiceParchee: 'नई वॉइस पर्ची',
    trySaying: 'बोलकर या टैप करके देखें',
    clickToTest: 'टैप करें',
    metricPending: 'बाक़ी',
    metricOpen: 'खुले वादे',
    metricPromiseSingular: 'वादा',
    metricPromisePlural: 'वादे',
    metricRecovered: 'वसूली',
    dueLabel: 'बाक़ी',
    pendingLedgerTitle: 'कुल बाक़ी एडजस्टमेंट',
    openPromisesLabel: 'बाक़ी',
    settledLabel: 'निपटाए गए',
    allClearTitle: 'सारा हिसाब साफ़ है!',
    allClearSubtitle: 'अभी कोई बाक़ी एडजस्टमेंट नहीं है। नया वादा कभी भी जोड़ें।',
    remindWhatsapp: 'व्हाट्सएप रिमाइंडर',
    markAdjusted: 'निपटाया चिह्नित करें',
    suppliersTitle: 'सप्लायर्स',
    suppliersSubtitle: 'डिस्ट्रीब्यूटर संपर्क और पुराना हिसाब',
    addSupplier: 'नया सप्लायर',
    resetDemo: 'डेमो रीसेट करें',
    voiceModalTag: 'वॉइस मेमोरी कैप्चर',
    voiceModalTitle: 'बोलिए, क्या एडजस्ट करना है?',
    voiceTapPrompt: 'माइक दबाएं और हिंदी या हिंग्लिश में बोलें',
    voiceListening: 'सुन रहा हूँ... रोकने के लिए दबाएं',
    extractBtn: 'पर्ची विवरण निकालें →',
    cancel: 'रद्द करें',
    edit: 'बदलें',
    preview: 'प्रीव्यू',
    confirmSave: 'पक्का करें और सेव करें',
    newParchee: 'नई पर्ची',
    heardLabel: 'सुना गया',
    distributorLabel: 'डिस्ट्रीब्यूटर',
    settlementLabel: 'निपटान',
    whatsappSendBtn: 'व्हाट्सएप पर भेजें',
    copyMessage: 'मैसेज कॉपी करें',
    copied: 'कॉपी हो गया!',
    confirmSettled: 'निपटान पक्का करें',
    actualRecoveredLabel: 'वास्तविक प्राप्त राशि (₹)',
  },
  mr: {
    brandName: 'साथी पावती',
    counterTag: 'काउंटर #1',
    navHome: 'होम',
    navPending: 'बाकी',
    navSuppliers: 'सप्लायर्स',
    eyebrow: 'काउंटर को-पायलट',
    heroTitle: 'साथीला सांगा काय झाले.',
    heroSubtitle:
      'मराठी, हिंदी किंवा हिंग्लिशमध्ये बोला — प्रत्येक सप्लायरचे आश्वासन जतन राहील.',
    snapProof: 'फोटो काढा',
    photoReady: 'फोटो तयार',
    newVoiceParchee: 'नवीन व्हॉइस पावती',
    trySaying: 'बोलून किंवा टॅप करून पहा',
    clickToTest: 'टॅप करा',
    metricPending: 'बाकी',
    metricOpen: 'चालू',
    metricPromiseSingular: 'आश्वासन',
    metricPromisePlural: 'आश्वासने',
    metricRecovered: 'वसुली',
    dueLabel: 'बाकी',
    pendingLedgerTitle: 'एकूण बाकी समायोजन',
    openPromisesLabel: 'बाकी',
    settledLabel: 'पूर्ण झालेले',
    allClearTitle: 'सर्व हिशोब पूर्ण आहे!',
    allClearSubtitle: 'सध्या कोणतेही बाकी समायोजन नाही. कधीही नवीन नोंद करा.',
    remindWhatsapp: 'व्हाट्सअॅप स्मरणपत्र',
    markAdjusted: 'पूर्ण झाले',
    suppliersTitle: 'सप्लायर्स',
    suppliersSubtitle: 'वितरक संपर्क आणि हिशोब इतिहास',
    addSupplier: 'नवीन सप्लायर',
    resetDemo: 'डेमो रीसेट करा',
    voiceModalTag: 'व्हॉइस मेमरी कॅप्चर',
    voiceModalTitle: 'बोला, काय समायोजित करायचे आहे?',
    voiceTapPrompt: 'माइक दाबा आणि मराठी, हिंदी किंवा इंग्रजीत बोला',
    voiceListening: 'ऐकत आहे... थांबवण्यासाठी दाबा',
    extractBtn: 'पावती तपशील काढा →',
    cancel: 'रद्द करा',
    edit: 'बदला',
    preview: 'प्रीव्ह्यू',
    confirmSave: 'खात्री करा आणि सेव्ह करा',
    newParchee: 'नवीन पावती',
    heardLabel: 'ऐकलेले',
    distributorLabel: 'वितरक',
    settlementLabel: 'समायोजन',
    whatsappSendBtn: 'व्हाट्सअॅपवर पाठवा',
    copyMessage: 'संदेश कॉपी करा',
    copied: 'कॉपी झाले!',
    confirmSettled: 'पूर्ण झाल्याची खात्री करा',
    actualRecoveredLabel: 'प्रत्यक्ष वसूल रक्कम (₹)',
  },
  ta: {
    brandName: 'சாத்தி சீட்டு',
    counterTag: 'கவுண்டர் #1',
    navHome: 'முகப்பு',
    navPending: 'நிலுவை',
    navSuppliers: 'சப்ளையர்கள்',
    eyebrow: 'கவுண்டர் கோ-பைலட்',
    heroTitle: 'என்ன நடந்தது என்று சாத்தியிடம் சொல்லுங்கள்.',
    heroSubtitle:
      'தமிழ், ஹிந்தி அல்லது ஆங்கிலத்தில் பேசுங்கள் — ஒவ்வொரு வாக்குறுதியும் பதிவாகும்.',
    snapProof: 'புகைப்படம்',
    photoReady: 'புகைப்படம் தயார்',
    newVoiceParchee: 'புதிய குரல் சீட்டு',
    trySaying: 'சோதனை செய்ய தட்டவும்',
    clickToTest: 'தட்டவும்',
    metricPending: 'நிலுவை',
    metricOpen: 'திறந்தவை',
    metricPromiseSingular: 'வாக்குறுதி',
    metricPromisePlural: 'வாக்குறுதிகள்',
    metricRecovered: 'மீட்டது',
    dueLabel: 'நிலுவை',
    pendingLedgerTitle: 'மொத்த நிலுவை வாக்குறுதிகள்',
    openPromisesLabel: 'நிலுவை',
    settledLabel: 'முடிந்தவை',
    allClearTitle: 'அனைத்து கணக்கும் முடிந்தது!',
    allClearSubtitle: 'இப்போது நிலுவை எதுவுமில்லை. புதிய வாக்குறுதியை எப்போதும் பதிவு செய்யலாம்.',
    remindWhatsapp: 'WhatsApp நினைவூட்டல்',
    markAdjusted: 'சரிசெய்யப்பட்டது',
    suppliersTitle: 'சப்ளையர்கள்',
    suppliersSubtitle: 'விநியோகஸ்தர் தொடர்புகள் & வரலாறு',
    addSupplier: 'புதிய சப்ளையர்',
    resetDemo: 'டெமோ மீட்டமை',
    voiceModalTag: 'குரல் பதிவு',
    voiceModalTitle: 'என்ன சரிசெய்ய வேண்டும் என்று சொல்லுங்கள்',
    voiceTapPrompt: 'மைக்கை அழுத்தி தமிழ், ஹிந்தி அல்லது ஆங்கிலத்தில் பேசுங்கள்',
    voiceListening: 'கேட்கிறது... நிறுத்த தட்டவும்',
    extractBtn: 'விவரங்களைப் பிரித்தெடுக்கவும் →',
    cancel: 'ரத்து',
    edit: 'திருத்து',
    preview: 'முன்னோட்டம்',
    confirmSave: 'உறுதி செய்து சேமிக்கவும்',
    newParchee: 'புதிய சீட்டு',
    heardLabel: 'கேட்டது',
    distributorLabel: 'விநியோகஸ்தர்',
    settlementLabel: 'சரிசெய்தல்',
    whatsappSendBtn: 'WhatsApp-ல் அனுப்பு',
    copyMessage: 'செய்தியை நகலெடு',
    copied: 'நகலெடுக்கப்பட்டது!',
    confirmSettled: 'முடிந்ததை உறுதி செய்',
    actualRecoveredLabel: 'மீட்ட உண்மையான தொகை (₹)',
  },
  kn: {
    brandName: 'ಸಾಥಿ ಚೀಟಿ',
    counterTag: 'ಕೌಂಟರ್ #1',
    navHome: 'ಮುಖಪುಟ',
    navPending: 'ಬಾಕಿ',
    navSuppliers: 'ಪೂರೈಕೆದಾರರು',
    eyebrow: 'ಕೌಂಟರ್ ಕೋ-ಪೈಲಟ್',
    heroTitle: 'ಏನಾಯಿತು ಎಂದು ಸಾಥಿಗೆ ಹೇಳಿ.',
    heroSubtitle:
      'ಕನ್ನಡ, ಹಿಂದಿ, ಮರಾಠಿ ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಮಾತನಾಡಿ — ಪ್ರತಿಯೊಂದು ಭರವಸೆಯೂ ದಾಖಲಾಗುತ್ತದೆ.',
    snapProof: 'ಫೋಟೋ ತೆಗೆಯಿರಿ',
    photoReady: 'ಫೋಟೋ ಸಿದ್ಧವಾಗಿದೆ',
    newVoiceParchee: 'ಹೊಸ ಧ್ವನಿ ಚೀಟಿ',
    trySaying: 'ಹೀಗೆ ಹೇಳಿ ಪರೀಕ್ಷಿಸಿ',
    clickToTest: 'ಟ್ಯಾಪ್ ಮಾಡಿ',
    metricPending: 'ಬಾಕಿ',
    metricOpen: 'ತೆರೆದಿವೆ',
    metricPromiseSingular: 'ಭರವಸೆ',
    metricPromisePlural: 'ಭರವಸೆಗಳು',
    metricRecovered: 'ವಸೂಲಿ',
    dueLabel: 'ಬಾಕಿ',
    pendingLedgerTitle: 'ಒಟ್ಟು ಬಾಕಿ ಹೊಂದಾಣಿಕೆಗಳು',
    openPromisesLabel: 'ಬಾಕಿ',
    settledLabel: 'ಪೂರ್ಣಗೊಂಡವು',
    allClearTitle: 'ಎಲ್ಲಾ ಲೆಕ್ಕಾಚಾರ ಮುಗಿದಿದೆ!',
    allClearSubtitle:
      'ಸದ್ಯಕ್ಕೆ ಯಾವುದೇ ಬಾಕಿ ಹೊಂದಾಣಿಕೆ ಇಲ್ಲ. ಯಾವಾಗ ಬೇಕಾದರೂ ಹೊಸ ಭರವಸೆಯನ್ನು ದಾಖಲಿಸಿ.',
    remindWhatsapp: 'WhatsApp ಜ್ಞಾಪನೆ',
    markAdjusted: 'ಹೊಂದಾಣಿಕೆಯಾಗಿದೆ',
    suppliersTitle: 'ಪೂರೈಕೆದಾರರು',
    suppliersSubtitle: 'ವಿತರಕರ ಸಂಪರ್ಕಗಳು ಮತ್ತು ಇತಿಹಾಸ',
    addSupplier: 'ಹೊಸ ಪೂರೈಕೆದಾರ',
    resetDemo: 'ಡೆಮೋ ಮರುಹೊಂದಿಸಿ',
    voiceModalTag: 'ಧ್ವನಿ ದಾಖಲೆ',
    voiceModalTitle: 'ಏನು ಹೊಂದಾಣಿಕೆ ಮಾಡಬೇಕು ಎಂದು ಹೇಳಿ',
    voiceTapPrompt: 'ಮೈಕ್ ಒತ್ತಿ ಕನ್ನಡ, ಹಿಂದಿ ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಮಾತನಾಡಿ',
    voiceListening: 'ಕೇಳುತ್ತಿದೆ... ನಿಲ್ಲಿಸಲು ಟ್ಯಾಪ್ ಮಾಡಿ',
    extractBtn: 'ಚೀಟಿ ವಿವರಗಳನ್ನು ಪಡೆಯಿರಿ →',
    cancel: 'ರದ್ದು',
    edit: 'ತಿದ್ದುಪಡಿ',
    preview: 'ಪೂರ್ವವೀಕ್ಷಣೆ',
    confirmSave: 'ದೃಢೀಕರಿಸಿ ಮತ್ತು ಉಳಿಸಿ',
    newParchee: 'ಹೊಸ ಚೀಟಿ',
    heardLabel: 'ಕೇಳಿದ್ದು',
    distributorLabel: 'ವಿತರಕರು',
    settlementLabel: 'ಹೊಂದಾಣಿಕೆ',
    whatsappSendBtn: 'WhatsApp ನಲ್ಲಿ ಕಳುಹಿಸಿ',
    copyMessage: 'ಸಂದೇಶ ನಕಲಿಸಿ',
    copied: 'ನಕಲಿಸಲಾಗಿದೆ!',
    confirmSettled: 'ಪೂರ್ಣಗೊಂಡಿದೆ ಎಂದು ದೃಢೀಕರಿಸಿ',
    actualRecoveredLabel: 'ನಿಜವಾಗಿ ವಸೂಲಾದ ಮೊತ್ತ (₹)',
  },
};
