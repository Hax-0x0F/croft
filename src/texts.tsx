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
  },
  en: {
    skip: 'Skip to content', back: 'Back to the list', close: 'Close', cancel: 'Cancel', more: 'More', notices: 'Notices',
    help: 'Help', account: 'Account', nothing: 'Nothing new.', fold: 'Fold the menu', unfold: 'Unfold the menu', loading: 'Loading', expand: 'Show details', collapse: 'Hide details',
    zoomIn: 'Zoom in', zoomOut: 'Zoom out', fit: 'Whole map', left: 'Move left', right: 'Move right', up: 'Move up', down: 'Move down',
    selectAll: 'Select all', selected: 'Selected', deselect: 'Deselect', sortUp: 'Sort ascending', sortDown: 'Sort descending',
    filters: 'Chosen filters', removeFilter: 'Remove filter', clear: 'Clear', values: 'Values', comment: 'Write a comment', addComment: 'Add comment',
  },
}
export const LangContext = createContext<Lang>('pl')
export const useTexts = () => TEXTS[useContext(LangContext)]
