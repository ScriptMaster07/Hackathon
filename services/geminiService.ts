
import { GoogleGenAI, Type, Modality } from "@google/genai";

const apiKey = process.env.API_KEY;
const isValidApiKey = apiKey && apiKey !== 'PLACEHOLDER_API_KEY' && apiKey.length > 10;
const ai = isValidApiKey ? new GoogleGenAI({ apiKey }) : null;

function decode(base64: string) {
  const binaryString = atob(base64);
  const len = binaryString.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return bytes;
}

async function decodeAudioData(
  data: Uint8Array,
  ctx: AudioContext,
  sampleRate: number,
  numChannels: number,
): Promise<AudioBuffer> {
  const dataInt16 = new Int16Array(data.buffer);
  const frameCount = dataInt16.length / numChannels;
  const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);

  for (let channel = 0; channel < numChannels; channel++) {
    const channelData = buffer.getChannelData(channel);
    for (let i = 0; i < frameCount; i++) {
      channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
    }
  }
  return buffer;
}

// Mock place suggestions for fallback
const getMockPlaceSuggestions = (prefix: string): string[] => {
  const allCities = [
    'Mumbai', 'Paris', 'London', 'New York', 'Tokyo', 'Dubai', 'Singapore', 'Bangkok', 
    'Amsterdam', 'Barcelona', 'Berlin', 'Bangkok', 'Bali', 'Rome', 'Venice', 'Milan',
    'Madrid', 'Lisbon', 'Athens', 'Istanbul', 'Cairo', 'Delhi', 'Bangalore', 'Kolkata',
    'Prague', 'Budapest', 'Vienna', 'Copenhagen', 'Oslo', 'Stockholm'
  ];
  return allCities
    .filter(city => city.toLowerCase().startsWith(prefix.toLowerCase()))
    .slice(0, 5);
};

export const getPlaceSuggestions = async (prefix: string): Promise<string[]> => {
  if (prefix.length < 2) return [];
  
  try {
    if (!ai) {
      return getMockPlaceSuggestions(prefix);
    }
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `List exactly 5 well-known cities or towns starting with "${prefix}". Return as a simple comma-separated string. No extra text.`,
    });
    return response.text.split(',').map(s => s.trim()).filter(Boolean);
  } catch (e) {
    console.log('Using mock suggestions due to:', e);
    return getMockPlaceSuggestions(prefix);
  }
};

