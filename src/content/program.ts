export interface Day { day: number; title: string; practiceId?: string; variant?: string; minutes?: number; journal?: string; builder?: boolean }
const d = (day: number, title: string, practiceId: string, minutes: number, variant = ''): Day => ({ day, title, practiceId, minutes, variant });
const r = (day: number, title: string, journal: string): Day => ({ day, title, journal });
export const WEEKS = ['Foundation', 'Exploration', 'Identity and Embodiment', 'Integration'];
export const PROGRAM: Day[] = [
  d(1,'Introduction and relaxation','relax',5), d(2,'Breath awareness','relax',10), d(3,'Zero Point','zero',10), d(4,'Neutral observation','zero',15),
  d(5,'Attention training','attention',10,'object'), d(6,'Sensory awareness','attention',10,'sound'), r(7,'Reflection','What did you notice this week?'),
  d(8,'Introduction to PURE','pure',10,'peace'), d(9,'Defining a preferred experience','pure',15,'confidence'), d(10,'Zero Point practice','zero',15),
  d(11,'Observing an alternate self','pure',20,'creativity'), d(12,'Parallel-self exploration','parallel',20,'confident'), d(13,'Multi-viewpointing','viewpoint',15,'object'),
  r(14,'Reflection','Which perspective surprised you?'),
  d(15,'Identity exploration','parallel',20,'lifestyle'), d(16,'Confidence','emotion',10,'confidence'), d(17,'Emotional alignment','emotion',15,'gratitude'),
  d(18,'Sensory imagination','sensory',15,'mountain'), d(19,'Future-self exploration','future',15,'10'), d(20,'Belief exploration','belief',15),
  r(21,'Reflection','Which quality would you like to carry forward?'),
  d(22,'Domains of existence','domains',20), d(23,'Movies of life','movies',15,'decision'), d(24,'Multi-viewpointing advanced','viewpoint',20,'money'),
  d(25,'Emotional awareness','emotion',10,'neutrality'), d(26,'Identity embodiment','parallel',20,'wise'), d(27,'PURE practice','pure',20,'vitality'),
  { day: 28, title: 'Personal journey', builder: true }, r(29,'Integration','What is one small change you will make in daily life?'),
  r(30,'Final reflection','Looking back over these thirty days, what stays with you?'),
];
