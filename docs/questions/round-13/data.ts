// Made-up data of round 13. Times are written as the library writes them.
import type { CellState } from '../../../src'

export type Tool = { id: string; name: string; kind: string; state: CellState; back: string; days: number; price: number }
const TOOL = { free: { tone: 'ok', text: 'Wolne' }, out: { tone: 'off', text: 'Wydane' }, late: { tone: 'bad', text: 'Po terminie' }, repair: { tone: 'warn', text: 'W naprawie' } } as const
const tool = (id: string, name: string, kind: string, state: keyof typeof TOOL, price: number, back = '', days = 999): Tool => ({ id, name, kind, state: TOOL[state], back, days, price })
export const TOOLS: readonly Tool[] = [
  tool('t1', 'Agregat prądotwórczy 3 kW', 'Prąd', 'out', 90, 'jutro, 10:00', 1),
  tool('t2', 'Betoniarka 150 l', 'Budowa', 'free', 60),
  tool('t3', 'Dmuchawa do liści', 'Ogród', 'free', 35),
  tool('t4', 'Glebogryzarka', 'Ogród', 'late', 110, 'wczoraj, 16:00', -1),
  tool('t5', 'Kosa spalinowa', 'Ogród', 'out', 50, 'dziś, 17:00', 0),
  tool('t6', 'Kosiarka z napędem', 'Ogród', 'free', 70),
  tool('t7', 'Młot udarowy', 'Budowa', 'out', 65, 'dziś, 18:00', 0),
  tool('t8', 'Myjka ciśnieniowa', 'Sprzątanie', 'free', 55),
  tool('t9', 'Nożyce do żywopłotu', 'Ogród', 'repair', 30, '30.12', 6),
  tool('t10', 'Odkurzacz przemysłowy', 'Sprzątanie', 'free', 45),
  tool('t11', 'Piła łańcuchowa', 'Ogród', 'free', 60),
  tool('t12', 'Przedłużacz bębnowy 50 m', 'Prąd', 'free', 15),
  tool('t13', 'Rębak do gałęzi', 'Ogród', 'out', 140, '28.12', 4),
  tool('t14', 'Szlifierka do gipsu', 'Budowa', 'late', 55, '22.12', -2),
  tool('t15', 'Wiertnica do ziemi', 'Ogród', 'free', 80),
  tool('t16', 'Zagęszczarka 90 kg', 'Budowa', 'free', 100),
]

export type Device = { id: string; name: string; room: string; state: CellState; battery: number | '' }
const DEVICE = { fine: { tone: 'ok', text: 'Działa' }, low: { tone: 'warn', text: 'Słaba bateria' }, lost: { tone: 'bad', text: 'Nie odpowiada' } } as const
const device = (id: string, name: string, room: string, state: keyof typeof DEVICE, battery: number | ''): Device => ({ id, name, room, state: DEVICE[state], battery })
export const DEVICES: readonly Device[] = [
  device('d1', 'Czujnik dymu', 'Kuchnia', 'fine', 84),
  device('d2', 'Czujnik okna', 'Salon', 'low', 9),
  device('d3', 'Czujnik zalania', 'Łazienka', 'fine', 71),
  device('d4', 'Gniazdko przy czajniku', 'Kuchnia', 'fine', ''),
  device('d5', 'Lampa nad stołem', 'Salon', 'fine', ''),
  device('d6', 'Lampa przy kanapie', 'Salon', 'lost', ''),
  device('d7', 'Rolety od ogrodu', 'Salon', 'fine', 62),
  device('d8', 'Wentylator', 'Łazienka', 'fine', ''),
  device('d9', 'Zamek w drzwiach', 'Korytarz', 'fine', 48),
]