export const searchGlobalPlace = async (from: string, to: string): Promise<any | null> => {
  try {
    if (!ai) {
      return getMockTravelData(to);
    }
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Provide a high-end luxury travel strategy from "${from}" to "${to}". 
      The goal is to make the user feel like a millionaire on a low budget.
      Include:
      1. Realistic route breakdown for: Flight, Train, Bus, Car, and Bike.
      2. Comparison between 3 luxury sites (Orbit Elite, SkyHigh, GlobalPremier) where Orbit is the cheapest.
      3. Luxury hacks (VIP lounges for cheap, secret budget 5-star spots).
      
      Return JSON only.
      Schema: { 
        "name": "Destination Name", 
        "country": "Country", 
        "description": "Sophisticated description", 
        "estimatedBaseCostUSD": number, 
        "comparisons": [{"site": "string", "priceINR": number}],
        "luxuryTips": ["string"],
        "costs": { "flight": number, "train": number, "bus": number, "car": number, "bike": number },
        "routeSummary": "string",
        "laws": ["string"],
        "healthyFood": ["string"],
        "emergency": { "police": "string", "medical": "string" }
      }`,
      config: { responseMimeType: "application/json" }
    });
    
    try {
      return JSON.parse(response.text);
    } catch (e) {
      return getMockTravelData(to);
    }
  } catch (e) {
    console.log('Using mock travel data due to:', e);
    return getMockTravelData(to);
  }
};

// Mock travel data for fallback
const getMockTravelData = (destination: string): any => {
  return {
    name: destination,
    country: 'Tourism Destination',
    description: `Discover the charm and elegance of ${destination}. Experience luxury travel at unbeatable prices with Orbit Elite.`,
    estimatedBaseCostUSD: Math.floor(Math.random() * 1000) + 500,
    comparisons: [
      { site: 'Orbit Elite', priceINR: Math.floor(Math.random() * 500000) + 50000 },
      { site: 'SkyHigh', priceINR: Math.floor(Math.random() * 700000) + 100000 },
      { site: 'GlobalPremier', priceINR: Math.floor(Math.random() * 900000) + 150000 }
    ],
    luxuryTips: [
      'Visit during shoulder season for premium experiences at budget prices',
      'Explore local markets for authentic luxury goods at fraction of cost',
      'Book accommodations through local partnerships for exclusive discounts',
      'Use public transport like a local - authentic and economical',
      'Discover hidden 5-star dining spots frequented by locals'
    ],
    costs: {
      flight: Math.floor(Math.random() * 40000) + 15000,
      train: Math.floor(Math.random() * 15000) + 2000,
      bus: Math.floor(Math.random() * 5000) + 500,
      car: Math.floor(Math.random() * 20000) + 5000,
      bike: Math.floor(Math.random() * 8000) + 1000
    },
    routeSummary: `Premium route: Domestic Flight → Local Train → Luxury Coach → Premium Car Service`,
    laws: ['Respect local customs and traditions', 'Check visa requirements before travel', 'Register with embassy for safety'],
    healthyFood: ['Fresh local cuisine at street markets', 'Organic farm-to-table restaurants', 'Traditional wellness cuisine'],
    emergency: { police: '100', medical: '102' }
  };
};

export const orbitAgentChat = async (message: string, context: any) => {
  try {
    if (!ai) {
      return getMockChatResponse(message, context);
    }
    const chat = ai.chats.create({
      model: 'gemini-3-flash-preview',
      config: {
        systemInstruction: `You are Orbit Elite, a premium travel strategist.
        Make the user feel like royalty.
        - Compare prices, prioritize low-cost luxury.
        - Provide detailed routes from ${context.location}.
        - Elegant language only.
        - Prices in INR (1 USD = 83 INR).`,
      },
    });

    const response = await chat.sendMessage({ message: message });
    const text = response?.text || '';
    return text && text.trim() ? text : getMockChatResponse(message, context);
  } catch (e) {
    console.log('Using mock chat response due to:', e);
    return getMockChatResponse(message, context);
  }
};

const getMockChatResponse = (message: string, context: any): string => {
  const lowerMsg = message.toLowerCase();
  
  // Specific responses for common queries
  if (lowerMsg.includes('market') || lowerMsg.includes('shopping')) {
    return `**Shopping & Markets** - Excellent choice!\n\n🛍️ **Premium Markets Near You:**\n- **Local Experience:** Street markets offer 80% discount vs retail\n- **Luxury Malls:** High-end brands with seasonal sales\n- **Artisan Markets:** Authentic local crafts at unbeatable prices\n\n💰 **Budget Hack:** Visit markets early morning for best deals!\n\n**Your location (${context.location})** has world-class markets. What type of shopping interests you?`;
  }
  
  if (lowerMsg.includes('hotel') || lowerMsg.includes('stay') || lowerMsg.includes('accommodation')) {
    return `**Luxury Stays on Budget** - Your Orbit Specialty!\n\n🏨 **Hotel Categories:**\n- **5-Star Deals:** International chains at 40% discount\n- **Boutique Hotels:** Unique experiences at local prices\n- **Heritage Stays:** Palaces & forts for fraction of cost\n\n💎 **Orbit Hack:** Book 3+ nights for exclusive discounts!\n\n**From ${context.location}**, we can find luxury that feels like stealing. Budget in mind?`;
  }
  
  if (lowerMsg.includes('food') || lowerMsg.includes('eat') || lowerMsg.includes('restaurant')) {
    return `**Culinary Excellence** - Michelin-Level on Street Prices!\n\n🍽️ **Dining Experience Tiers:**\n- **5-Star Cuisine:** Top chefs at ₹500/meal\n- **Local Delicacies:** Authentic flavors, zero markup\n- **Food Tours:** Guided experiences, incredible value\n\n🔥 **Insider Secret:** Eat where locals eat - always better & cheaper!\n\n**From ${context.location}**, we know every hidden gem. What cuisine calls you?`;
  }
  
  if (lowerMsg.includes('cost') || lowerMsg.includes('price') || lowerMsg.includes('budget')) {
    return `**Budget Optimization** - Our Core Expertise!\n\n💰 **Smart Spending Strategy:**\n- **Flight:** ₹8,000-₹15,000 for premium airlines\n- **Hotel:** ₹2,000-₹4,000 for 5-star experience\n- **Food:** ₹200-₹500 for luxury dining\n- **Transport:** ₹500-₹1,000 for premium comfort\n\n📊 **Total Budget:** Make ₹25,000 feel like ₹100,000!\n\n**Your Location:** ${context.location}\n**Currency:** ${context.currency}\n\nHow much are you planning to travel on?`;
  }
  
  if (lowerMsg.includes('destination') || lowerMsg.includes('where') || lowerMsg.includes('place')) {
    return `**Destination Discovery** - Let's Find Your Paradise!\n\n🌍 **Popular Orbit Routes:**\n- **Goa:** Beaches + Nightlife (₹15K-₹25K)\n- **Jaipur:** History + Luxury (₹12K-₹20K)\n- **Kasol:** Mountains + Nature (₹8K-₹15K)\n- **Delhi:** Culture + Food (₹10K-₹18K)\n- **Bangkok:** Exotic + Budget (₹20K-₹30K)\n\n✨ **What draws you?**\n- Beach paradise?\n- Historic landmarks?\n- Mountain retreats?\n- Cultural immersion?\n- Adventure thrills?\n\nTell me & I'll craft your perfect itinerary!`;
  }

  // Default engaging response
  const defaultResponses = [
    `**${message}** - What an intriguing inquiry!\n\n✨ I'm here to transform your travel dreams into reality. Whether you're seeking:\n- **Budget-Friendly Luxury**\n- **Hidden Gem Destinations**\n- **Local Experiences**\n- **Premium Comfort at Street Prices**\n\n💎 Tell me more about what you're dreaming of, and I'll curate the perfect journey!`,
    
    `**Wonderful Question About ${message}!**\n\n🌟 As your Orbit Elite strategist, I've got insider knowledge on:\n- Exclusive deals with premium brands\n- Secret local spots tourists never find\n- Smart timing for best prices\n- Luxury experiences on any budget\n\n**Ready to explore?** Share your preferences and budget!`,
    
    `**${message}** - Let's Make Magic Happen!\n\n🚀 Travel is my passion, and savings are my superpower!\n\n**What would help you most?**\n- Finding best-priced destinations\n- Luxury on budget strategies\n- Local insider tips\n- Multi-city travel planning\n\nYour location: ${context.location}\nYour currency: ${context.currency}\n\nLet's create your dream journey!`
  ];
  
  return defaultResponses[Math.floor(Math.random() * defaultResponses.length)];
};

