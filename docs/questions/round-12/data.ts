// Made-up data of the lists in questions 1, 2 and 3. Times are written as the library will write them.
import type { CellState } from '../../../src'

export const HERE = 'Anna Lis'
export type Task = { id: string; name: string; project: string; who: string; due: string; days: number; hours: number | ''; state: CellState; text: string }
const STATE = { late: { tone: 'bad', text: 'Po terminie' }, wait: { tone: 'warn', text: 'Czeka' }, doing: { tone: 'busy', text: 'W trakcie' }, todo: { tone: 'off', text: 'Do zrobienia' } } as const
const task = (id: string, name: string, project: string, who: string, due: string, days: number, hours: number | '', state: keyof typeof STATE, text = ''): Task => ({ id, name, project, who, due, days, hours, state: STATE[state], text })
export const TASKS: readonly Task[] = [
  task('Z-42', 'Zgoda miasta na zamknięcie ulicy Ogrodowej w dniu festynu', 'Festyn', 'Marek Wrona', '20.12', -4, 6, 'late', 'Wniosek złożony na początku grudnia. Trzeba zadzwonić i zapytać o numer sprawy.'),
  task('Z-48', 'Zamówić namioty', 'Festyn', HERE, 'wczoraj, 16:00', -1, 2, 'late', 'Dwa duże i jeden mały na kasę.'),
  task('Z-52', 'Odpisać księgowej w sprawie faktur', 'Biuro', HERE, 'dziś, 12:00', 0, 0.5, 'todo', 'Brakuje jej faktury za druk plakatów i za prąd.'),
  task('Z-44', 'Sprawdzić tekst strony głównej', 'Strona', 'Kasia Sowa', 'dziś, 15:00', 0, 1.5, 'doing', 'Nowa wersja. Sprawdź daty i nazwiska.'),
  task('Z-57', 'Podpisać umowę najmu sali', 'Festyn', HERE, 'dziś, 16:00', 0, '', 'todo', 'Umowa czeka w sekretariacie.'),
  task('Z-39', 'Plakat festynu', 'Festyn', 'Kasia Sowa', '27.12', 3, 12, 'wait', 'Czeka na logo sponsora.'),
  task('Z-50', 'Naprawić link do regulaminu', 'Strona', 'Jan Kos', '28.12', 4, 0.5, 'todo', 'Prowadzi do wersji sprzed dwóch lat.'),
  task('Z-51', 'Wybrać zdjęcia do galerii', 'Strona', HERE, '29.12', 5, 3, 'todo', 'Około 20 zdjęć, każde z podpisem.'),
  task('Z-46', 'Formularz zapisów dla wolontariuszy', 'Strona', 'Jan Kos', '30.12', 6, 8, 'doing', 'Imię, telefon i godziny. Bez adresu.'),
  task('Z-49', 'Lista stoisk', 'Festyn', 'Kasia Sowa', '2.01', 9, 4, 'doing', 'Kto, z czym i czy potrzebuje prądu.'),
  task('Z-55', 'Umówić przegląd gaśnic', 'Biuro', HERE, '4.01', 11, '', 'todo', 'Ostatni był rok temu.'),
  task('Z-58', 'Ubezpieczenie imprezy', 'Festyn', 'Marek Wrona', '5.01', 12, 1, 'todo', 'Porównać dwie oferty.'),
  task('Z-54', 'Muzyka i nagłośnienie', 'Festyn', 'Jan Kos', '8.01', 15, 5, 'wait', 'Czeka na odpowiedź zespołu.'),
  task('Z-47', 'Kupić papier i toner', 'Biuro', 'Marek Wrona', '9.01', 16, 0.5, 'todo', 'Toner do dużej drukarki.'),
]
export const hours = (n: number | '') => (n === '' ? '' : `${n.toLocaleString('pl')} h`)

export type Device = { id: string; name: string; last: string; ago: number; size: number; copies: number; state: CellState }
const device = (id: string, name: string, last: string, ago: number, size: number, copies: number, state: CellState): Device => ({ id, name, last, ago, size, copies, state })
const FINE = { tone: 'ok', text: 'Działa' } as const
export const DEVICES: readonly Device[] = [
  device('d1', 'Laptop Marka', '17.12', 170, 212.4, 9, { tone: 'bad', text: 'Brak kopii' }),
  device('d2', 'Dysk ze zdjęciami', 'wczoraj, 22:00', 16, 1843, 31, { tone: 'warn', text: 'Mało miejsca' }),
  device('d3', 'Komputer w biurze', 'dziś, 6:10', 8, 340.8, 28, FINE),
  device('d4', 'Laptop Anny', 'dziś, 6:25', 8, 96.2, 30, FINE),
  device('d5', 'Serwer plików', 'dziś, 4:00', 10, 2210, 60, FINE),
  device('d6', 'Tablet w kuchni', 'dziś, 5:40', 9, 11.7, 12, FINE),
  device('d7', 'Telefon Kasi', '', 9999, 0, 0, { tone: 'off', text: 'Nowe' }),
]
export const gb = (n: number) => (n === 0 ? '' : n >= 1000 ? `${(n / 1000).toLocaleString('pl', { maximumFractionDigits: 1 })} TB` : `${n.toLocaleString('pl', { maximumFractionDigits: 1 })} GB`)

