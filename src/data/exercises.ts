import type { Muscle } from '../skeleton/muscles'
import type { Motion } from '../skeleton/motion'
import { MOTIONS } from './motions'

export const CATEGORIES = {
  push: 'İtiş', pull: 'Çekiş', legs: 'Bacak', core: 'Karın ve core', cardio: 'Kardiyo', mobility: 'Isınma ve esneme',
} as const
export const EQUIPMENT = { none: 'Ekipmansız', bar: 'Barfiks barı', parallel: 'Paralel bar' } as const

export interface Exercise {
  id: string
  name: string
  nameEn: string
  category: keyof typeof CATEGORIES
  primary: Muscle[]
  secondary: Muscle[]
  difficulty: 1 | 2 | 3 | 4 | 5
  equipment: keyof typeof EQUIPMENT
  measure: 'reps' | 'seconds'
  steps: string[]
  mistakes: [string, string]
  easier: string
  harder: string
  motion: Motion
}

export const EXERCISES: Exercise[] = [
  {
    id: 'sinav', name: 'Şınav', nameEn: 'Push-up', category: 'push', difficulty: 2, equipment: 'none', measure: 'reps',
    primary: ['chest', 'triceps'], secondary: ['frontDelt', 'abs'],
    steps: [
      'Ellerini omuzlarından biraz geniş aç, parmakların öne baksın.',
      'Karnını ve kalçanı sık; baştan topuğa düz bir çizgi kur.',
      'Dirseklerin gövdene yaklaşık 45 derece açıyla göğsünü yere yaklaştır.',
      'Yeri iterek kolların uzayana kadar yüksel.',
    ],
    mistakes: ['Kalçanın düşmesi veya havaya kalkması', 'Dirsekleri yana doğru tam açmak'],
    easier: 'diz-sinavi', harder: 'elmas-sinav', motion: MOTIONS.sinav,
  },
  {
    id: 'barfiks', name: 'Barfiks', nameEn: 'Pull-up', category: 'pull', difficulty: 3, equipment: 'bar', measure: 'reps',
    primary: ['lats', 'biceps'], secondary: ['traps', 'rearDelt', 'forearm'],
    steps: [
      'Barı omuzdan geniş, avuçların karşıya bakacak şekilde kavra.',
      'Kolların uzunken omuzlarını kulaklarından uzaklaştır.',
      'Dirseklerini aşağı çekerek çeneni barın üstüne çıkar.',
      'Kontrollü biçimde kolların uzayana kadar in.',
    ],
    mistakes: ['Bacaklarla sallanıp hız almak', 'Aşağıda kolları tam uzatmamak'],
    easier: 'negatif-barfiks', harder: 'genis-barfiks', motion: MOTIONS.barfiks,
  },
  {
    id: 'squat', name: 'Squat', nameEn: 'Bodyweight squat', category: 'legs', difficulty: 1, equipment: 'none', measure: 'reps',
    primary: ['quads', 'glutes'], secondary: ['hamstrings', 'lowerBack'],
    steps: [
      'Ayaklarını omuz genişliğinde aç, parmak uçların hafif dışa baksın.',
      'Kollarını öne uzatırken kalçanı geriye ve aşağı indir.',
      'Uyluğun yere paralel olana kadar in, topukların yerde kalsın.',
      'Ayağının tamamıyla yeri iterek kalk.',
    ],
    mistakes: ['Topukların yerden kalkması', 'Dizlerin içe çökmesi'],
    easier: 'duvar-oturusu', harder: 'jump-squat', motion: MOTIONS.squat,
  },
  {
    id: 'plank', name: 'Plank', nameEn: 'Forearm plank', category: 'core', difficulty: 2, equipment: 'none', measure: 'seconds',
    primary: ['abs', 'obliques'], secondary: ['frontDelt', 'glutes'],
    steps: [
      'Dirseklerini omuzlarının altına koy, önkollarını yere yasla.',
      'Ayak uçlarına yüksel; baştan topuğa düz bir çizgi kur.',
      'Karnını ve kalçanı sık, sakin nefes alarak bekle.',
    ],
    mistakes: ['Belin çukurlaşması', 'Nefesi tutmak'],
    easier: 'bird-dog', harder: 'hollow-hold', motion: MOTIONS.plank,
  },
  {
    id: 'lunge', name: 'Lunge', nameEn: 'Forward lunge', category: 'legs', difficulty: 2, equipment: 'none', measure: 'reps',
    primary: ['quads', 'glutes'], secondary: ['hamstrings', 'calves'],
    steps: [
      'Ayakların kalça genişliğinde, dik dur.',
      'Bir ayağınla öne uzun bir adım at.',
      'Arka dizin yere yaklaşana kadar dik gövdeyle in.',
      'Öndeki ayağınla yeri iterek başlangıca dön, sonra bacak değiştir.',
    ],
    mistakes: ['Kısa adım atıp öndeki topuğu kaldırmak', 'Gövdeyi öne düşürmek'],
    easier: 'geri-lunge', harder: 'bulgarian-split-squat', motion: MOTIONS.lunge,
  },
  {
    id: 'leg-raise', name: 'Leg raise', nameEn: 'Lying leg raise', category: 'core', difficulty: 2, equipment: 'none', measure: 'reps',
    primary: ['abs', 'hipFlexor'], secondary: ['quads'],
    steps: [
      'Sırtüstü uzan, kollarını gövdenin yanında yere koy.',
      'Belini yere bastır ve bacaklarını birleştir.',
      'Bacaklarını dik olana kadar kaldır.',
      'Belin yerden ayrılmadan yavaşça indir; topukların yere değmeden dur.',
    ],
    mistakes: ['Bacakları indirirken belin yerden kalkması', 'Bacakları hızla düşürmek'],
    easier: 'dead-bug', harder: 'asili-bacak-kaldirma', motion: MOTIONS['leg-raise'],
  },
]

/** 4. aşamada eklenecek hareketlerden, şimdiden alternatif olarak geçenler. */
const UPCOMING: Record<string, string> = {
  'diz-sinavi': 'Diz şınavı', 'elmas-sinav': 'Elmas şınav', 'negatif-barfiks': 'Negatif barfiks', 'genis-barfiks': 'Geniş barfiks',
  'duvar-oturusu': 'Duvar oturuşu', 'jump-squat': 'Jump squat', 'bird-dog': 'Bird dog', 'hollow-hold': 'Hollow hold',
  'geri-lunge': 'Geri lunge', 'bulgarian-split-squat': 'Bulgarian split squat', 'dead-bug': 'Dead bug',
  'asili-bacak-kaldirma': 'Asılı bacak kaldırma',
}

export const exerciseById = (id: string) => EXERCISES.find((e) => e.id === id)
export const exerciseName = (id: string) => exerciseById(id)?.name ?? UPCOMING[id]
