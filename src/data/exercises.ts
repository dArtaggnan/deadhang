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
  /** null: daha kolay bir basamağı yok */
  easier: string | null
  harder: string
  motion: Motion
}

export const EXERCISES: Exercise[] = [
  {
    id: 'duvar-sinavi', name: 'Duvar şınavı', nameEn: 'Wall push-up', category: 'push', difficulty: 1, equipment: 'none', measure: 'reps',
    primary: ['chest', 'triceps'], secondary: ['frontDelt'],
    steps: [
      'Duvara bir kol boyu uzakta dur, ellerini göğüs hizasında duvara koy.',
      'Karnını sık; baştan topuğa düz bir çizgi kur.',
      'Dirseklerini bükerek göğsünü duvara yaklaştır.',
      'Duvarı iterek kolların uzayana kadar geri dön.',
    ],
    mistakes: ['Belden bükülüp kalçayı geride bırakmak', 'Omuzları kulaklara çekmek'],
    easier: null, harder: 'egimli-sinav', motion: MOTIONS['duvar-sinavi'],
  },
  {
    id: 'egimli-sinav', name: 'Eğimli şınav', nameEn: 'Incline push-up', category: 'push', difficulty: 1, equipment: 'none', measure: 'reps',
    primary: ['chest', 'triceps'], secondary: ['frontDelt', 'abs'],
    steps: [
      'Ellerini kaymayan, sağlam bir sehpaya veya basamağa omuz genişliğinde koy.',
      'Ayaklarını geri al; baştan topuğa düz bir çizgi kur.',
      'Göğsünü sehpanın kenarına yaklaştır.',
      'İterek kolların uzayana kadar yüksel.',
    ],
    mistakes: ['Kalçanın aşağı sarkması', 'Göğüs yerine başı sehpaya uzatmak'],
    easier: 'duvar-sinavi', harder: 'diz-sinavi', motion: MOTIONS['egimli-sinav'],
  },
  {
    id: 'diz-sinavi', name: 'Diz şınavı', nameEn: 'Knee push-up', category: 'push', difficulty: 1, equipment: 'none', measure: 'reps',
    primary: ['chest', 'triceps'], secondary: ['frontDelt', 'abs'],
    steps: [
      'Dizlerini yere koy, ellerini omuzlarından biraz geniş aç.',
      'Omuzdan dize düz bir çizgi kur, kalçanı ve karnını sık.',
      'Göğsünü yere yaklaştır.',
      'Yeri iterek kolların uzayana kadar yüksel.',
    ],
    mistakes: ['Kalçayı geride bırakıp yalnızca kolları bükmek', 'Belin çukurlaşması'],
    easier: 'egimli-sinav', harder: 'sinav', motion: MOTIONS['diz-sinavi'],
  },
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
    id: 'genis-sinav', name: 'Geniş şınav', nameEn: 'Wide push-up', category: 'push', difficulty: 2, equipment: 'none', measure: 'reps',
    primary: ['chest'], secondary: ['frontDelt', 'triceps'],
    steps: [
      'Ellerini omuz genişliğinin yaklaşık iki katı aç, parmakların hafif dışa baksın.',
      'Karnını ve kalçanı sık; baştan topuğa düz bir çizgi kur.',
      'Dirseklerin ellerinin üstünde kalacak şekilde göğsünü yere yaklaştır.',
      'Göğsünü sıkarak yüksel.',
    ],
    mistakes: ['Elleri omuz ağrıtacak kadar açmak', 'Omuzları kulaklara çekmek'],
    easier: 'sinav', harder: 'archer-sinav', motion: MOTIONS['genis-sinav'],
  },
  {
    id: 'elmas-sinav', name: 'Elmas şınav', nameEn: 'Diamond push-up', category: 'push', difficulty: 3, equipment: 'none', measure: 'reps',
    primary: ['triceps'], secondary: ['chest', 'frontDelt'],
    steps: [
      'Ellerini göğsünün altında birleştir; baş ve işaret parmakların elmas şekli çizsin.',
      'Karnını ve kalçanı sık; baştan topuğa düz bir çizgi kur.',
      'Dirseklerini gövdene yakın tutarak göğsünü ellerine indir.',
      'Arka kolunla iterek kolların uzayana kadar yüksel.',
    ],
    mistakes: ['Dirseklerin yana açılması', 'Elleri yüzün altına koymak'],
    easier: 'sinav', harder: 'archer-sinav', motion: MOTIONS['elmas-sinav'],
  },
  {
    id: 'decline-sinav', name: 'Decline şınav', nameEn: 'Decline push-up', category: 'push', difficulty: 3, equipment: 'none', measure: 'reps',
    primary: ['chest', 'frontDelt'], secondary: ['triceps', 'abs'],
    steps: [
      'Ayak uçlarını kaymayan, sağlam bir sehpaya koy, ellerin yerde olsun.',
      'Karnını ve kalçanı sık; baştan topuğa düz bir çizgi kur.',
      'Göğsünü kontrollü biçimde yere yaklaştır.',
      'Yeri iterek kolların uzayana kadar yüksel.',
    ],
    mistakes: ['Belin çukurlaşması', 'Başın önce yere inmesi'],
    easier: 'sinav', harder: 'pike-sinav', motion: MOTIONS['decline-sinav'],
  },
  {
    id: 'archer-sinav', name: 'Archer şınav', nameEn: 'Archer push-up', category: 'push', difficulty: 4, equipment: 'none', measure: 'reps',
    primary: ['chest', 'triceps'], secondary: ['frontDelt'],
    steps: [
      'Ellerini omuzlarından çok daha geniş aç, ayaklarını biraz ayır.',
      'Gövdeni bir elinin üstüne kaydırarak in; öbür kolun düz kalsın.',
      'Çalışan kolunla iterek ortaya dön.',
      'Aynısını öbür yana yap; her yan bir tekrar sayılır.',
    ],
    mistakes: ['Kalçanın dönmesi', 'Uzanan kolla da itmek'],
    easier: 'genis-sinav', harder: 'pseudo-planche-sinav', motion: MOTIONS['archer-sinav'],
  },
  {
    id: 'pike-sinav', name: 'Pike şınav', nameEn: 'Pike push-up', category: 'push', difficulty: 3, equipment: 'none', measure: 'reps',
    primary: ['frontDelt', 'triceps'], secondary: ['traps', 'chest'],
    steps: [
      'Şınav duruşundan ayaklarını ellerine yaklaştır, kalçanı yukarı kaldır.',
      'Kollarını ve sırtını tek çizgi yap; dizlerini gerekirse hafif bük.',
      'Dirseklerini bükerek başını ellerinin biraz önüne indir.',
      'Omuzlarınla iterek kolların uzayana kadar yüksel.',
    ],
    mistakes: ['Kalçanın inip hareketin normal şınava dönmesi', 'Dirseklerin yana açılması'],
    easier: 'decline-sinav', harder: 'amuda-durus', motion: MOTIONS['pike-sinav'],
  },
  {
    id: 'bench-dip', name: 'Bench dip', nameEn: 'Bench dip', category: 'push', difficulty: 2, equipment: 'none', measure: 'reps',
    primary: ['triceps'], secondary: ['frontDelt', 'chest'],
    steps: [
      'Kaymayan, sağlam bir sehpanın önünde ellerini kenara koy, ayaklarını öne al.',
      'Kalçanı sehpanın hemen önüne kaydır, omuzlarını aşağıda tut.',
      'Dirseklerini arkaya bükerek üst kolların yere yaklaşana kadar in.',
      'Ellerinle iterek kolların uzayana kadar yüksel.',
    ],
    mistakes: ['Kalçayı sehpadan uzaklaştırmak', 'Omuz öne kayacak kadar derin inmek'],
    easier: 'egimli-sinav', harder: 'paralel-dip', motion: MOTIONS['bench-dip'],
  },
  {
    id: 'paralel-dip', name: 'Paralel dip', nameEn: 'Parallel bar dip', category: 'push', difficulty: 3, equipment: 'parallel', measure: 'reps',
    primary: ['triceps', 'chest'], secondary: ['frontDelt'],
    steps: [
      'Barları kavra, kolların düz ve omuzların aşağıda olacak şekilde yüksel.',
      'Gövdeni hafif öne eğ, dizlerini arkaya bük.',
      'Dirseklerin yaklaşık 90 derece olana kadar kontrollü in.',
      'Barları iterek kolların uzayana kadar yüksel.',
    ],
    mistakes: ['Bacaklarla sallanmak', 'Omuzların kulaklara kalkması'],
    easier: 'bench-dip', harder: 'pseudo-planche-sinav', motion: MOTIONS['paralel-dip'],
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
  'pseudo-planche-sinav': 'Pseudo planche şınav', 'amuda-durus': 'Duvarda amuda duruş', 'negatif-barfiks': 'Negatif barfiks', 'genis-barfiks': 'Geniş barfiks',
  'duvar-oturusu': 'Duvar oturuşu', 'jump-squat': 'Jump squat', 'bird-dog': 'Bird dog', 'hollow-hold': 'Hollow hold',
  'geri-lunge': 'Geri lunge', 'bulgarian-split-squat': 'Bulgarian split squat', 'dead-bug': 'Dead bug',
  'asili-bacak-kaldirma': 'Asılı bacak kaldırma',
}

export const exerciseById = (id: string) => EXERCISES.find((e) => e.id === id)
export const exerciseName = (id: string) => exerciseById(id)?.name ?? UPCOMING[id]
