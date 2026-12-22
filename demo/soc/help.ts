import type { HelpItem } from '../../src'

/** Explanations live here, not on the screens. */
export const HELP: Record<string, HelpItem[]> = {
  '': [
    { title: 'Co jest na górze', text: 'Najgorszy problem ze wszystkich zakładów. Przycisk prowadzi tam, gdzie można go rozwiązać.' },
    { title: 'Brak połączenia', text: 'Gdy blackbox traci połączenie, alerty z tego zakładu nie docierają. Zbierają się na miejscu i przyjdą, gdy połączenie wróci.' },
  ],
  alerts: [
    { title: 'Przejmij', text: 'Alert dostaje Twoje nazwisko i stan „W toku”. Inni widzą, że ktoś się nim zajmuje.' },
    { title: 'Zamknij', text: 'Wymaga notatki, co zostało sprawdzone. Notatka zostaje w historii alertu.' },
    { title: 'Klawiatura', text: 'Strzałki w górę i w dół przechodzą między alertami, Enter otwiera szczegóły.' },
  ],
  clients: [{ title: 'Hosty offline', text: 'Pierwsza liczba to hosty, które się nie zgłaszają, druga to wszystkie hosty zakładu.' }],
  packs: [{ title: 'Pakiet reguł', text: 'Zestaw reguł, po których blackbox rozpoznaje zagrożenia. Starszy pakiet nie zna najnowszych.' }],
  map: [
    { title: 'Linie', text: 'Zwykła linia działa, gruba ma problem, przerywana czerwona nie działa, a kropkowana prowadzi do wyłączonego urządzenia.' },
    { title: 'Poruszanie się', text: 'Przeciągnij mapę, przybliż kółkiem albo użyj przycisków w rogu.' },
  ],
}
