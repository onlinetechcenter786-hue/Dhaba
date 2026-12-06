# लाइट फ़ूड डिलीवरी – सेटअप और डिप्लॉय (Firebase)

तीन पेज: `/` (ग्राहक), `/restaurant` (आप), `/delivery` (डिलीवरी पार्टनर)

## 1. Firebase प्रोजेक्ट बनाएँ
1. console.firebase.google.com → **Add project** (Analytics बंद रख सकते हैं)।
2. **Build → Firestore Database → Create database** (Production mode चुनें, अपने नज़दीकी रीजन जैसे `asia-south1`)।
3. **Build → Authentication → Get started → Sign-in method** में दो चालू करें:
   - **Anonymous** (ग्राहकों के लिए, बिना लॉगिन ऑर्डर)
   - **Email/Password** (रेस्टोरेंट और डिलीवरी के लिए)
4. **Project settings → Your apps → Web (`</>`)** → ऐप रजिस्टर करें → दिखने वाला `firebaseConfig` कॉपी करें और `firebase-config.js` में चिपका दें।

## 2. रेस्टोरेंट और डिलीवरी के खाते बनाएँ
1. Authentication → **Users → Add user**: अपना ईमेल+पासवर्ड (रेस्टोरेंट), और एक और ईमेल+पासवर्ड (डिलीवरी पार्टनर)। हर यूज़र की **User UID** कॉपी करें।
2. Firestore → **Start collection** → नाम `staff`:
   - Document ID = रेस्टोरेंट वाले की UID, field `role` (string) = `restaurant`
   - Document ID = डिलीवरी वाले की UID, field `role` (string) = `delivery`
   (और डिलीवरी पार्टनर चाहिए तो ऐसे ही और दस्तावेज़ जोड़ें।)

## 3. कंप्यूटर पर चलाकर देखें
ES modules के कारण फ़ाइल सीधे खोलने से नहीं चलेगा, सर्वर चाहिए:
```
npx serve .
```
फिर `http://localhost:3000` (ग्राहक), `/restaurant`, `/delivery` खोलें।

## 4. ऑनलाइन डिप्लॉय
```
npm install -g firebase-tools
firebase login
firebase use --add        # अपना प्रोजेक्ट चुनें
firebase deploy           # Hosting + सुरक्षा नियम (firestore.rules) दोनों चढ़ेंगे
```
आख़िर में लिंक मिलेगा: `https://<प्रोजेक्ट>.web.app`
- ग्राहक: `https://<प्रोजेक्ट>.web.app`
- रेस्टोरेंट: `.../restaurant`
- डिलीवरी: `.../delivery`

अपना डोमेन: Hosting → **Add custom domain**।

## 5. पहली जाँच (ज़रूर करें)
1. फ़ोन से ग्राहक पेज पर ऑर्डर दें।
2. रेस्टोरेंट पेज पर लॉगिन करें → "स्वीकार" → "तैयार है"।
3. डिलीवरी पेज पर लॉगिन → "मैं लूँगा" → "डिलीवर हो गया"।
4. ग्राहक पेज पर पट्टी चलती दिखे तो सब ठीक है।

## सुरक्षा और खर्च
- `firestore.rules` में तय है कि ग्राहक सिर्फ़ ऑर्डर बना और अपना ऑर्डर देख सकता है; सिर्फ़ `staff` में दर्ज लोग ही स्टेटस बदल सकते हैं; मेन्यू सिर्फ़ रेस्टोरेंट बदल सकता है।
- कमी: ऑर्डर की कुल रकम ग्राहक के ब्राउज़र से आती है, इसलिए कोई चालाक यूज़र दाम बदल सकता है। छोटे काम और कैश-ऑन-डिलीवरी में रेस्टोरेंट खुद देख लेगा, पर ज़्यादा ऑर्डर पर Cloud Functions से रकम सर्वर पर जाँचें।
- शुरुआती इस्तेमाल Spark (मुफ़्त) प्लान में चल जाता है, पर रोज़ की मुफ़्त सीमा है (Firestore पढ़ना/लिखना)। Firebase Console के Usage में देखते रहें।
- बाद में जोड़ने लायक: पुश नोटिफ़िकेशन (FCM), UPI भुगतान, App Check (नकली ऑर्डर रोकने के लिए)।
