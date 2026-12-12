/** The page's colour theme: dark unless the visitor has chosen light on this device. */

export type Theme = 'dark' | 'light'

const STORAGE_KEY = 'hilalproof-theme'

/** The visitor's saved choice, or dark when there is none or storage is unavailable. */
export function savedTheme(): Theme {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

/** Show a theme now. The stylesheet reads it from the page's root element. */
export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme
}

/** Show a theme and remember it for the next visit. */
export function chooseTheme(theme: Theme): void {
  applyTheme(theme)
  try {
    window.localStorage.setItem(STORAGE_KEY, theme)
  } catch {
    // Private browsing can refuse storage. The choice then lasts for this visit only.
  }
}
