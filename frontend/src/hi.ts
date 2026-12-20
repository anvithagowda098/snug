/** Hindi text for everything the API sends in English: fix titles and steps, tips, breakdown labels, warnings, messages. */
import type { BreakdownItem, Fix, Room } from './types'
import type { Lang } from './i18n'

const FIX_HI: Record<string, { title: string; steps: string[] }> = {
  seal_window_gaps: {
    title: 'खिड़की की दरारें सील करें',
    steps: [
      'खिड़की बंद करें और फ़्रेम के आसपास रोशनी या ठंडी हवा आने की जगह ढूँढें।',
      'हर दरार पर फ़ोम वेदर-स्ट्रिप टेप लगाएँ (या अख़बार की पट्टियों के ऊपर काग़ज़ी टेप)।',
      'जो खिड़की दिन में खोलते हैं, उसका टेप आसानी से उखड़ने लायक रखें।',
    ],
  },
  door_towel: {
    title: 'दरवाज़े की दरार पर लपेटा हुआ तौलिया रखें',
    steps: ['पुराना तौलिया या चादर कसकर लपेटें।', 'रात को दरवाज़ा बंद करने के बाद इसे दरवाज़े के नीचे पूरी चौड़ाई में रखें।'],
  },
  door_draft_stopper: {
    title: 'दरवाज़े पर ड्राफ़्ट स्टॉपर लगाएँ',
    steps: [
      'चिपकने वाला या नीचे सरकाने वाला ड्राफ़्ट स्टॉपर ख़रीदें (हार्डवेयर की दुकान या ऑनलाइन)।',
      'इसे दरवाज़े की चौड़ाई जितना काटकर नीचे के किनारे पर लगाएँ।',
    ],
  },
  cover_vents: {
    title: 'बेकार वेंट और छेद ढकें',
    steps: [
      'बेकार एग्ज़ॉस्ट-फ़ैन के छेद, वेंट या टूटे शीशे ढूँढें।',
      'हर एक को गत्ते या प्लास्टिक शीट से ढकें और किनारों पर टेप लगाएँ।',
      'अगर आप ईंधन जलाने वाला कोई भी हीटर इस्तेमाल करते हैं, तो वेंट कभी न ढकें।',
    ],
  },
  bubble_wrap_glass: {
    title: 'शीशे पर बबल रैप चिपकाएँ',
    steps: [
      'हर शीशे के नाप का बबल रैप काटें।',
      'शीशे पर हल्का पानी छिड़कें और बबल वाली तरफ़ दबाकर चिपका दें। यह टिका रहता है और आसानी से उतर जाता है।',
    ],
  },
  insulation_film: {
    title: 'खिड़की पर इंसुलेशन फ़िल्म लगाएँ',
    steps: ['किट का डबल-साइडेड टेप खिड़की के फ़्रेम के चारों ओर लगाएँ।', 'उस पर फ़िल्म तानें और हेयर ड्रायर की गर्म हवा से कस दें।'],
  },
  thick_curtain: {
    title: 'मोटा पर्दा लगाएँ और रात में बंद रखें',
    steps: ['ऐसा मोटा पर्दा (या पुराना कंबल) लगाएँ जो खिड़की की चौखट से नीचे तक आए।', 'दिन में धूप आने दें; सूरज ढलते ही बंद कर दें।'],
  },
  thermocol_panel: {
    title: 'रात में खिड़की पर थर्मोकोल पैनल लगाएँ',
    steps: [
      'स्टेशनरी की दुकान से 25 मिमी की थर्मोकोल (EPS) शीट ख़रीदें।',
      'इसे खिड़की के फ़्रेम के अंदर कसकर बैठने लायक काटें।',
      'रात में लगाएँ; सुबह रोशनी के लिए निकाल दें।',
    ],
  },
  thermocol_ceiling: {
    title: 'छत पर थर्मोकोल लगाएँ',
    steps: [
      'छत के नाप जितनी 20–25 मिमी की थर्मोकोल शीटें ख़रीदें।',
      'डबल-साइडेड टेप या वॉशर वाले कुछ पेंचों से छत पर लगाएँ।',
      'इन्हें लाइट और पंखे से दूर रखें।',
    ],
  },
}

