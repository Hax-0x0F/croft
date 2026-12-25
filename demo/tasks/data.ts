// Made-up tasks of a small team.
import type { Moment } from '../../src'
import { at, daysTo } from '../shared'

export type State = 'todo' | 'doing' | 'waiting' | 'done'
export const STATES: Record<State, string> = { todo: 'Do zrobienia', doing: 'W trakcie', waiting: 'Czeka', done: 'Zrobione' }
export const ME = 'Anna Lis'
export const PEOPLE = [ME, 'Jan Kos', 'Kasia Sowa', 'Marek Wrona']
export const PROJECTS = ['Biuro', 'Festyn', 'Strona']
export type Comment = { who: string; at: Date; text: string }
export type Task = { id: string; title: string; project: string; who: string; due?: Date; state: State; text: string; ended?: Date; comments: readonly Comment[] }

const task = (n: number, title: string, project: string, who: string, due: number | undefined, state: State, text = '', comments: Comment[] = []): Task =>
  ({ id: `Z-${n}`, title, project, who, due: due === undefined ? undefined : at(due), state, text, comments })
const done = (n: number, title: string, project: string, who: string, ended: number): Task => ({ ...task(n, title, project, who, ended, 'done'), ended: at(ended, 15) })
const [ANNA, JAN, KASIA, MAREK] = PEOPLE

export const TASKS: readonly Task[] = [
  task(48, 'Zamówić namioty na festyn', 'Festyn', ANNA, -2, 'doing', 'Dwa namioty 3 × 6 m i jeden 3 × 3 m na kasę. Oferta z zeszłego roku jest w folderze „Festyn”.', [
    { who: JAN, at: at(-5, 9, 14), text: 'Wypożyczalnia z zeszłego roku nie ma już dużych namiotów.' }, { who: ANNA, at: at(-4, 16, 2), text: 'Dzwonię do drugiej, odpowiedź mają dać do piątku.' },
  ]),
  task(52, 'Odpisać księgowej w sprawie faktur', 'Biuro', ANNA, 0, 'todo', 'Brakuje jej faktury za druk plakatów i za prąd.'),
  task(44, 'Sprawdzić tekst strony głównej', 'Strona', ANNA, 0, 'todo', 'Nowa wersja od Kasi. Sprawdź daty i nazwiska.', [{ who: KASIA, at: at(-1, 14, 40), text: 'Zmieniłam tylko pierwszy akapit i podpisy zdjęć.' }]),
  task(57, 'Podpisać umowę najmu sali', 'Festyn', ANNA, 0, 'todo', 'Umowa czeka w sekretariacie.'),
  task(51, 'Wybrać zdjęcia do galerii', 'Strona', ANNA, 2, 'todo', 'Około 20 zdjęć, każde z podpisem.'),
  task(55, 'Umówić przegląd gaśnic', 'Biuro', ANNA, 9, 'todo'),
  task(39, 'Plakat festynu', 'Festyn', KASIA, 1, 'waiting', 'Czeka na logo sponsora.', [{ who: KASIA, at: at(-3, 11, 20), text: 'Sponsor obiecał logo do środy.' }]),
  task(42, 'Zgoda miasta na zamknięcie ulicy', 'Festyn', MAREK, -1, 'waiting', 'Wniosek złożony 1 grudnia.'),
  task(46, 'Formularz zapisów dla wolontariuszy', 'Strona', JAN, 3, 'doing', 'Imię, telefon, godziny. Bez adresu.'),
  task(47, 'Kupić papier i toner', 'Biuro', MAREK, 0, 'todo'),
  task(49, 'Lista stoisk', 'Festyn', KASIA, 6, 'doing'),
  task(50, 'Naprawić link do regulaminu', 'Strona', JAN, 1, 'todo', 'Prowadzi do wersji z 2024 roku.'),
  task(53, 'Ustalić dyżury na święta', 'Biuro', MAREK, 1, 'doing'),
  task(54, 'Muzyka i nagłośnienie', 'Festyn', JAN, 14, 'todo'),
  task(56, 'Nowe hasła do drukarki', 'Biuro', JAN, undefined, 'todo'),
  task(58, 'Ubezpieczenie imprezy', 'Festyn', MAREK, 10, 'todo'),
  done(38, 'Zaproszenia dla szkół', 'Festyn', ANNA, -1), done(36, 'Opłacić domenę', 'Strona', ANNA, -1), done(43, 'Oddać klucze do magazynu', 'Biuro', ANNA, -4),
  done(35, 'Kosztorys festynu', 'Festyn', ANNA, -5), done(41, 'Zdjęcie zespołu', 'Strona', ANNA, -5), done(40, 'Nowa mapa dojazdu', 'Strona', ANNA, -6), done(37, 'Zamówić krzesła', 'Biuro', MAREK, -3), done(45, 'Wymienić żarówki', 'Biuro', JAN, -2),
]
/** Old finished work, so that the list of done tasks is as long as after some years. All of it is over a month old. */
const WHAT = ['Zamówić', 'Sprawdzić', 'Poprawić', 'Wysłać', 'Opłacić', 'Umówić', 'Uzupełnić', 'Rozliczyć', 'Przygotować', 'Odebrać']
const THING = ['umowę', 'fakturę', 'ogłoszenie', 'listę gości', 'plan sali', 'ofertę', 'stronę zapisów', 'zamówienie', 'sprawozdanie', 'harmonogram', 'ankietę', 'cennik', 'regulamin']
export const ARCHIVE: readonly Task[] = Array.from({ length: 10_000 }, (_, i) => ({
  ...task(i, `${WHAT[i % WHAT.length]} ${THING[(i * 7) % THING.length]} nr ${10_000 - i}`, PROJECTS[(i * 5) % PROJECTS.length], PEOPLE[(i * 3 + (i >> 4)) % PEOPLE.length], -31 - Math.floor(i / 6), 'done'),
  id: `A-${10_000 - i}`, ended: at(-31 - Math.floor(i / 6), 9 + (i % 8)),
}))
/** They come while someone works in the list, and wait behind a button. */
export const INCOMING: readonly Task[] = [
  task(59, 'Odebrać ulotki z drukarni', 'Festyn', ANNA, 1, 'todo'), task(60, 'Poprawić godziny otwarcia', 'Strona', JAN, 0, 'todo', 'W święta biuro jest zamknięte.'), task(61, 'Zamówić wodę', 'Biuro', MAREK, 3, 'todo'),
]
/** What the made-up server refuses to give to somebody else, and why. */
export const REFUSED: Readonly<Record<string, string>> = { 'Z-42': 'Brak uprawnień', 'Z-47': 'Zadanie zablokowane' }
export const isOpen = (t: Task) => t.state !== 'done'
export const isLate = (t: Task) => isOpen(t) && !!t.due && daysTo(t.due) < 0
export const byDue = (a: Task, b: Task) => (a.due?.getTime() ?? Infinity) - (b.due?.getTime() ?? Infinity)
/** The day a task is due, as the library writes a day. A late one is marked. */
export const due = (t: Task): Moment | string => (t.due ? { at: t.due, day: true, tone: isLate(t) ? 'warn' : undefined } : 'Bez terminu')
/** The usual answers in the field for a due date. */
export const DUES = [{ label: 'Dziś', date: at(0) }, { label: 'Jutro', date: at(1) }, { label: 'Za tydzień', date: at(7) }, { label: 'Bez terminu', date: undefined }]
