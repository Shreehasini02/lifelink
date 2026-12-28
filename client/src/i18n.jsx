import React, { createContext, useContext, useEffect, useState } from 'react';

const hindi = {
  'Home': 'होम', 'Find care': 'देखभाल खोजें', 'Awareness': 'जागरूकता', 'About': 'हमारे बारे में',
  'Hospital portal': 'अस्पताल पोर्टल', 'Emergency 112': 'आपातकाल 112',
  'A donation coordination platform for India': 'भारत के लिए दान समन्वय मंच',
  'Emergency helpline': 'आपातकालीन हेल्पलाइन',
  'HEALTHCARE COORDINATION': 'स्वास्थ्य सेवा समन्वय',
  'Every donation': 'हर दान', 'can save a': 'बचा सकता है', 'life.': 'जीवन।',
  'Connecting donors, families and verified healthcare institutions across India for timely, trusted donation coordination.': 'समय पर विश्वसनीय दान समन्वय के लिए भारत भर के दाताओं, परिवारों और सत्यापित स्वास्थ्य संस्थानों को जोड़ना।',
  'Become a donor': 'दाता बनें', 'Privacy-conscious': 'गोपनीयता का ध्यान', 'Verified institutions': 'सत्यापित संस्थान',
  'EXPLORE LIFELINK': 'लाइफलिंक जानें', 'How can we help?': 'हम कैसे मदद कर सकते हैं?',
  'Choose a pathway to get started.': 'शुरू करने के लिए एक विकल्प चुनें।',
  'Blood donation': 'रक्तदान', 'Organ donation': 'अंग दान', 'Find verified care': 'सत्यापित देखभाल खोजें',
  'Connect urgent blood needs with verified blood banks and available inventory.': 'रक्त की तत्काल आवश्यकता को सत्यापित रक्त बैंकों से जोड़ें।',
  'Get guided support from authorized hospital transplant coordinators.': 'अधिकृत अस्पताल प्रत्यारोपण समन्वयकों से मार्गदर्शन प्राप्त करें।',
  'Discover hospitals and blood banks in your area through our directory.': 'अपनी निर्देशिका में नजदीकी अस्पताल और रक्त बैंक खोजें।',
  'Explore blood donation': 'रक्तदान विकल्प देखें', 'Explore organ donation': 'अंग दान विकल्प देखें', 'Find hospitals & banks': 'अस्पताल और बैंक खोजें',
  'OUR IMPACT': 'हमारा प्रभाव', 'Coordination at a glance': 'समन्वय एक नजर में',
  'Registered donors': 'पंजीकृत दाता', 'Blood requests fulfilled': 'पूरे किए गए रक्त अनुरोध', 'Coordinated enquiries': 'समन्वित पूछताछ',
  'Demonstration data': 'प्रदर्शन डेटा', 'Privacy & mission': 'गोपनीयता और उद्देश्य',
  'Register as a blood donor': 'रक्तदाता के रूप में पंजीकरण करें', 'Emergency blood request': 'आपातकालीन रक्त अनुरोध',
  'Blood availability': 'रक्त की उपलब्धता', 'Register as a donor': 'दाता के रूप में पंजीकरण करें',
  'Full name': 'पूरा नाम', 'Email address': 'ईमेल पता', 'City': 'शहर', 'Blood group': 'रक्त समूह',
  'Component': 'घटक', 'Units needed': 'आवश्यक यूनिट', 'Priority': 'प्राथमिकता', 'Contact email': 'संपर्क ईमेल',
  'Submit request': 'अनुरोध भेजें', 'Register donor interest': 'दाता की रुचि दर्ज करें',
  'Organ & tissue assistance': 'अंग और ऊतक सहायता', 'Family assistance': 'परिवार सहायता',
  'Donation enquiry': 'दान संबंधी पूछताछ', 'Deceased donor family assistance': 'मृत दाता के परिवार की सहायता',
  'Organ or tissue enquiry': 'अंग या ऊतक संबंधी पूछताछ', 'Tissue donation': 'ऊतक दान',
  'Tissue type': 'ऊतक का प्रकार', 'Enquiry type': 'पूछताछ का प्रकार', 'Continue': 'आगे बढ़ें',
  'Back': 'वापस', 'Review your enquiry': 'अपनी पूछताछ की समीक्षा करें', 'Submit enquiry': 'पूछताछ भेजें',
  'Purpose': 'उद्देश्य', 'Contact': 'संपर्क', 'Review': 'समीक्षा',
  'Add location': 'स्थान जोड़ें', 'Clear location': 'स्थान हटाएँ',
  'Donor ID card': 'दाता पहचान कार्ड', 'Create donor ID card': 'दाता पहचान कार्ड बनाएँ',
  'Organ': 'अंग', 'Tissue': 'ऊतक', 'Print card': 'कार्ड प्रिंट करें',
  'Hospital dashboard': 'अस्पताल डैशबोर्ड', 'Admin dashboard': 'प्रशासक डैशबोर्ड',
  'Overview': 'अवलोकन', 'Incoming alerts': 'आने वाली सूचनाएँ', 'Inventory': 'भंडार', 'Cases': 'मामले',
  'Donation awareness': 'दान जागरूकता', 'About LifeLink': 'लाइफलिंक के बारे में',
  'Back to home': 'होम पर वापस जाएँ',
  'Share your interest in donating blood. A healthcare professional must assess your eligibility before any donation.': 'रक्तदान में अपनी रुचि साझा करें। दान से पहले स्वास्थ्य विशेषज्ञ आपकी पात्रता का आकलन करेंगे।',
  'Submit a request for coordination with blood banks. For immediate medical emergencies, contact your treating hospital or emergency services.': 'रक्त बैंकों से समन्वय के लिए अनुरोध भेजें। तत्काल चिकित्सा आपातकाल में अपने अस्पताल या आपातकालीन सेवाओं से संपर्क करें।',
  'Browse reported inventory at verified institutions. Availability can change; confirm directly with the blood bank.': 'सत्यापित संस्थानों में उपलब्ध भंडार देखें। उपलब्धता बदल सकती है। रक्त बैंक से सीधे पुष्टि करें।',
  'Urgent': 'अत्यावश्यक', 'Critical': 'गंभीर', 'Search inventory': 'भंडार खोजें',
  'Use my location': 'मेरा स्थान उपयोग करें', 
  'Select blood group': 'रक्त समूह चुनें', 'All groups': 'सभी समूह', 'All components': 'सभी घटक',
  'Whole blood': 'संपूर्ण रक्त', 'Red cells': 'लाल रक्त कोशिकाएँ', 'Platelets': 'प्लेटलेट्स', 'Plasma': 'प्लाज्मा',
  'What support do you need?': 'आपको किस सहायता की आवश्यकता है?',
  'Where can a coordinator reach you?': 'समन्वयक आपसे कहाँ संपर्क कर सकते हैं?',
  'This enquiry concerns a deceased donor.': 'यह पूछताछ एक मृत दाता से संबंधित है।',
    'Cornea': 'कॉर्निया', 'Skin': 'त्वचा', 'Bone': 'हड्डी',
  
  'A guided way to request support from an authorized hospital coordinator.': 'अधिकृत अस्पताल समन्वयक से सहायता माँगने का निर्देशित तरीका।',
  'Request guidance about organ or tissue donation intentions.': 'अंग या ऊतक दान की इच्छा के बारे में मार्गदर्शन माँगें।',
  'Institutions': 'संस्थान', 'Alerts': 'सूचनाएँ', 'Complaints': 'शिकायतें', 'Audit log': 'लेखा विवरण', 'Privacy': 'गोपनीयता',
  'Trusted coordination': 'विश्वसनीय समन्वय', 'Care through verified partners': 'सत्यापित संस्थानों से देखभाल',
   'Type': 'प्रकार', 'Enquiry': 'पूछताछ', 'Donation guidance': 'दान मार्गदर्शन',
   'Other / unsure': 'अन्य / निश्चित नहीं',
  'A coordinator can explain the appropriate next steps. No medical assessment or donation consent is completed here.': 'समन्वयक अगले उचित चरण समझा सकते हैं। यहाँ चिकित्सा आकलन या दान की सहमति पूरी नहीं होती।',
  'Please do not include patient names, medical records or identity documents.': 'कृपया मरीज के नाम, चिकित्सा रिकॉर्ड या पहचान दस्तावेज शामिल न करें।',
   
  'Enquiry submitted': 'पूछताछ भेज दी गई',
  'Your enquiry was routed to an institution for review.': 'आपकी पूछताछ समीक्षा के लिए एक संस्थान को भेजी गई है।',
  'Your enquiry is awaiting an available institution.': 'आपकी पूछताछ के लिए उपलब्ध संस्थान की प्रतीक्षा है।',
  'Keep this reference for your hospital coordinator. For immediate support, contact your treating hospital directly.': 'अस्पताल समन्वयक के लिए यह संदर्भ सुरक्षित रखें। तत्काल सहायता के लिए अपने अस्पताल से सीधे संपर्क करें।',
  'Record donation intentions & create a donor card': 'दान की इच्छा दर्ज करें और दाता कार्ड बनाएँ',
  'Browse verified hospitals, transplant centres and blood banks.': 'सत्यापित अस्पताल, प्रत्यारोपण केंद्र और रक्त बैंक देखें।',
  'Institution type': 'संस्थान का प्रकार', 'All institutions': 'सभी संस्थान', 'Hospitals': 'अस्पताल',
  'Transplant centres': 'प्रत्यारोपण केंद्र', 'Blood banks': 'रक्त बैंक', 'No institutions found.': 'कोई संस्थान नहीं मिला।',
  'Our mission': 'हमारा उद्देश्य', 'Our boundaries': 'हमारी सीमाएँ',
  'Organ and tissue donation': 'अंग और ऊतक दान', 'Learn more': 'और जानें',
  'A qualified healthcare professional determines donor eligibility. Contact a verified blood bank for guidance.': 'योग्य स्वास्थ्य विशेषज्ञ दाता की पात्रता निर्धारित करते हैं। मार्गदर्शन के लिए सत्यापित रक्त बैंक से संपर्क करें।',
  'Donation intentions can be discussed with authorized transplant coordinators. Family enquiries do not constitute medical certification or legal consent.': 'दान की इच्छा पर अधिकृत प्रत्यारोपण समन्वयकों से चर्चा की जा सकती है। परिवार की पूछताछ चिकित्सा प्रमाण या कानूनी सहमति नहीं है।',
  'LifeLink does not facilitate organ or tissue sales, bidding or direct donor-recipient matching.': 'लाइफलिंक अंग या ऊतक की बिक्री, बोली या दाता और प्राप्तकर्ता का सीधा मिलान नहीं करता।',
  'LifeLink supports communication between donors, families and verified healthcare institutions in India.': 'लाइफलिंक भारत में दाताओं, परिवारों और सत्यापित स्वास्थ्य संस्थानों के बीच संवाद में सहायता करता है।',
  'Family identities and sensitive medical documents must remain private. Public directory information is limited to institutions.': 'परिवार की पहचान और संवेदनशील चिकित्सा दस्तावेज निजी रहने चाहिए। सार्वजनिक निर्देशिका में केवल संस्थानों की जानकारी है।',
  'I am currently available to be contacted.': 'मैं अभी संपर्क के लिए उपलब्ध हूँ।',
  'I agree to share these details for blood donation coordination.': 'मैं रक्तदान समन्वय के लिए ये विवरण साझा करने पर सहमत हूँ।',
  'I agree to share these details for coordination.': 'मैं समन्वय के लिए ये विवरण साझा करने पर सहमत हूँ।',
  'Do not include patient names or medical documents. Blood compatibility and availability must be confirmed by the treating institution.': 'मरीज के नाम या चिकित्सा दस्तावेज शामिल न करें। रक्त की अनुकूलता और उपलब्धता की पुष्टि उपचार संस्थान से कराएँ।',
  'Your donor interest has been recorded. This registration does not certify eligibility.': 'आपकी दान की रुचि दर्ज हो गई है। यह पंजीकरण पात्रता प्रमाणित नहीं करता।',
  'Your request is submitted for review and expires after 24 hours unless updated.': 'आपका अनुरोध समीक्षा के लिए भेज दिया गया है। अपडेट न होने पर यह 24 घंटे बाद समाप्त होगा।',
  'Submission received': 'अनुरोध प्राप्त हुआ', 'Reference': 'संदर्भ',
  'Matching blood banks': 'मिलते हुए रक्त बैंक', 'No matching inventory was reported in the search area.': 'खोज क्षेत्र में मिलती हुई उपलब्धता दर्ज नहीं है।',
  'The treating institution must confirm availability and compatibility.': 'उपचार संस्थान से उपलब्धता और अनुकूलता की पुष्टि आवश्यक है।',
  'Reported units sufficient': 'दर्ज यूनिट पर्याप्त हैं', 'Partial availability': 'आंशिक उपलब्धता',
  'Browse inventory': 'भंडार देखें', 'Create emergency blood request': 'आपातकालीन रक्त अनुरोध बनाएँ',
  'Organ & tissue donor ID card': 'अंग और ऊतक दाता पहचान कार्ड',
   
   'Radius (km)': 'दायरा (किमी)',
   'Browse blood bank inventory': 'रक्त बैंक का भंडार देखें',
  'Inventory planning draft': 'भंडार योजना का मसौदा', 'Choose a blood coordination pathway.': 'रक्त समन्वय का विकल्प चुनें।',
  'Prepare a local inventory plan using reported stock. Changes stay on this device and cannot update live hospital inventory.': 'दर्ज भंडार से स्थानीय योजना बनाएँ। बदलाव इसी डिवाइस पर रहते हैं और अस्पताल का वास्तविक भंडार नहीं बदलते।',
  'Inventory draft': 'भंडार का मसौदा', 'Institution': 'संस्थान', 'Select institution': 'संस्थान चुनें',
  'Save local draft': 'स्थानीय मसौदा सहेजें', 'Clear draft': 'मसौदा हटाएँ'
};
const Context = createContext({ language: 'en', setLanguage: () => {}, t: s => s });
export function I18nProvider({ children }) {
  const [language, setLanguage] = useState(() => {
    try { return localStorage.getItem('lifelink-language') === 'hi' ? 'hi' : 'en'; } catch { return 'en'; }
  });
  useEffect(() => {
    document.documentElement.lang = language;
    try { localStorage.setItem('lifelink-language', language); } catch {}
  }, [language]);
  const t = s => language === 'hi' ? (hindi[s] || s) : s;
  return <Context.Provider value={{ language, setLanguage, t }}>{children}</Context.Provider>;
}
export const useI18n = () => useContext(Context);
export function T({ children }) {
  const { t } = useI18n();
  return <>{t(children)}</>;
}