function groupOf(key: string) {
  const at = key.lastIndexOf('@')
  return at < 0 ? null : Number(key.slice(at + 1))
}

/** Hindi fix title with the same window-group suffix the API adds in English. */
export function fixTitle(f: Fix, room: Room, lang: Lang) {
  const hi = FIX_HI[f.id]
  if (lang === 'en' || !hi) return f.title
  const g = groupOf(f.key)
  if (g == null || !room.window_groups[g]) return hi.title
  if (room.window_groups.length > 1) return `${hi.title} (खिड़की समूह ${g + 1})`
  const n = room.window_groups[g].count
  return n > 1 ? `${hi.title} (${n} खिड़कियाँ)` : hi.title
}

export const fixSteps = (f: Fix, lang: Lang) => (lang === 'hi' && FIX_HI[f.id] ? FIX_HI[f.id].steps : f.what_to_do)

const TIPS_HI: Record<string, string> = {
  'Move the bed away from the window and the outside wall': 'बिस्तर को खिड़की और बाहरी दीवार से दूर रखें',
  'Open curtains to the sun by day, close them at sunset': 'दिन में पर्दे खोलकर धूप आने दें, सूरज ढलते ही बंद करें',
  'Layer bedding: a sheet under you stops cold from the mattress': 'बिस्तर की परतें बनाएँ: नीचे बिछी एक चादर गद्दे की ठंड रोकती है',
  'Fill a hot-water bottle before bed': 'सोने से पहले गर्म पानी की बोतल भर लें',
}
export const tipText = (t: { title: string; title_hi?: string }, lang: Lang) =>
  lang === 'hi' ? TIPS_HI[t.title] ?? t.title_hi ?? t.title : t.title

const WARN_HI: Record<string, string> = {
  combustion_co: 'अंगीठी, कोयले या गैस हीटर के साथ बंद कमरे में कभी न सोएँ। इससे कार्बन मोनोऑक्साइड से जान जा सकती है। खिड़की थोड़ी खुली रखें।',
}
export const warningText = (w: { code: string; message: string }, lang: Lang) => (lang === 'hi' ? WARN_HI[w.code] ?? w.message : w.message)

const ASSUMPTIONS_HI: Record<string, string> = {
  'All numbers are estimates from a simplified physics model, not measurements.': 'सभी आँकड़े एक सरल भौतिकी मॉडल के अनुमान हैं, माप नहीं।',
  'The room is modelled as one air-and-masonry node (lumped 1R1C) from 18:00 to 07:00.': 'शाम 6 से सुबह 7 बजे तक कमरे की हवा और दीवारों को एक ही इकाई (1R1C मॉडल) माना गया है।',
  'Material U-values and fix effects are engineering approximations.': 'सामग्री के U-मान और उपायों का असर इंजीनियरिंग के अनुमान हैं।',
  'Heat lost through the floor and to neighbouring rooms is ignored.': 'फ़र्श से और पड़ोसी कमरों में जाने वाली गर्मी नहीं गिनी गई है।',
  'Windows are assumed to be in outside walls; the door leads to a corridor unless marked as outside.': 'खिड़कियाँ बाहरी दीवारों में मानी गई हैं; दरवाज़ा गलियारे में खुलता माना गया है, जब तक आप "बाहर खुलता है" न चुनें।',
  "If you don't give an indoor temperature at 18:00, it is assumed to be 2 C above the day's mean outdoor temperature (or above the 18:00 outdoor temperature, if that is higher).": 'अगर आप शाम 6 बजे कमरे का तापमान नहीं देते, तो उसे दिन के औसत बाहरी तापमान से 2°C ज़्यादा माना जाता है (या शाम 6 बजे के बाहरी तापमान से, अगर वह ज़्यादा हो)।',
  'Each sleeping person adds about 70 W of heat; an electric heater is assumed to start at 20:00.': 'सोता हुआ हर व्यक्ति लगभग 70 W गर्मी देता है; बिजली का हीटर रात 8 बजे चालू माना गया है।',
  'Heat from angithi, coal, kerosene or gas heaters is not modelled.': 'अंगीठी, कोयले, केरोसिन या गैस हीटर की गर्मी मॉडल में शामिल नहीं है।',
  'The range comes from three scenarios that vary U-values, air leakage and thermal mass.': 'दायरा तीन स्थितियों से आता है, जिनमें U-मान, हवा का रिसाव और थर्मल मास बदले गए हैं।',
}
export const assumptionText = (a: string, lang: Lang) => (lang === 'hi' ? ASSUMPTIONS_HI[a] ?? a : a)

