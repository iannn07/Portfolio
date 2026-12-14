'use client'

import { useTheme } from 'next-themes'
import { useClientValue } from '@/hooks/use-client-value'

const inBrowser = () => true

export default function ThemeToggle() {
  const { theme, setTheme } = useTheme()
  if (!useClientValue(inBrowser)) return null

  const next = theme === 'dark' ? 'light' : 'dark'
  return (
    <button
      type="button"
      className="btn"
      aria-label={`Switch to ${next} theme`}
      onClick={() => setTheme(next)}
    >
      {next === 'light' ? 'Light' : 'Dark'}
    </button>
  )
}
