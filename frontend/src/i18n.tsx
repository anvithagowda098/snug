import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

export type Lang = 'en' | 'hi'
const KEY = 'snug.lang'

function initialLang(): Lang {
  const q = new URLSearchParams(window.location.search).get('lang')
  if (q === 'hi' || q === 'en') return q
  try {
    const s = window.localStorage.getItem(KEY)
    if (s === 'hi' || s === 'en') return s
  } catch { /* storage blocked: fall through */ }
  return navigator.language?.toLowerCase().startsWith('hi') ? 'hi' : 'en'
}

const Ctx = createContext<{ lang: Lang; setLang: (l: Lang) => void }>({ lang: 'en', setLang: () => {} })

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(initialLang)
  useEffect(() => {
    document.documentElement.lang = lang
    try { window.localStorage.setItem(KEY, lang) } catch { /* ignore */ }
    const u = new URL(window.location.href)
    if (lang === 'hi') u.searchParams.set('lang', 'hi'); else u.searchParams.delete('lang')
    window.history.replaceState(window.history.state, '', u.toString())
  }, [lang])
  return <Ctx.Provider value={{ lang, setLang }}>{children}</Ctx.Provider>
}

export const useLang = () => useContext(Ctx)

/** t(english, hindi): picks the string (or JSX) for the current language. */
export function useT() {
  const { lang } = useLang()
  return function t<T>(en: T, hi: T): T { return lang === 'hi' ? hi : en }
}

/** Clock label: "6 pm" in English, "शाम 6" in Hindi. Accepts fractional hours (22.5 = 10:30). */
export function clockLabel(h: number, lang: Lang, withMinutes = false) {
  const hh = Math.floor(h) % 24
  const mm = Math.round((h % 1) * 60)
  const h12 = hh % 12 === 0 ? 12 : hh % 12
  const time = withMinutes ? `${h12}:${String(mm).padStart(2, '0')}` : String(h12)
  if (lang === 'en') return `${time} ${hh >= 12 ? 'pm' : 'am'}`
  const part = hh >= 4 && hh < 12 ? 'सुबह' : hh >= 12 && hh < 17 ? 'दोपहर' : hh >= 17 && hh < 20 ? 'शाम' : 'रात'
  return `${part} ${time}`
}
