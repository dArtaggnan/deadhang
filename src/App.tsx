import { useEffect } from 'react'
import { ToastProvider } from './components/Toast'
import { UpdateBanner } from './components/UpdateBanner'
import { useRoute } from './router'
import { GoalForm } from './screens/GoalForm'
import { Goals } from './screens/Goals'
import { NewGoal } from './screens/NewGoal'
import { Settings } from './screens/Settings'
import { Today } from './screens/Today'
import { useToday } from './useToday'

export function App() {
  const route = useRoute()
  const today = useToday()
  useEffect(() => {
    // Süslü parantez şart: scrollTo yeni tarayıcılarda Promise döndürür, React bunu temizleme işlevi sanır.
    window.scrollTo(0, 0)
  }, [route])

  const [, section, id, preset] = route.split('/')
  let screen = <Today today={today} />
  if (section === 'ayarlar') screen = <Settings today={today} />
  if (section === 'hedefler') {
    if (!id) screen = <Goals today={today} />
    else if (id !== 'yeni') screen = <GoalForm key={id} goalId={id} today={today} />
    else if (preset) screen = <GoalForm key={preset} presetKey={preset} today={today} />
    else screen = <NewGoal />
  }

  return (
    <ToastProvider>
      <UpdateBanner />
      {screen}
    </ToastProvider>
  )
}
