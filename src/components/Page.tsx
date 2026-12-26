import type { ReactNode } from 'react'
import { Icon } from './Icon'

/** Alt ekranların ortak çatısı: siyah üst alan, geri bağlantısı ve başlık. */
export const Page = ({ title, subtitle, back, wide, children }: {
  title: string
  subtitle?: string
  back?: string
  wide?: boolean
  children: ReactNode
}) => (
  <>
    <header className="hero">
      <div className="hero-row">
        {back && (
          <a className="icon-button" href={`#${back}`} aria-label="Geri">
            <Icon name="back" />
          </a>
        )}
        <div>
          <h1>{title}</h1>
          {subtitle && <p>{subtitle}</p>}
        </div>
      </div>
    </header>
    <main className={wide ? 'page' : 'page narrow'}>{children}</main>
  </>
)
