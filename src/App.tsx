import { useEffect, useRef } from 'react'
import { ToastProvider } from './components/Toast'
import { hasTabs, Tabs } from './components/Tabs'
import { UpdateBanner } from './components/UpdateBanner'
import { useRoute } from './router'
import { GoalForm } from './screens/GoalForm'
import { Goals } from './screens/Goals'
import { History } from './screens/History'
import { MoveDetail } from './screens/MoveDetail'
import { Moves, movesView } from './screens/Moves'
import { NewGoal } from './screens/NewGoal'
import { PlanDay } from './screens/PlanDay'
import { Preview } from './screens/Preview'
import { PersonalPlan, ProfileForm, ProfileScreen } from './screens/Profile'
import { Program, Templates } from './screens/Program'
import { RemindersScreen } from './screens/Reminders'
import { SessionScreen } from './screens/Session'
import { Settings } from './screens/Settings'
import { SummaryScreen } from './screens/Summary'
import { Today } from './screens/Today'
import { useToday } from './useToday'

export function App() {
  const route = useRoute()
  const today = useToday()
  const previous = useRef(route)
  useEffect(() => {
    const back = route === '/hareketler' && previous.current.startsWith('/hareketler/')
    previous.current = route
    // Süslü parantez şart: scrollTo yeni tarayıcılarda Promise döndürür, React bunu temizleme işlevi sanır.
    window.scrollTo(0, back ? movesView.scroll : 0)
  }, [route])

  const [, section, id, preset] = route.split('/')
  let screen = <Today today={today} />
  if (section === 'hareketler') screen = id ? <MoveDetail key={id} id={id} /> : <Moves />
  if (section === 'program') {
    if (!id) screen = <Program today={today} />
    else if (id === 'hazir') screen = <Templates today={today} />
    else screen = <PlanDay key={id} weekday={Number(id)} today={today} />
  }
  if (section === 'gecmis') screen = <History today={today} />
  if (section === 'profil') {
    if (id === 'bilgiler') screen = <ProfileForm today={today} />
    else if (id === 'plan') screen = <PersonalPlan today={today} />
    else screen = <ProfileScreen today={today} />
  }
  if (section === 'antrenman') screen = <SessionScreen />
  if (section === 'ozet' && id) screen = <SummaryScreen key={id} id={id} today={today} />
  if (section === 'onizleme') screen = <Preview still={id === 'pozlar'} />
  if (section === 'ayarlar') screen = <Settings today={today} />
  if (section === 'hatirlatmalar') screen = <RemindersScreen today={today} />
  if (section === 'hedefler') {
    if (!id) screen = <Goals today={today} />
    else if (id !== 'yeni') screen = <GoalForm key={id} goalId={id} today={today} />
    else if (preset) screen = <GoalForm key={preset} presetKey={preset} today={today} />
    else screen = <NewGoal />
  }

  return (
    <ToastProvider>
      <UpdateBanner hidden={section === 'antrenman'} />
      {screen}
      {hasTabs(route) && <Tabs route={route} />}
    </ToastProvider>
  )
}
