import React from 'react'
import { useTranslation } from 'react-i18next'
import { useTheme } from '../components/ui/theme-provider'
import { Button } from '../components/ui/button'
import { Link } from 'react-router-dom'
import { Home, ArrowRight } from 'lucide-react'

export default function NotFound() {
  const { t } = useTranslation()
  const { theme } = useTheme()
  const [systemDark, setSystemDark] = React.useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false
    return window.matchMedia('(prefers-color-scheme: dark)').matches
  })
  React.useEffect(() => {
    if (!window.matchMedia) return
    const mql = window.matchMedia('(prefers-color-scheme: dark)')
    const handler = (e) => setSystemDark(e.matches)
    if (mql.addEventListener) mql.addEventListener('change', handler)
    else mql.addListener(handler)
    return () => {
      if (mql.removeEventListener) mql.removeEventListener('change', handler)
      else mql.removeListener(handler)
    }
  }, [])

  const isDark = theme === 'dark' || (theme === 'system' && systemDark)
  const src = isDark ? '/404-dark.svg' : '/404.svg'

  return (
    <div className={`h-screen overflow-hidden ${isDark ? 'bg-[#0b1220]' : 'bg-white'}`}>
      <div className="mx-auto max-w-[980px] px-6 pt-8 pb-6 sm:pt-12 sm:pb-8">
        <div className="w-full max-w-2xl mx-auto text-center flex flex-col items-center gap-4">
          <object
            data={src}
            type="image/svg+xml"
            className="w-full max-w-[560px] h-auto max-h-[48vh] sm:max-h-[56vh]"
            aria-label="404 - Not Found illustration"
          >
            <img src={src} alt="404 - Not Found" className="w-full max-w-[560px] max-h-[48vh] sm:max-h-[56vh]" />
          </object>

          <div className="flex flex-col gap-3">
            <h1 className={`text-3xl sm:text-4xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-gray-900'}`}>
              {t('notFound.title')}
            </h1>
            <p className={`text-sm sm:text-base ${isDark ? 'text-gray-400' : 'text-gray-600'}`}>
              {t('notFound.description')}
            </p>
          </div>

          <div className="mt-2 flex flex-col sm:flex-row items-center gap-3">
            <Button asChild size="lg">
              <Link to="/" aria-label={t('notFound.backToHome')}>
                <Home className="size-5" aria-hidden="true" />
                {t('notFound.backToHome')}
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link to="/chat" aria-label={t('notFound.openChat')}>
                {t('notFound.openChat')}
                <ArrowRight className="size-5 rtl:rotate-180" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}
