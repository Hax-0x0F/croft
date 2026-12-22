import { createContext, useContext } from 'react'

export type Lang = 'pl' | 'en'
/** The library's own words. An app writes only its content, so the same control has the same name everywhere. */
const TEXTS = {
  pl: {
    skip: 'Przejdź do treści', back: 'Wróć do listy', close: 'Zamknij', cancel: 'Anuluj', more: 'Więcej', notices: 'Komunikaty',
    help: 'Pomoc', account: 'Konto', nothing: 'Nie ma nic nowego.', fold: 'Zwiń menu', unfold: 'Rozwiń menu', loading: 'Wczytuję', expand: 'Pokaż szczegóły', collapse: 'Schowaj szczegóły',
    zoomIn: 'Przybliż', zoomOut: 'Oddal', fit: 'Cała mapa', left: 'Przesuń w lewo', right: 'Przesuń w prawo', up: 'Przesuń w górę', down: 'Przesuń w dół',
    selectAll: 'Zaznacz wszystkie', selected: 'Zaznaczono', deselect: 'Odznacz', sortUp: 'Sortuj rosnąco', sortDown: 'Sortuj malejąco',
    skipList: 'Pomiń listę', shown: 'Pokazane', outOf: 'z', total: 'Razem', showAll: 'Pokaż wszystkie', none: 'Brak', noMatch: 'Nic nie pasuje', clearFilters: 'Wyczyść filtry', fromA: 'od A', fromZ: 'od Z',
    filters: 'Wybrane filtry', removeFilter: 'Usuń filtr', clear: 'Wyczyść', values: 'Wartości', comment: 'Napisz komentarz', addComment: 'Dodaj komentarz',
    save: 'Zapisz', discard: 'Odrzuć', unsaved: 'Niezapisane zmiany', saved: 'Zapisano', leaveTitle: 'Wyjść bez zapisywania?', leaveText: 'Twoje zmiany przepadną.', leave: 'Wyjdź bez zapisywania',
    retry: 'Spróbuj ponownie', lost: 'Brak połączenia od', connect: 'Połącz teraz', running: 'Trwa', stop: 'Zatrzymaj',
    search: 'Szukaj w panelu', results: 'Wyniki',
    filter: 'Filtry', show: 'Pokaż', showNew: 'Pokaż nowe', order: 'Kolejność', direction: 'Kierunek', ascending: 'Rosnąco', descending: 'Malejąco',
    weekdays: 'pn wt śr cz pt so nd', date: 'Data', from: 'Od', to: 'Do', previousMonth: 'Poprzedni miesiąc', nextMonth: 'Następny miesiąc', today: 'Dziś', last7: 'Ostatnie 7 dni', last30: 'Ostatnie 30 dni', thisYear: 'Ten rok',
    saving: 'Zmiany są już wysyłane.', typeFirst: 'Najpierw wpisz:', noText: 'To pole nie może być puste.', noComment: 'Najpierw napisz komentarz.', wholeMap: 'Widać już całą mapę.',
    hour: 'Godzina', minutes: 'Minuty', pickTime: 'Wybierz godzinę', timeShape: 'gg:mm', pickDay: 'Wybierz datę', zone: 'Strefa:',
    badTime: 'Wpisz godzinę, np. 9:30.', noTime: 'Wpisz godzinę.', noDay: 'Wybierz datę.', pickWhich: 'Wybierz, która to godzina.', endFirst: 'Koniec musi być później niż początek.',
    noHour: (time: string) => `Tej nocy zegary przeskakują i godziny ${time} nie ma. Wpisz inną.`,
    twice: (time: string) => `Zegary są tej nocy cofane i ${time} jest dwa razy. Która?`,
    summer: (time: string) => `${time} czasu letniego`, winter: (time: string) => `${time} czasu zimowego`,
    badDate: 'Wpisz datę, np. 18.12.2026.', badOrder: 'Koniec jest przed początkiem.', badLimit: 'Tej daty nie można wybrać.',
    signIn: 'Zaloguj się', email: 'E-mail', password: 'Hasło', passkey: 'Użyj klucza dostępu', forgot: 'Nie pamiętam hasła', or: 'lub',
    noEmail: 'Wpisz e-mail.', noPassword: 'Wpisz hasło.', refused: 'E-mail albo hasło się nie zgadza.', unreachable: 'Serwer nie odpowiada. Spróbuj za chwilę.',
    code: 'Wpisz kod', codeLabel: 'Kod, 6 cyfr', sentTo: 'Wysłaliśmy go na', resend: 'Wyślij nowy kod', resent: 'Wysłaliśmy nowy kod.', codeShort: 'Kod ma 6 cyfr.', codeRefused: 'Kod się nie zgadza.', otherWay: 'Zaloguj się inaczej', signingIn: 'Trwa logowanie.',
  },
  en: {
    skip: 'Skip to content', back: 'Back to the list', close: 'Close', cancel: 'Cancel', more: 'More', notices: 'Notices',
    help: 'Help', account: 'Account', nothing: 'Nothing new.', fold: 'Fold the menu', unfold: 'Unfold the menu', loading: 'Loading', expand: 'Show details', collapse: 'Hide details',
    zoomIn: 'Zoom in', zoomOut: 'Zoom out', fit: 'Whole map', left: 'Move left', right: 'Move right', up: 'Move up', down: 'Move down',
    selectAll: 'Select all', selected: 'Selected', deselect: 'Deselect', sortUp: 'Sort ascending', sortDown: 'Sort descending',
    skipList: 'Skip the list', shown: 'Shown', outOf: 'of', total: 'Total', showAll: 'Show all', none: 'None', noMatch: 'Nothing matches', clearFilters: 'Clear filters', fromA: 'A to Z', fromZ: 'Z to A',
    filters: 'Chosen filters', removeFilter: 'Remove filter', clear: 'Clear', values: 'Values', comment: 'Write a comment', addComment: 'Add comment',
    save: 'Save', discard: 'Discard', unsaved: 'Unsaved changes', saved: 'Saved', leaveTitle: 'Leave without saving?', leaveText: 'Your changes will be lost.', leave: 'Leave without saving',
    retry: 'Try again', lost: 'No connection since', connect: 'Connect now', running: 'Running', stop: 'Stop',
    search: 'Search the panel', results: 'Results',
    filter: 'Filters', show: 'Show', showNew: 'Show new', order: 'Order', direction: 'Direction', ascending: 'Ascending', descending: 'Descending',
    weekdays: 'Mo Tu We Th Fr Sa Su', date: 'Date', from: 'From', to: 'To', previousMonth: 'Previous month', nextMonth: 'Next month', today: 'Today', last7: 'Last 7 days', last30: 'Last 30 days', thisYear: 'This year',
    saving: 'The changes are being sent.', typeFirst: 'Type first:', noText: 'This field cannot be empty.', noComment: 'Write the comment first.', wholeMap: 'The whole map is in view.',
    hour: 'Hour', minutes: 'Minutes', pickTime: 'Choose a time', timeShape: 'hh:mm', pickDay: 'Choose a date', zone: 'Time zone:',
    badTime: 'Enter a time such as 9:30.', noTime: 'Enter a time.', noDay: 'Choose a date.', pickWhich: 'Choose which of the two it is.', endFirst: 'The end must be later than the start.',
    noHour: (time: string) => `The clocks jump forward that night and there is no ${time}. Enter another time.`,
    twice: (time: string) => `The clocks go back that night and ${time} comes twice. Which one?`,
    summer: (time: string) => `${time} summer time`, winter: (time: string) => `${time} winter time`,
    badDate: 'Enter a date such as 2026-12-18.', badOrder: 'The end is before the start.', badLimit: 'This date cannot be chosen.',
    signIn: 'Sign in', email: 'Email', password: 'Password', passkey: 'Use a passkey', forgot: 'I forgot my password', or: 'or',
    noEmail: 'Enter your email.', noPassword: 'Enter your password.', refused: 'The email or the password is wrong.', unreachable: 'The server does not answer. Try again in a moment.',
    code: 'Enter the code', codeLabel: 'Code, 6 digits', sentTo: 'We sent it to', resend: 'Send a new code', resent: 'We sent a new code.', codeShort: 'The code has 6 digits.', codeRefused: 'The code is wrong.', otherWay: 'Sign in another way', signingIn: 'Signing in.',
  },
}
export const LangContext = createContext<Lang>('pl')
export const useTexts = () => TEXTS[useContext(LangContext)]
