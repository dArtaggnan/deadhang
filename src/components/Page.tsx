import type { ReactNode } from 'react'
import { Icon } from './Icon'

/** Alt ekranların ortak çatısı: geri bağlantısı ve başlık. */
export const Page = ({ title, back, children }: { title: string; back: string; children: ReactNode }) => (
  <main className="page">
    <header className="page-head">
      <a className="icon-button" href={`#${back}`} aria-label="Geri">
        <Icon name="back" />
      </a>
      <h1>{title}</h1>
    </header>
    {children}
  </main>
)
