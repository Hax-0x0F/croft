import { createContext, useContext } from 'react'

export type Lang = 'pl' | 'en'
/** The library's own words. An app writes only its content, so the same control has the same name everywhere. */
const TEXTS = {
  pl: {
    skip: 'Przejdź do treści', back: 'Wróć do listy', close: 'Zamknij', cancel: 'Anuluj', more: 'Więcej', notices: 'Komunikaty',
    help: 'Pomoc', account: 'Konto', nothing: 'Nie ma nic nowego.', fold: 'Zwiń menu', unfold: 'Rozwiń menu', loading: 'Wczytuję', expand: 'Pokaż szczegóły', collapse: 'Schowaj szczegóły',
    zoomIn: 'Przybliż', zoomOut: 'Oddal', fit: 'Cała mapa', left: 'Przesuń w lewo', right: 'Przesuń w prawo', up: 'Przesuń w górę', down: 'Przesuń w dół',
    selectAll: 'Zaznacz wszystkie', selected: 'Zaznaczono', deselect: 'Odznacz', sortUp: 'Sortuj rosnąco', sortDown: 'Sortuj malejąco',
    filters: 'Wybrane filtry', removeFilter: 'Usuń filtr', clear: 'Wyczyść', values: 'Wartości', comment: 'Napisz komentarz', addComment: 'Dodaj komentarz',
    save: 'Zapisz', discard: 'Odrzuć', unsaved: 'Niezapisane zmiany', saved: 'Zapisano', leaveTitle: 'Wyjść bez zapisywania?', leaveText: 'Twoje zmiany przepadną.', leave: 'Wyjdź bez zapisywania',
    retry: 'Spróbuj ponownie', lost: 'Brak połączenia od', connect: 'Połącz teraz', running: 'Trwa', stop: 'Zatrzymaj',
    filter: 'Filtry', show: 'Pokaż', showNew: 'Pokaż nowe', order: 'Kolejność', direction: 'Kierunek', ascending: 'Rosnąco', descending: 'Malejąco',
    weekdays: 'pn wt śr cz pt so nd', date: 'Data', from: 'Od', to: 'Do', previousMonth: 'Poprzedni miesiąc', nextMonth: 'Następny miesiąc', today: 'Dziś', last7: 'Ostatnie 7 dni', last30: 'Ostatnie 30 dni', thisYear: 'Ten rok',
    badDate: 'Wpisz datę, np. 18.12.2026.', badOrder: 'Koniec jest przed początkiem.', badLimit: 'Tej daty nie można wybrać.',
    signIn: 'Zaloguj się', email: 'E-mail', password: 'Hasło', passkey: 'Użyj klucza dostępu', forgot: 'Nie pamiętam hasła', or: 'lub',
    noEmail: 'Wpisz e-mail.', noPassword: 'Wpisz hasło.', refused: 'E-mail albo hasło się nie zgadza.', unreachable: 'Serwer nie odpowiada. Spróbuj za chwilę.',
  },
  en: {
    skip: 'Skip to content', back: 'Back to the list', close: 'Close', cancel: 'Cancel', more: 'More', notices: 'Notices',
    help: 'Help', account: 'Account', nothing: 'Nothing new.', fold: 'Fold the menu', unfold: 'Unfold the menu', loading: 'Loading', expand: 'Show details', collapse: 'Hide details',
    zoomIn: 'Zoom in', zoomOut: 'Zoom out', fit: 'Whole map', left: 'Move left', right: 'Move right', up: 'Move up', down: 'Move down',
    selectAll: 'Select all', selected: 'Selected', deselect: 'Deselect', sortUp: 'Sort ascending', sortDown: 'Sort descending',
    filters: 'Chosen filters', removeFilter: 'Remove filter', clear: 'Clear', values: 'Values', comment: 'Write a comment', addComment: 'Add comment',
    save: 'Save', discard: 'Discard', unsaved: 'Unsaved changes', saved: 'Saved', leaveTitle: 'Leave without saving?', leaveText: 'Your changes will be lost.', leave: 'Leave without saving',
    retry: 'Try again', lost: 'No connection since', connect: 'Connect now', running: 'Running', stop: 'Stop',
    filter: 'Filters', show: 'Show', showNew: 'Show new', order: 'Order', direction: 'Direction', ascending: 'Ascending', descending: 'Descending',
    weekdays: 'Mo Tu We Th Fr Sa Su', date: 'Date', from: 'From', to: 'To', previousMonth: 'Previous month', nextMonth: 'Next month', today: 'Today', last7: 'Last 7 days', last30: 'Last 30 days', thisYear: 'This year',
    badDate: 'Enter a date such as 2026-12-18.', badOrder: 'The end is before the start.', badLimit: 'This date cannot be chosen.',
    signIn: 'Sign in', email: 'Email', password: 'Password', passkey: 'Use a passkey', forgot: 'I forgot my password', or: 'or',
    noEmail: 'Enter your email.', noPassword: 'Enter your password.', refused: 'The email or the password is wrong.', unreachable: 'The server does not answer. Try again in a moment.',
  },
}
export const LangContext = createContext<Lang>('pl')
export const useTexts = () => TEXTS[useContext(LangContext)]