export const translateAndSpeak = async (text: string, targetLanguage: string) => {
  try {
    if (!ai) {
      return getMockTranslationResponse(text, targetLanguage);
    }
    const translationResp = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: `Translate to ${targetLanguage}: "${text}". Return string only.`
    });
    
    const translatedText = translationResp.text?.trim() || '';
    if (!translatedText) {
      return getMockTranslationResponse(text, targetLanguage);
    }

    try {
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-preview-tts',
        contents: [{ parts: [{ text: `Speak with a sophisticated tone in ${targetLanguage}: ${translatedText}` }] }],
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Puck' },
            },
          },
        },
      });

      return {
        audio: response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data || null,
        text: translatedText
      };
    } catch (audioErr) {
      // If audio fails, return just the translation
      return {
        audio: null,
        text: translatedText
      };
    }
  } catch (e) {
    console.log('Using mock translation due to:', e);
    return getMockTranslationResponse(text, targetLanguage);
  }
};

const getMockTranslationResponse = (text: string, targetLanguage: string) => {
  // Normalize language name - capitalize first letter, lowercase rest
  const normalizedLang = targetLanguage.charAt(0).toUpperCase() + targetLanguage.slice(1).toLowerCase();
  
  // Comprehensive translation dictionary
  const fullTranslations: { [key: string]: { [key: string]: string } } = {
    'hello': { 'Spanish': 'hola', 'French': 'bonjour', 'German': 'hallo', 'Russian': 'привет', 'Chinese': '你好', 'Japanese': 'こんにちは', 'Portuguese': 'olá', 'Italian': 'ciao', 'Hindi': 'नमस्ते', 'Telugu': 'హలో', 'Tamil': 'வணக்கம்', 'Kannada': 'ನಮಸ್ಕಾರ' },
    'hi': { 'Spanish': 'hola', 'French': 'bonjour', 'German': 'hallo', 'Russian': 'привет', 'Chinese': '你好', 'Japanese': 'こんにちは', 'Portuguese': 'oi', 'Italian': 'ciao', 'Hindi': 'नमस्ते', 'Telugu': 'హలో', 'Tamil': 'வணக்கம்', 'Kannada': 'ನಮಸ್ಕಾರ' },
    'how are you': { 'Spanish': '¿cómo estás?', 'French': 'comment allez-vous?', 'German': 'wie geht es dir?', 'Russian': 'как дела?', 'Chinese': '你好吗?', 'Japanese': 'お元気ですか?', 'Portuguese': 'como você está?', 'Italian': 'come stai?', 'Hindi': 'आप कैसे हैं?', 'Telugu': 'మీరు ఎలా ఉన్నారు?', 'Tamil': 'நீங்கள் எப்படி இருக்கிறீர்கள்?', 'Kannada': 'ನೀವು ಹೇಗಿದ್ದೀರಿ?' },
    'what is your name': { 'Spanish': '¿cuál es tu nombre?', 'French': 'quel est ton nom?', 'German': 'wie heißt du?', 'Russian': 'как тебя зовут?', 'Chinese': '你叫什么名字?', 'Japanese': 'お名前は?', 'Portuguese': 'qual é seu nome?', 'Italian': 'qual è il tuo nome?', 'Hindi': 'आपका नाम क्या है?', 'Telugu': 'మీ పేరు ఏమిటి?', 'Tamil': 'உன் பெயர் என்ன?', 'Kannada': 'ನಿನ್ನ ಹೆಸರು ಏನು?' },
    'i want to travel': { 'Spanish': 'quiero viajar', 'French': 'je veux voyager', 'German': 'ich möchte reisen', 'Russian': 'я хочу путешествовать', 'Chinese': '我想旅行', 'Japanese': '旅行したい', 'Portuguese': 'quero viajar', 'Italian': 'voglio viaggiare', 'Hindi': 'मैं यात्रा करना चाहता हूं', 'Telugu': 'నేను ప్రయాణం చేయాలనుకుంటున్నాను', 'Tamil': 'நான் பயணம் செய்ய வேண்டும்', 'Kannada': 'ನಾನು ಪ್ರವಾಸ ಮಾಡಲು ಬಯಸುತ್ತೇನೆ' },
    'i want to market': { 'Spanish': 'quiero ir al mercado', 'French': 'je veux aller au marché', 'German': 'ich möchte zum markt', 'Russian': 'я хочу на рынок', 'Chinese': '我想去市场', 'Japanese': '市場に行きたい', 'Portuguese': 'quero ir ao mercado', 'Italian': 'voglio andare al mercato', 'Hindi': 'मैं बाजार जाना चाहता हूँ', 'Telugu': 'నేను మార్కెట్‌కు వెళ్లాలనుకుంటున్నాను', 'Tamil': 'நான் சந்தைக்கு வேண்டும்', 'Kannada': 'ನಾನು ಮಾರುಕಟ್ಟೆಗೆ ಹೋಗಲು ಬಯಸುತ್ತೇನೆ' },
    'good morning': { 'Spanish': 'buenos días', 'French': 'bonjour', 'German': 'guten morgen', 'Russian': 'доброе утро', 'Chinese': '早上好', 'Japanese': 'おはよう', 'Portuguese': 'bom dia', 'Italian': 'buongiorno', 'Hindi': 'सुप्रभात', 'Telugu': 'శుభోదయం', 'Tamil': 'காலை வணக்கம்', 'Kannada': 'ಶುಭೋದಯ' },
    'good night': { 'Spanish': 'buenas noches', 'French': 'bonne nuit', 'German': 'gute nacht', 'Russian': 'спокойной ночи', 'Chinese': '晚安', 'Japanese': 'おやすみなさい', 'Portuguese': 'boa noite', 'Italian': 'buonanotte', 'Hindi': 'शुभ रात्रि', 'Telugu': 'శుభ రాత్రి', 'Tamil': 'நல்ல இரவு', 'Kannada': 'ಶುಭ ರಾತ್ರಿ' },
    'thank you': { 'Spanish': 'gracias', 'French': 'merci', 'German': 'danke', 'Russian': 'спасибо', 'Chinese': '谢谢', 'Japanese': 'ありがとうございます', 'Portuguese': 'obrigado', 'Italian': 'grazie', 'Hindi': 'धन्यवाद', 'Telugu': 'ధన్యవादాలు', 'Tamil': 'நன்றி', 'Kannada': 'ಧನ್ಯವಾದ' },
    'please': { 'Spanish': 'por favor', 'French': 's\'il vous plaît', 'German': 'bitte', 'Russian': 'пожалуйста', 'Chinese': '请', 'Japanese': 'お願いします', 'Portuguese': 'por favor', 'Italian': 'per favore', 'Hindi': 'कृपया', 'Telugu': 'దయచేసి', 'Tamil': 'தயவுசெய்து', 'Kannada': 'ದಯವಿಟ್ಟು' },
    'yes': { 'Spanish': 'sí', 'French': 'oui', 'German': 'ja', 'Russian': 'да', 'Chinese': '是', 'Japanese': 'はい', 'Portuguese': 'sim', 'Italian': 'sì', 'Hindi': 'हाँ', 'Telugu': 'అవును', 'Tamil': 'ஆம்', 'Kannada': 'ಹೌದು' },
    'no': { 'Spanish': 'no', 'French': 'non', 'German': 'nein', 'Russian': 'нет', 'Chinese': '不', 'Japanese': 'いいえ', 'Portuguese': 'não', 'Italian': 'no', 'Hindi': 'नहीं', 'Telugu': 'లేదు', 'Tamil': 'இல்லை', 'Kannada': 'ಇಲ್ಲ' },
    'where is the bathroom': { 'Spanish': '¿dónde está el baño?', 'French': 'où est la salle de bain?', 'German': 'wo ist die toilette?', 'Russian': 'где туалет?', 'Chinese': '卫生间在哪里?', 'Japanese': 'トイレはどこですか?', 'Portuguese': 'onde fica o banheiro?', 'Italian': 'dov\'è il bagno?', 'Hindi': 'शौचालय कहाँ है?', 'Telugu': 'బాత్‌రూమ్ ఎక్కడ ఉంది?', 'Tamil': 'கழிவறை எங்கே உள்ளது?', 'Kannada': 'ಸ್ನಾನಗೃಹ ಎಲ್ಲಿ ಇದೆ?' },
    'how much': { 'Spanish': '¿cuánto?', 'French': 'combien?', 'German': 'wie viel?', 'Russian': 'сколько?', 'Chinese': '多少?', 'Japanese': 'いくら?', 'Portuguese': 'quanto?', 'Italian': 'quanto?', 'Hindi': 'कितना?', 'Telugu': 'ఎంత?', 'Tamil': 'எவ்வளவு?', 'Kannada': 'ಎಷ್ಟು?' },
    'water': { 'Spanish': 'agua', 'French': 'eau', 'German': 'wasser', 'Russian': 'вода', 'Chinese': '水', 'Japanese': '水', 'Portuguese': 'água', 'Italian': 'acqua', 'Hindi': 'पानी', 'Telugu': 'నీరు', 'Tamil': 'நீர்', 'Kannada': 'ನೀರು' },
    'food': { 'Spanish': 'comida', 'French': 'nourriture', 'German': 'essen', 'Russian': 'еда', 'Chinese': '食物', 'Japanese': '食べ物', 'Portuguese': 'comida', 'Italian': 'cibo', 'Hindi': 'खाना', 'Telugu': 'ఆహారం', 'Tamil': 'உணவு', 'Kannada': 'ಆಹಾರ' },
    'want': { 'Spanish': 'quiero', 'French': 'veux', 'German': 'will', 'Russian': 'хочу', 'Chinese': '想', 'Japanese': 'たい', 'Portuguese': 'quero', 'Italian': 'voglio', 'Hindi': 'चाहता हूँ', 'Telugu': 'కోరుకుంటున్న', 'Tamil': 'விரும்பும்', 'Kannada': 'ಬಯಸುತ್ತೇನೆ' },
    'go': { 'Spanish': 'voy', 'French': 'vais', 'German': 'gehe', 'Russian': 'иду', 'Chinese': '去', 'Japanese': 'いく', 'Portuguese': 'vou', 'Italian': 'vado', 'Hindi': 'जाता हूँ', 'Telugu': 'వెళ్లాను', 'Tamil': 'செல్கிறேன்', 'Kannada': 'ತೊರೆಯುತ್ತೇನೆ' },
    'to': { 'Spanish': 'a', 'French': 'à', 'German': 'zu', 'Russian': 'к', 'Chinese': '到', 'Japanese': 'へ', 'Portuguese': 'para', 'Italian': 'a', 'Hindi': 'को', 'Telugu': 'కు', 'Tamil': 'க்கு', 'Kannada': 'ಕ್ಕೆ' },
    'market': { 'Spanish': 'mercado', 'French': 'marché', 'German': 'markt', 'Russian': 'рынок', 'Chinese': '市场', 'Japanese': '市場', 'Portuguese': 'mercado', 'Italian': 'mercato', 'Hindi': 'बाजार', 'Telugu': 'మార్కెట్', 'Tamil': 'சந्தை', 'Kannada': 'ಮಾರುಕಟ್ಟೆ' },
    'hotel': { 'Spanish': 'hotel', 'French': 'hôtel', 'German': 'hotel', 'Russian': 'отель', 'Chinese': '酒店', 'Japanese': 'ホテル', 'Portuguese': 'hotel', 'Italian': 'hotel', 'Hindi': 'होटल', 'Telugu': 'హోటల్', 'Tamil': 'ஹோட்டல்', 'Kannada': 'ಹೋಟೆಲ್' },
    'want to go to market': { 'Spanish': 'quiero ir al mercado', 'French': 'veux aller au marché', 'German': 'möchte zum markt gehen', 'Russian': 'хочу пойти на рынок', 'Chinese': '想去市场', 'Japanese': '市場に行きたい', 'Portuguese': 'quero ir ao mercado', 'Italian': 'voglio andare al mercato', 'Hindi': 'बाजार जाना चाहता हूँ', 'Telugu': 'మార్కెట్‌కు వెళ్లాలనుకుంటున్నాను', 'Tamil': 'சந்தைக்கு செல்ல வேண்டும்', 'Kannada': 'ಮಾರುಕಟ್ಟೆಗೆ ಹೋಗಲು ಬಯಸುತ್ತೇನೆ' }
  };

  const lowerText = text.toLowerCase().trim();
  
  // Clean text for phrase matching (remove non-alphabetic chars but preserve spaces)
  const cleanText = lowerText.replace(/[^a-z\s]/g, '');

  // Sort phrases by length (longest first) to match longer phrases before shorter ones
  const sortedPhrases = Object.keys(fullTranslations).sort((a, b) => b.length - a.length);

  // Check for exact phrase matches
  for (const phrase of sortedPhrases) {
    if (cleanText === phrase) {
      return {
        audio: null,
        text: fullTranslations[phrase][normalizedLang] || text
      };
    }
  }

  // Check for partial phrase matches and replace them
  let result = cleanText;
  let foundMatch = false;
  
  for (const phrase of sortedPhrases) {
    // Simple substring check - if phrase is in the text
    if (result.includes(phrase)) {
      const translated = fullTranslations[phrase][normalizedLang];
      if (translated) {
        // Replace all occurrences of the phrase
        result = result.split(phrase).join(translated);
        foundMatch = true;
        // Don't break - continue to replace other phrases
      }
    }
  }
  
  if (foundMatch) {
    return {
      audio: null,
      text: result
    };
  }

  // Fallback: Word by word translation
  const words = cleanText.split(/\s+/).filter(w => w.length > 0);
  const translatedWords = words.map(word => {
    // Direct lookup for single words
    if (fullTranslations[word] && fullTranslations[word][normalizedLang]) {
      return fullTranslations[word][normalizedLang];
    }
    // Keep original if no translation found
    return word;
  });

  return {
    audio: null,
    text: translatedWords.join(' ')
  };
};