/** Hindi label for a "Where heat escapes" row, rebuilt from its id. */
export function breakdownLabel(it: BreakdownItem, room: Room, lang: Lang) {
  if (lang === 'en') return it.label
  const [kind, idx] = it.id.split(':')
  const winName = (i: number) => {
    const g = room.window_groups[i]
    if (room.window_groups.length > 1) return `खिड़की समूह ${i + 1}`
    return !g || g.count === 1 ? 'खिड़की' : `खिड़कियाँ (${g.count})`
  }
  switch (kind) {
    case 'base': return 'हवा का सामान्य रिसाव'
    case 'walls': return `बाहरी ${room.exterior_walls > 1 ? 'दीवारें' : 'दीवार'} (${room.exterior_walls})`
    case 'window': return `${winName(Number(idx))}: शीशा और फ़्रेम`
    case 'window_gap': return `${winName(Number(idx))}: दरारें`
    case 'roof': return 'छत'
    case 'door': return 'दरवाज़ा'
    case 'door_gap': return 'दरवाज़े के नीचे की दरार'
    case 'vents': return `खुले वेंट / छेद (${room.open_vents})`
    case 'safety_ventilation': return 'सुरक्षा के लिए ताज़ी हवा'
    default: return it.label
  }
}

/** Server and network messages in Hindi; unknown ones pass through unchanged. */
export function serverText(msg: string, lang: Lang) {
  if (lang === 'en') return msg
  const city = msg.match(/^We couldn't find '(.*)'(?: in India)?\. Try the nearest larger city\.$/)
  if (city) return `'${city[1]}' भारत में नहीं मिला। पास का कोई बड़ा शहर लिखें।`
  const failed = msg.match(/^Request failed \((\d+)\)\.$/)
  if (failed) return `कुछ गड़बड़ हुई (${failed[1]})। फिर कोशिश करें।`
  const known: Record<string, string> = {
    'Could not reach the server. Check your connection and try again.': 'सर्वर से जुड़ नहीं पाए। इंटरनेट जाँचकर फिर कोशिश करें।',
    "We couldn't reach Snug. Check your connection and try again.": 'Snug से जुड़ नहीं पाए। इंटरनेट जाँचकर फिर कोशिश करें।',
    "We couldn't save that. Check your connection and try again.": 'सेव नहीं हो पाया। इंटरनेट जाँचकर फिर कोशिश करें।',
    "that email address doesn't look right": 'यह ईमेल पता सही नहीं लगता।',
    'take the two readings at least 3 hours apart': 'दोनों रीडिंग में कम से कम 3 घंटे का अंतर रखें।',
    'Something went wrong on our side.': 'हमारी तरफ़ कुछ गड़बड़ हुई। थोड़ी देर बाद फिर कोशिश करें।',
  }
  return known[msg] ?? msg
}