export type File = { id: string; name: string; folder: string; who: string; size: number; versions: number; changed: string; ago: number; text: string }
const file = (id: string, name: string, folder: string, who: string, size: number, versions: number, changed: string, ago: number, text: string): File => ({ id, name, folder, who, size, versions, changed, ago, text })
export const FILES: readonly File[] = [
  file('f1', 'Umowa najmu sali na festyn, wersja po uwagach drugiej strony.pdf', 'Umowy', 'Anna Lis', 0.4, 6, 'dziś, 9:20', 5, 'Dokument PDF'),
  file('f2', 'Kosztorys.xlsx', 'Festyn', 'Marek Wrona', 0.1, 14, 'dziś, 8:05', 6, 'Arkusz'),
  file('f3', 'Zdjęcia z zeszłorocznego festynu, wybrane do druku i na stronę.zip', 'Zdjęcia', 'Kasia Sowa', 1840, 2, 'wczoraj, 17:40', 20, 'Archiwum'),
  file('f4', 'Plakat A3.pdf', 'Festyn', 'Kasia Sowa', 38.2, 9, 'wczoraj, 12:15', 26, 'Dokument PDF'),
  file('f5', 'Lista wolontariuszy z telefonami i godzinami dyżurów.xlsx', 'Festyn', 'Jan Kos', 0.2, 21, '22.12', 50, 'Arkusz'),
  file('f6', 'Regulamin.docx', 'Biuro', 'Anna Lis', 0.1, 4, '19.12', 120, 'Dokument'),
  file('f7', 'Protokół z przeglądu gaśnic i instalacji w budynku.pdf', 'Biuro', 'Marek Wrona', 2.6, 1, '12.12', 290, 'Dokument PDF'),
  file('f8', 'Mapa stoisk.png', 'Festyn', 'Jan Kos', 5.1, 7, '10.12', 330, 'Obraz'),
  file('f9', 'Nagranie próby zespołu, sala przy ogrodzie.wav', 'Festyn', 'Jan Kos', 412, 1, '8.12', 380, 'Dźwięk'),
  file('f10', 'Faktury za listopad.zip', 'Biuro', 'Anna Lis', 11.8, 3, '2.12', 520, 'Archiwum'),
]
export const mb = (n: number) => (n >= 1000 ? `${(n / 1000).toLocaleString('pl', { maximumFractionDigits: 1 })} GB` : `${n.toLocaleString('pl')} MB`)

/** One thing in a queue of question 3: a task or an order. */
export type Job = { id: string; name: string; who: string; due: string; days: number; things: number; state: CellState; text: string }
export const JOBS: readonly Job[] = TASKS.map((x) => ({ id: x.id, name: x.name, who: x.who, due: x.due, days: x.days, things: 0, state: x.state, text: x.text }))
const order = (id: string, who: string, due: string, days: number, things: number, state: CellState, text: string): Job => ({ id, name: `Zamówienie ${id}`, who, due, days, things, state, text })
const PACK = { tone: 'off', text: 'Do spakowania' } as const
export const ORDERS: readonly Job[] = [
  order('1038', 'Ola Maj', 'dziś, 12:00', 0, 1, { tone: 'bad', text: 'Spóźnione' }, 'Kubek „Las”, 1 szt.'),
  order('1041', 'Piotr Lato', 'dziś, 16:00', 1, 3, PACK, 'Talerz głęboki, 2 szt. Miska, 1 szt.'),
  order('1042', 'Ewa Zima', 'dziś, 16:00', 1, 6, PACK, 'Kubek „Morze”, 6 szt. Zapakować na prezent.'),
  order('1043', 'Jacek Dąb', 'dziś, 16:00', 1, 2, { tone: 'warn', text: 'Czeka' }, 'Wazon, 2 szt. Jeden jest jeszcze w piecu.'),
  order('1045', 'Hanna Bór', 'jutro, 10:00', 2, 4, PACK, 'Miska, 4 szt.'),
  order('1046', 'Tomek Gaj', 'jutro, 10:00', 2, 1, PACK, 'Dzbanek, 1 szt.'),
  order('1047', 'Iga Rosa', 'jutro, 16:00', 3, 12, PACK, 'Talerz płaski, 12 szt. Dwie paczki.'),
  order('1050', 'Adam Sad', '28.12', 5, 2, PACK, 'Kubek „Las”, 2 szt.'),
  order('1051', 'Lena Pole', '28.12', 5, 5, PACK, 'Doniczka, 5 szt.'),
]
