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
  /** null: daha zor bir basamağı yok */
  harder: string | null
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
    id: 'pseudo-planche-sinav', name: 'Pseudo planche şınav', nameEn: 'Pseudo planche push-up', category: 'push', difficulty: 5, equipment: 'none', measure: 'reps',
    primary: ['chest', 'frontDelt'], secondary: ['triceps', 'abs'],
    steps: [
      'Şınav pozisyonunda ellerini bel hizasına al, parmaklarını yana veya ayaklarına çevir.',
      'Omuzlarını ellerinin önüne taşı, karnını ve kalçanı sık.',
      'Bu eğimi bozmadan göğsünü yere yaklaştır.',
      'Omuzların önde kalarak kolların uzayana kadar it.',
    ],
    mistakes: ['İtişte omuzları geriye kaçırmak', 'Belin çukurlaşması'],
    easier: 'archer-sinav', harder: 'tuck-planche', motion: MOTIONS['pseudo-planche-sinav'],
  },
  {
    id: 'amuda-durus', name: 'Duvarda amuda duruş', nameEn: 'Wall handstand hold', category: 'push', difficulty: 4, equipment: 'none', measure: 'seconds',
    primary: ['frontDelt', 'traps'], secondary: ['triceps', 'abs'],
    steps: [
      'Ellerini duvardan yaklaşık bir karış uzağa, omuz genişliğinde yere koy.',
      'Bir bacağını savurarak ayaklarını duvara çık; sırtın duvara dönük olsun.',
      'Yeri iterek omuzlarını kulaklarına doğru yükselt, karnını sık.',
      'Süre bitince bacaklarını tek tek ve kontrollü indir.',
    ],
    mistakes: ['Belin fazla çukurlaşması', 'Dirseklerin bükülmesi'],
    easier: 'pike-sinav', harder: 'pseudo-planche-sinav', motion: MOTIONS['amuda-durus'],
  },
  {
    id: 'dead-hang', name: 'Dead hang', nameEn: 'Dead hang', category: 'pull', difficulty: 1, equipment: 'bar', measure: 'seconds',
    primary: ['forearm', 'lats'], secondary: ['rearDelt'],
    steps: [
      'Barı omuz genişliğinde, avuçların karşıya bakacak şekilde kavra.',
      'Ayaklarını yerden kes, kollarını tamamen uzat.',
      'Sallanmadan asılı kal ve düzenli nefes al.',
    ],
    mistakes: ['Barı yalnızca parmak uçlarıyla tutmak', 'Nefesi tutmak'],
    easier: null, harder: 'scapular-pull-up', motion: MOTIONS['dead-hang'],
  },
  {
    id: 'scapular-pull-up', name: 'Scapular pull-up', nameEn: 'Scapular pull-up', category: 'pull', difficulty: 2, equipment: 'bar', measure: 'reps',
    primary: ['traps', 'lats'], secondary: ['forearm', 'rearDelt'],
    steps: [
      'Barda kolların düz, omuzların gevşek asıl.',
      'Dirseklerini bükmeden kürek kemiklerini aşağı ve birbirine doğru çek.',
      'Göğsün hafif yükselince kısa bir an dur.',
      'Omuzlarını yavaşça bırakıp başlangıca dön.',
    ],
    mistakes: ['Dirsekleri bükerek çekmek', 'Bacaklardan sallanarak hız almak'],
    easier: 'dead-hang', harder: 'avustralya-barfiksi', motion: MOTIONS['scapular-pull-up'],
  },
  {
    id: 'avustralya-barfiksi', name: 'Avustralya barfiksi', nameEn: 'Australian pull-up', category: 'pull', difficulty: 2, equipment: 'bar', measure: 'reps',
    primary: ['lats', 'biceps'], secondary: ['rearDelt', 'traps', 'forearm'],
    steps: [
      'Bel hizasındaki sağlam bir barı omuzdan biraz geniş kavra.',
      'Topukların yerde, barın altında düz bir gövdeyle asıl.',
      'Kürek kemiklerini sıkarak göğsünü bara çek.',
      'Kolların uzayana kadar yavaşça in.',
    ],
    mistakes: ['Kalçayı düşürmek', 'Göğüs yerine çeneyi bara uzatmak'],
    easier: 'scapular-pull-up', harder: 'negatif-barfiks', motion: MOTIONS['avustralya-barfiksi'],
  },
  {
    id: 'negatif-barfiks', name: 'Negatif barfiks', nameEn: 'Negative pull-up', category: 'pull', difficulty: 2, equipment: 'bar', measure: 'reps',
    primary: ['lats', 'biceps'], secondary: ['traps', 'rearDelt', 'forearm'],
    steps: [
      'Basamağa çık, barı omuzdan biraz geniş kavra.',
      'Basamaktan destek alarak çeneni barın üstüne çıkar.',
      'Kendini 3-5 saniyede, kontrollü biçimde aşağı indir.',
      'Kolların uzayınca ayaklarını basamağa koy ve yeniden başla.',
    ],
    mistakes: ['Son bölümde kendini bırakmak', 'Omuzları kulaklara çekmek'],
    easier: 'avustralya-barfiksi', harder: 'chin-up', motion: MOTIONS['negatif-barfiks'],
  },
  {
    id: 'chin-up', name: 'Chin-up', nameEn: 'Chin-up', category: 'pull', difficulty: 3, equipment: 'bar', measure: 'reps',
    primary: ['biceps', 'lats'], secondary: ['rearDelt', 'forearm'],
    steps: [
      'Barı omuz genişliğinde, avuçların yüzüne bakacak şekilde kavra.',
      'Omuzlarını aşağı çek, karnını sık.',
      'Dirseklerini önünden aşağı çekerek çeneni barın üstüne çıkar.',
      'Kolların uzayana kadar yavaşça in.',
    ],
    mistakes: ['Yarım inip kolları tam uzatmamak', 'Bacaklarla hız almak'],
    easier: 'negatif-barfiks', harder: 'barfiks', motion: MOTIONS['chin-up'],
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
    easier: 'chin-up', harder: 'genis-barfiks', motion: MOTIONS.barfiks,
  },
  {
    id: 'genis-barfiks', name: 'Geniş barfiks', nameEn: 'Wide-grip pull-up', category: 'pull', difficulty: 4, equipment: 'bar', measure: 'reps',
    primary: ['lats', 'rearDelt'], secondary: ['traps', 'biceps', 'forearm'],
    steps: [
      'Barı omuzlarından belirgin biçimde geniş, avuçların karşıya bakacak şekilde kavra.',
      'Kürek kemiklerini aşağı çekerek başla.',
      'Dirseklerini yanlardan aşağı indirerek çeneni barın üstüne çıkar.',
      'Kontrollü biçimde başlangıca in.',
    ],
    mistakes: ['Barı omuzları zorlayacak kadar geniş tutmak', 'Yarım tekrar yapmak'],
    easier: 'barfiks', harder: 'l-sit-barfiks', motion: MOTIONS['genis-barfiks'],
  },
  {
    id: 'l-sit-barfiks', name: 'L-sit barfiks', nameEn: 'L-sit pull-up', category: 'pull', difficulty: 4, equipment: 'bar', measure: 'reps',
    primary: ['lats', 'abs'], secondary: ['biceps', 'hipFlexor', 'quads'],
    steps: [
      'Barda asıl, bacaklarını düz biçimde öne, kalça hizasına kaldır.',
      'Karnını sık, bacaklarını yere paralel tut.',
      'Bacakların düşmeden çeneni barın üstüne çek.',
      'Aynı duruşu koruyarak yavaşça in.',
    ],
    mistakes: ['Çekerken bacakları düşürmek', 'Bacakları savurarak hız almak'],
    easier: 'barfiks', harder: 'archer-barfiks', motion: MOTIONS['l-sit-barfiks'],
  },
  {
    id: 'archer-barfiks', name: 'Archer barfiks', nameEn: 'Archer pull-up', category: 'pull', difficulty: 5, equipment: 'bar', measure: 'reps',
    primary: ['lats', 'biceps'], secondary: ['traps', 'rearDelt', 'forearm'],
    steps: [
      'Barı geniş barfiksten biraz daha geniş kavra.',
      'Bir eline doğru çek; öbür kolun bar boyunca düz uzansın.',
      'Çenen elinin hizasına gelince kısa bir an dur.',
      'Yavaşça in, sonra diğer yana çek.',
    ],
    mistakes: ['Düz kalması gereken kolu bükmek', 'İnerken gövdeyi savurmak'],
    easier: 'genis-barfiks', harder: null, motion: MOTIONS['archer-barfiks'],
  },
  {
    id: 'duvar-oturusu', name: 'Duvar oturuşu', nameEn: 'Wall sit', category: 'legs', difficulty: 1, equipment: 'none', measure: 'seconds',
    primary: ['quads'], secondary: ['glutes'],
    steps: [
      'Sırtını duvara yasla, ayaklarını duvardan iki ayak boyu öne al.',
      'Uylukların yere paralel olana kadar duvardan kayarak in.',
      'Dizlerin bileklerinin üstünde, ağırlığın topuklarında olsun.',
      'Düzenli nefes alarak süreyi tamamla, sonra kayarak yüksel.',
    ],
    mistakes: ['Elleri uyluklara bastırmak', 'Dizlerin ayak ucunu geçmesi'],
    easier: null, harder: 'squat', motion: MOTIONS['duvar-oturusu'],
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
    id: 'sumo-squat', name: 'Sumo squat', nameEn: 'Sumo squat', category: 'legs', difficulty: 1, equipment: 'none', measure: 'reps',
    primary: ['quads', 'glutes'], secondary: ['calves'],
    steps: [
      'Ayaklarını omuzdan belirgin biçimde geniş aç, parmak uçlarını dışa çevir.',
      'Göğsün dik, ellerin göğsünün önünde birleşik olsun.',
      'Dizlerini ayak uçlarının yönünde açarak kalçanı aşağı indir.',
      'Topuklarınla yeri iterek yüksel.',
    ],
    mistakes: ['Dizlerin içe çökmesi', 'Gövdeyi öne düşürmek'],
    easier: 'squat', harder: 'yan-lunge', motion: MOTIONS['sumo-squat'],
  },
  {
    id: 'jump-squat', name: 'Jump squat', nameEn: 'Jump squat', category: 'legs', difficulty: 3, equipment: 'none', measure: 'reps',
    primary: ['quads', 'glutes'], secondary: ['calves', 'hamstrings'],
    steps: [
      'Ayakların omuz genişliğinde dik dur.',
      'Kalçanı geriye alarak çömel, kollarını geriye al.',
      'Kollarını öne savurup yeri iterek yukarı zıpla.',
      'Parmak ucundan topuğa, dizlerini bükerek yumuşak in.',
    ],
    mistakes: ['Dizleri kilitli halde sert inmek', 'İnişte dizlerin içe çökmesi'],
    easier: 'squat', harder: 'bulgarian-split-squat', motion: MOTIONS['jump-squat'],
  },
  {
    id: 'geri-lunge', name: 'Geri lunge', nameEn: 'Reverse lunge', category: 'legs', difficulty: 2, equipment: 'none', measure: 'reps',
    primary: ['quads', 'glutes'], secondary: ['hamstrings', 'calves'],
    steps: [
      'Ayakların kalça genişliğinde, dik dur.',
      'Bir ayağınla geriye uzun bir adım at, parmak ucuna bas.',
      'Arka dizin yere yaklaşana kadar in.',
      'Öndeki topuğunla iterek başlangıca dön, sonra bacak değiştir.',
    ],
    mistakes: ['Öndeki topuğun yerden kalkması', 'Arka dizi yere çarpmak'],
    easier: 'squat', harder: 'lunge', motion: MOTIONS['geri-lunge'],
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
    id: 'yan-lunge', name: 'Yan lunge', nameEn: 'Lateral lunge', category: 'legs', difficulty: 2, equipment: 'none', measure: 'reps',
    primary: ['quads', 'glutes'], secondary: ['calves'],
    steps: [
      'Ayaklarını iyice geniş aç, ellerini göğsünün önünde birleştir.',
      'Kalçanı geriye alarak ağırlığını bir bacağa kaydır.',
      'Öbür bacağın düz, iki tabanın da yerde kalsın.',
      'Bükülü bacağınla iterek ortaya dön, sonra diğer yana geç.',
    ],
    mistakes: ['Bükülen dizin içe çökmesi', 'Düz kalması gereken bacağı bükmek'],
    easier: 'sumo-squat', harder: 'destekli-pistol-squat', motion: MOTIONS['yan-lunge'],
  },
  {
    id: 'bulgarian-split-squat', name: 'Bulgarian split squat', nameEn: 'Bulgarian split squat', category: 'legs', difficulty: 3, equipment: 'none', measure: 'reps',
    primary: ['quads', 'glutes'], secondary: ['hamstrings', 'calves'],
    steps: [
      'Sağlam bir sehpanın önünde dur, bir ayağının üstünü arkadaki sehpaya koy.',
      'Öndeki ayağını, inince dizin bileğinin üstünde kalacak kadar öne al.',
      'Arka dizin yere yaklaşana kadar dik in.',
      'Öndeki topuğunla iterek yüksel; set bitince bacak değiştir.',
    ],
    mistakes: ['Öndeki ayağı sehpaya çok yakın tutmak', 'Arkadaki ayakla itmek'],
    easier: 'lunge', harder: 'destekli-pistol-squat', motion: MOTIONS['bulgarian-split-squat'],
  },
  {
    id: 'destekli-pistol-squat', name: 'Destekli pistol squat', nameEn: 'Assisted pistol squat', category: 'legs', difficulty: 4, equipment: 'none', measure: 'reps',
    primary: ['quads', 'glutes'], secondary: ['hamstrings', 'calves', 'hipFlexor'],
    steps: [
      'Göğüs hizasında sağlam bir bara veya direğe iki elinle tutun.',
      'Bir ayağını yerden kaldırıp bacağını öne uzat.',
      'Tek bacağınla, topuğun yerde kalarak yavaşça çömel.',
      'Ellerinden yalnızca gerektiği kadar destek alıp yüksel.',
    ],
    mistakes: ['Kendini kollarla yukarı çekmek', 'Yerdeki topuğun kalkması'],
    easier: 'bulgarian-split-squat', harder: 'pistol-squat', motion: MOTIONS['destekli-pistol-squat'],
  },
  {
    id: 'pistol-squat', name: 'Pistol squat', nameEn: 'Pistol squat', category: 'legs', difficulty: 5, equipment: 'none', measure: 'reps',
    primary: ['quads', 'glutes'], secondary: ['hamstrings', 'calves', 'abs'],
    steps: [
      'Tek ayak üstünde dur, öbür bacağını öne uzat.',
      'Kollarını denge için öne uzatarak yavaşça çömel.',
      'Topuğun yerden kalkmadan inebildiğin en alt noktaya kadar in.',
      'Topuğundan iterek ayağa kalk; bütün tekrarlardan sonra bacak değiştir.',
    ],
    mistakes: ['Topuğun yerden kalkması', 'Dizin içe çökmesi'],
    easier: 'destekli-pistol-squat', harder: null, motion: MOTIONS['pistol-squat'],
  },
  {
    id: 'glute-bridge', name: 'Glute bridge', nameEn: 'Glute bridge', category: 'legs', difficulty: 1, equipment: 'none', measure: 'reps',
    primary: ['glutes'], secondary: ['hamstrings', 'lowerBack'],
    steps: [
      'Sırtüstü uzan, dizlerini bük, tabanlarını kalçana yakın yere bas.',
      'Karnını sık, kollarını yanında yere koy.',
      'Kalçanı sıkarak omuzdan dize düz bir çizgi olana kadar yüksel.',
      'Kısa bir an dur, sonra yavaşça in.',
    ],
    mistakes: ['Tepede belin çukurlaşması', 'Topuk yerine parmak ucuyla itmek'],
    easier: null, harder: 'tek-bacak-glute-bridge', motion: MOTIONS['glute-bridge'],
  },
  {
    id: 'tek-bacak-glute-bridge', name: 'Tek bacak glute bridge', nameEn: 'Single-leg glute bridge', category: 'legs', difficulty: 2, equipment: 'none', measure: 'reps',
    primary: ['glutes', 'hamstrings'], secondary: ['lowerBack', 'abs'],
    steps: [
      'Glute bridge duruşunda bir bacağını düz uzat, uylukların yan yana kalsın.',
      'Yerdeki topuğunla iterek kalçanı kaldır.',
      'Kalçan iki yanda eşit yükseklikte, gövden düz olsun.',
      'Yavaşça in; set bitince bacak değiştir.',
    ],
    mistakes: ['Kalçanın bir yana düşmesi', 'Havadaki bacağı savurarak hız almak'],
    easier: 'glute-bridge', harder: 'nordic-curl', motion: MOTIONS['tek-bacak-glute-bridge'],
  },
  {
    id: 'nordic-curl', name: 'Nordic curl negatifi', nameEn: 'Nordic curl negative', category: 'legs', difficulty: 5, equipment: 'none', measure: 'reps',
    primary: ['hamstrings'], secondary: ['glutes', 'calves'],
    steps: [
      'Yumuşak bir zeminde diz çök, topuklarını kaymayan sağlam bir şeyin altına sabitle.',
      'Dizden omza düz bir çizgi kur, kalçanı ve karnını sık.',
      'Gövdeni olabildiğince yavaş öne indir.',
      'Tutamadığın yerde ellerinle yeri yakala ve iterek başa dön.',
    ],
    mistakes: ['Kalçadan bükülmek', 'Kendini birden bırakmak'],
    easier: 'tek-bacak-glute-bridge', harder: null, motion: MOTIONS['nordic-curl'],
  },
  {
    id: 'calf-raise', name: 'Calf raise', nameEn: 'Calf raise', category: 'legs', difficulty: 1, equipment: 'none', measure: 'reps',
    primary: ['calves'], secondary: ['quads'],
    steps: [
      'Parmak köklerinle sağlam bir basamağın kenarına çık, gerekirse duvara dokun.',
      'Topuklarını basamağın altına yavaşça indir.',
      'Parmak uçlarında olabildiğince yüksel.',
      'Tepede kısa bir an dur, sonra kontrollü in.',
    ],
    mistakes: ['Yaylanarak hızlı yapmak', 'Dizlerden bükülerek yükselmek'],
    easier: null, harder: 'jump-squat', motion: MOTIONS['calf-raise'],
  },
  {
    id: 'bird-dog', name: 'Bird dog', nameEn: 'Bird dog', category: 'core', difficulty: 1, equipment: 'none', measure: 'reps',
    primary: ['lowerBack', 'glutes'], secondary: ['abs', 'rearDelt'],
    steps: [
      'Ellerin omuzlarının, dizlerin kalçanın altında olacak biçimde emekleme duruşuna geç.',
      'Karnını sık; bir kolunu öne, çapraz bacağını arkaya uzat.',
      'Gövden dönmeden kısa bir an bekle.',
      'Geri dön ve öbür çaprazla yap.',
    ],
    mistakes: ['Bacağı fazla kaldırıp beli çukurlaştırmak', 'Kalçayı yana döndürmek'],
    easier: null, harder: 'plank', motion: MOTIONS['bird-dog'],
  },
  {
    id: 'crunch', name: 'Crunch', nameEn: 'Crunch', category: 'core', difficulty: 1, equipment: 'none', measure: 'reps',
    primary: ['abs'], secondary: ['obliques'],
    steps: [
      'Sırtüstü uzan, dizlerini bük, ayaklarını yere bas.',
      'Ellerini şakaklarına koy, dirseklerini açık tut.',
      'Nefes vererek kürek kemiklerini yerden kaldır; belin yerde kalsın.',
      'Yavaşça geri in.',
    ],
    mistakes: ['Boynu elle çekmek', 'Hızla sallanarak kalkmak'],
    easier: null, harder: 'dead-bug', motion: MOTIONS.crunch,
  },
  {
    id: 'dead-bug', name: 'Dead bug', nameEn: 'Dead bug', category: 'core', difficulty: 1, equipment: 'none', measure: 'reps',
    primary: ['abs'], secondary: ['hipFlexor', 'obliques'],
    steps: [
      'Sırtüstü uzan, kollarını yukarı uzat, dizlerini kalçanın üstünde 90 derece bük.',
      'Belini yere bastır.',
      'Bir kolunu başının arkasına, çapraz bacağını öne uzat.',
      'Belin kalkmadan geri dön ve öbür çaprazla yap.',
    ],
    mistakes: ['Belin yerden kalkması', 'Hızlı ve kontrolsüz yapmak'],
    easier: 'crunch', harder: 'leg-raise', motion: MOTIONS['dead-bug'],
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
    id: 'yan-plank', name: 'Yan plank', nameEn: 'Side plank', category: 'core', difficulty: 2, equipment: 'none', measure: 'seconds',
    primary: ['obliques'], secondary: ['abs', 'glutes', 'frontDelt'],
    steps: [
      'Yan yat, dirseğini omzunun altına koy.',
      'Ayaklarını üst üste koy ve kalçanı yerden kaldır.',
      'Baştan ayağa düz bir çizgi kur, üstteki kolunu yukarı uzat.',
      'Sakin nefes alarak bekle; sonra öbür yana geç.',
    ],
    mistakes: ['Kalçanın aşağı sarkması', 'Omzun kulağa doğru çökmesi'],
    easier: 'plank', harder: 'hollow-hold', motion: MOTIONS['yan-plank'],
  },
  {
    id: 'russian-twist', name: 'Russian twist', nameEn: 'Russian twist', category: 'core', difficulty: 2, equipment: 'none', measure: 'reps',
    primary: ['obliques'], secondary: ['abs', 'hipFlexor'],
    steps: [
      'Otur, dizlerini bük ve gövdeni sırtın düz kalacak biçimde geriye yatır.',
      'Ayaklarını yerden kaldır, ellerini göğsünün önünde birleştir.',
      'Göğsünü bir yana döndür, ellerin onunla birlikte gitsin.',
      'Ortadan geçip öbür yana dön.',
    ],
    mistakes: ['Göğüs dönmeden yalnızca kolları sallamak', 'Sırtı kamburlaştırmak'],
    easier: 'dead-bug', harder: 'asili-diz-cekme', motion: MOTIONS['russian-twist'],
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
    easier: 'dead-bug', harder: 'asili-diz-cekme', motion: MOTIONS['leg-raise'],
  },
  {
    id: 'hollow-hold', name: 'Hollow hold', nameEn: 'Hollow body hold', category: 'core', difficulty: 3, equipment: 'none', measure: 'seconds',
    primary: ['abs'], secondary: ['hipFlexor', 'quads'],
    steps: [
      'Sırtüstü uzan, kollarını başının arkasına uzat.',
      'Belini yere yapıştır.',
      'Omuzlarını ve düz bacaklarını yerden biraz kaldır.',
      'Belin yerde kalarak, sakin nefesle bekle.',
    ],
    mistakes: ['Belin yerden kalkması', 'Çeneyi göğse bastırmak'],
    easier: 'plank', harder: 'l-sit', motion: MOTIONS['hollow-hold'],
  },
  {
    id: 'asili-diz-cekme', name: 'Asılı diz çekme', nameEn: 'Hanging knee raise', category: 'core', difficulty: 3, equipment: 'bar', measure: 'reps',
    primary: ['abs', 'hipFlexor'], secondary: ['obliques', 'forearm'],
    steps: [
      'Barı omuz genişliğinde tut ve omuzlarını aşağı çekerek asıl.',
      'Karnını sıkarak dizlerini göğsüne doğru çek.',
      'Tepede kalçanı hafifçe öne kıvır.',
      'Sallanmadan, yavaşça indir.',
    ],
    mistakes: ['Sallanarak hız almak', 'Bacakları birden bırakmak'],
    easier: 'leg-raise', harder: 'asili-bacak-kaldirma', motion: MOTIONS['asili-diz-cekme'],
  },
  {
    id: 'asili-bacak-kaldirma', name: 'Asılı bacak kaldırma', nameEn: 'Hanging leg raise', category: 'core', difficulty: 4, equipment: 'bar', measure: 'reps',
    primary: ['abs', 'hipFlexor'], secondary: ['quads', 'forearm'],
    steps: [
      'Barı omuz genişliğinde tut ve omuzlarını aşağı çekerek asıl.',
      'Bacaklarını birleştir ve düz tut.',
      'Karnını sıkarak bacaklarını en az yere paralel olana kadar kaldır.',
      'Sallanmadan, yavaşça indir.',
    ],
    mistakes: ['Sallanarak hız almak', 'Omuzları gevşek bırakmak'],
    easier: 'asili-diz-cekme', harder: 'l-sit', motion: MOTIONS['asili-bacak-kaldirma'],
  },
  {
    id: 'superman', name: 'Superman', nameEn: 'Superman', category: 'core', difficulty: 1, equipment: 'none', measure: 'reps',
    primary: ['lowerBack', 'glutes'], secondary: ['hamstrings', 'rearDelt'],
    steps: [
      'Yüzüstü uzan, kollarını başının üstünde ileri uzat.',
      'Kalçanı ve belini sıkarak göğsünü, kollarını ve bacaklarını birlikte kaldır.',
      'Bakışın yerde, kısa bir an bekle.',
      'Yavaşça yere in.',
    ],
    mistakes: ['Başı geriye atıp boynu sıkıştırmak', 'Savrularak hızla kalkmak'],
    easier: 'bird-dog', harder: 'hollow-hold', motion: MOTIONS.superman,
  },
  {
    id: 'l-sit', name: 'L-sit', nameEn: 'L-sit', category: 'core', difficulty: 4, equipment: 'parallel', measure: 'seconds',
    primary: ['abs', 'hipFlexor'], secondary: ['quads', 'triceps'],
    steps: [
      'Paralel barı veya sağlam alçak tutamakları kavra, kollarını düz tut.',
      'Omuzlarını aşağı bastırarak kalçanı yerden kaldır.',
      'Bacaklarını düz ve yere paralel uzat.',
      'Sakin nefesle bekle.',
    ],
    mistakes: ['Omuzların kulaklara yükselmesi', 'Dizlerin bükülmesi veya bacakların düşmesi'],
    easier: 'hollow-hold', harder: 'tuck-planche', motion: MOTIONS['l-sit'],
  },
  {
    id: 'tuck-planche', name: 'Tuck planche', nameEn: 'Tuck planche', category: 'core', difficulty: 5, equipment: 'none', measure: 'seconds',
    primary: ['frontDelt', 'abs'], secondary: ['triceps', 'chest'],
    steps: [
      'Ellerini yere koy, dizlerini göğsüne çek ve kollarını düz tut.',
      'Omuzlarını ellerinin önüne taşı.',
      'Ayaklarını yerden kaldır, kalçanı omuz hizasına getir.',
      'Yeri iterek sırtını hafif yuvarla ve bekle.',
    ],
    mistakes: ['Omuzları öne taşımadan kalkmaya çalışmak', 'Dirseklerin bükülmesi'],
    easier: 'l-sit', harder: null, motion: MOTIONS['tuck-planche'],
  },
  {
    id: 'jumping-jack', name: 'Jumping jack', nameEn: 'Jumping jack', category: 'cardio', difficulty: 1, equipment: 'none', measure: 'reps',
    primary: ['calves', 'frontDelt'], secondary: ['quads', 'glutes'],
    steps: [
      'Ayakların bitişik, kolların yanında dik dur.',
      'Zıplarken ayaklarını yana aç, kollarını başının üstüne kaldır.',
      'Dizlerini hafif bükerek yumuşak in.',
      'Zıplayarak ilk duruşa dön.',
    ],
    mistakes: ['Topukların üstüne sert inmek', 'Kolları yarım kaldırmak'],
    easier: null, harder: 'high-knees', motion: MOTIONS['jumping-jack'],
  },
  {
    id: 'high-knees', name: 'High knees', nameEn: 'High knees', category: 'cardio', difficulty: 2, equipment: 'none', measure: 'seconds',
    primary: ['hipFlexor', 'quads'], secondary: ['calves', 'abs'],
    steps: [
      'Dik dur, ayaklarını kalça genişliğinde aç.',
      'Yerinde koşarken dizlerini sırayla kalça hizasına kaldır.',
      'Kollarını bacaklarına çapraz çalıştır.',
      'Ayak ucunun üstüne hafifçe bas.',
    ],
    mistakes: ['Gövdeyi geriye yatırmak', 'Dizleri alçakta bırakmak'],
    easier: 'jumping-jack', harder: 'mountain-climber', motion: MOTIONS['high-knees'],
  },
  {
    id: 'mountain-climber', name: 'Mountain climber', nameEn: 'Mountain climber', category: 'cardio', difficulty: 2, equipment: 'none', measure: 'seconds',
    primary: ['abs', 'hipFlexor'], secondary: ['frontDelt', 'quads'],
    steps: [
      'Şınav duruşuna geç, ellerin omuzlarının altında olsun.',
      'Bir dizini göğsüne çek.',
      'Ayaklarını havada değiştir, öbür dizini çek.',
      'Omuzların ellerinin üstünde, ritmi koru.',
    ],
    mistakes: ['Kalçayı havaya dikmek', 'Omuzların geriye kaçması'],
    easier: 'high-knees', harder: 'burpee', motion: MOTIONS['mountain-climber'],
  },
  {
    id: 'burpee', name: 'Burpee', nameEn: 'Burpee', category: 'cardio', difficulty: 3, equipment: 'none', measure: 'reps',
    primary: ['quads', 'chest'], secondary: ['glutes', 'frontDelt', 'calves'],
    steps: [
      'Çömel ve ellerini ayaklarının önünde yere koy.',
      'Ayaklarını geri atıp şınav duruşuna geç.',
      'Ayaklarını ellerine doğru geri topla.',
      'Kollarını uzatarak zıpla, dizlerini bükerek in.',
    ],
    mistakes: ['Şınav duruşunda belin çukurlaşması', 'Dizler düzken sert inmek'],
    easier: 'mountain-climber', harder: null, motion: MOTIONS.burpee,
  },
  {
    id: 'bear-crawl', name: 'Bear crawl', nameEn: 'Bear crawl', category: 'cardio', difficulty: 2, equipment: 'none', measure: 'seconds',
    primary: ['abs', 'frontDelt'], secondary: ['quads', 'triceps'],
    steps: [
      'Ellerin omuzlarının, dizlerin kalçanın altında dur.',
      'Dizlerini yerden birkaç santim kaldır, sırtını düz tut.',
      'Çapraz el ve ayağınla küçük adımlar at.',
      'Birkaç adım ileri, sonra geri yürü.',
    ],
    mistakes: ['Kalçayı yukarı dikmek', 'Büyük adımlarla gövdeyi sallamak'],
    easier: 'bird-dog', harder: 'mountain-climber', motion: MOTIONS['bear-crawl'],
  },
  {
    id: 'kol-cevirme', name: 'Kol çevirme', nameEn: 'Arm circles', category: 'mobility', difficulty: 1, equipment: 'none', measure: 'reps',
    primary: ['frontDelt', 'rearDelt'], secondary: ['traps'],
    steps: [
      'Dik dur, kollarını yana omuz hizasına aç.',
      'Ellerinle öne doğru küçük daireler çiz.',
      'Daireleri rahat olduğun kadar büyüt.',
      'Yarısında yönü değiştir.',
    ],
    mistakes: ['Omuzları kulaklara çekmek', 'Beli çukurlaştırarak sallanmak'],
    easier: null, harder: 'scapular-pull-up', motion: MOTIONS['kol-cevirme'],
  },
  {
    id: 'bilek-isinmasi', name: 'Bilek ısınması', nameEn: 'Wrist rocks', category: 'mobility', difficulty: 1, equipment: 'none', measure: 'reps',
    primary: ['forearm'], secondary: ['frontDelt'],
    steps: [
      'Emekleme duruşuna geç, avuçların yerde ve parmakların önde olsun.',
      'Dirseklerin düz, omuzlarını yavaşça ellerinin önüne kaydır.',
      'Bileğinde hafif bir gerilme hissedince dur.',
      'Geriye kayarak ağırlığı bileklerinden al.',
    ],
    mistakes: ['Acıya rağmen zorlamak', 'Avuç içini yerden kaldırmak'],
    easier: null, harder: 'bear-crawl', motion: MOTIONS['bilek-isinmasi'],
  },
  {
    id: 'kedi-deve', name: 'Kedi-deve', nameEn: 'Cat-cow', category: 'mobility', difficulty: 1, equipment: 'none', measure: 'reps',
    primary: ['lowerBack', 'abs'], secondary: ['traps'],
    steps: [
      'Emekleme duruşuna geç; ellerin omuzlarının, dizlerin kalçanın altında olsun.',
      'Nefes verirken karnını içeri çek, sırtını tavana doğru yuvarla.',
      'Nefes alırken belini yavaşça aşağı bırak, göğsünü öne aç.',
      'Başın sırtını izlesin; kollarını düz tut.',
    ],
    mistakes: ['Hareketi yalnızca boyunla yapmak', 'Acele edip nefesi tutmak'],
    easier: null, harder: 'bird-dog', motion: MOTIONS['kedi-deve'],
  },
  {
    id: 'kalca-acma', name: 'Kalça açma', nameEn: 'Kneeling hip flexor stretch', category: 'mobility', difficulty: 1, equipment: 'none', measure: 'seconds',
    primary: ['hipFlexor'], secondary: ['quads'],
    steps: [
      'Bir dizini yere koy, öbür ayağını öne bas.',
      'Gövdeni dik tut, arkadaki kalçanı sık.',
      'Kalçanı arkadaki uyluğunun önünde gerilme hissedene kadar öne kaydır.',
      'Sakin nefes alarak kal; sürenin yarısında bacak değiştir.',
    ],
    mistakes: ['Belini çukurlaştırarak öne eğilmek', 'Ön topuğu yerden kaldırmak'],
    easier: null, harder: 'lunge', motion: MOTIONS['kalca-acma'],
  },
  {
    id: 'hamstring-esnetme', name: 'Hamstring esnetme', nameEn: 'Seated forward fold', category: 'mobility', difficulty: 1, equipment: 'none', measure: 'seconds',
    primary: ['hamstrings'], secondary: ['calves', 'lowerBack'],
    steps: [
      'Yere otur, bacaklarını öne uzat; ayak uçların yukarı baksın.',
      'Kalçandan eğilerek ellerini ayaklarına doğru kaydır.',
      'Arka bacağında hafif gerilme hissettiğin yerde dur.',
      'Zorlamadan, sakin nefes alarak kal.',
    ],
    mistakes: ['Yaylanarak zorlamak', 'Dizleri yere kilitleyip acıya girmek'],
    easier: null, harder: 'pike-sinav', motion: MOTIONS['hamstring-esnetme'],
  },
  {
    id: 'gogus-omuz-esnetme', name: 'Göğüs ve omuz esnetme', nameEn: 'Standing chest stretch', category: 'mobility', difficulty: 1, equipment: 'none', measure: 'seconds',
    primary: ['chest', 'frontDelt'], secondary: ['biceps'],
    steps: [
      'Ayakta dik dur, ellerini arkanda kenetle.',
      'Omuzlarını geriye ve aşağı al, göğsünü aç.',
      'Kollarını düz tutarak yavaşça geriye kaldır.',
      'Göğsünün önünde gerilme hissedince dur, sakin nefes al.',
    ],
    mistakes: ['Kolları kaldırmak için öne eğilmek', 'Omuzları kulaklara çekmek'],
    easier: null, harder: 'bench-dip', motion: MOTIONS['gogus-omuz-esnetme'],
  },
]

export const exerciseById = (id: string) => EXERCISES.find((e) => e.id === id)
export const exerciseName = (id: string) => exerciseById(id)?.name