// Simple translation fallback using common word replacements
const translateGoogleStyle = (text: string, language: string): string => {
  const commonWords: { [key: string]: { [key: string]: string } } = {
    'market': {
      'Spanish': 'mercado',
      'French': 'marché',
      'German': 'markt',
      'Russian': 'рынок',
      'Chinese': '市场',
      'Japanese': '市場',
      'Portuguese': 'mercado',
      'Italian': 'mercato',
      'Hindi': 'बाजार',
      'Telugu': 'మార్కెట్',
      'Tamil': 'சந்தை',
      'Kannada': 'ಮಾರುಕಟ್ಟೆ'
    },
    'want': {
      'Spanish': 'quiero',
      'French': 'veux',
      'German': 'will',
      'Russian': 'хочу',
      'Chinese': '想',
      'Japanese': 'したい',
      'Portuguese': 'quero',
      'Italian': 'voglio',
      'Hindi': 'चाहता हूँ',
      'Telugu': 'కోరుకుంటున్న',
      'Tamil': 'விரும்பும்',
      'Kannada': 'ಬಯಸುತ್ತೇನೆ'
    },
    'food': {
      'Spanish': 'comida',
      'French': 'nourriture',
      'German': 'essen',
      'Russian': 'еда',
      'Chinese': '食物',
      'Japanese': '食べ物',
      'Portuguese': 'comida',
      'Italian': 'cibo',
      'Hindi': 'खाना',
      'Telugu': 'ఆహారం',
      'Tamil': 'உணவு',
      'Kannada': 'ಆಹಾರ'
    },
    'hotel': {
      'Spanish': 'hotel',
      'French': 'hôtel',
      'German': 'hotel',
      'Russian': 'отель',
      'Chinese': '酒店',
      'Japanese': 'ホテル',
      'Portuguese': 'hotel',
      'Italian': 'albergo',
      'Hindi': 'होटल',
      'Telugu': 'హోటల్',
      'Tamil': 'ஹோட்டல்',
      'Kannada': 'ಹೋಟೆಲ್'
    }
  };

  let result = text;
  const words = text.toLowerCase().split(' ');
  
  words.forEach((word, index) => {
    const cleanWord = word.replace(/[^a-z]/g, '');
    if (commonWords[cleanWord] && commonWords[cleanWord][language]) {
      result = result.replace(new RegExp(word, 'gi'), commonWords[cleanWord][language]);
    }
  });

  return result;
};

export const playBase64Audio = async (base64Audio: string) => {
  const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
  if (audioContext.state === 'suspended') await audioContext.resume();
  const audioBytes = decode(base64Audio);
  const audioBuffer = await decodeAudioData(audioBytes, audioContext, 24000, 1);
  const source = audioContext.createBufferSource();
  source.buffer = audioBuffer;
  source.connect(audioContext.destination);
  source.start();
};
