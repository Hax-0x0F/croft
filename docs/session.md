# Signing in and the session

Rules for how a person gets in and stays in. They are part of the [HIG](../HIG.md), and each says who holds it in the
same way: **types**, **test** or **person**. [In code](#in-code) says how an app writes them. The app talks to its
server and knows who is signed in. The library draws.

## Through an outside provider

- **A panel without a password has the same two parts as one with a password.** The accent takes more room, and there
  is one button. On a phone the accent part fills the screen with the name and the picture, and the button is at the
  bottom. Without a picture that part is a large empty area. The project gives: the name of the provider and, if it
  wants, an icon. (types: a panel has a password or a provider, not both)
- **The screen says when the provider did not let the person in.** After a refusal the button offers another account,
  because the same one would be refused again, and the sentence says whom to ask for access. When the provider did not
  answer, the button tries again. The button that is next has the focus, and the sentence is read with it. A person who
  cancels at the provider sees the plain screen. The project gives: `problem` and whom to ask. (test)
- **The person comes back to the address they came from, and never to another origin.** The library gives that address
  to the button, and `returnAddress` checks what comes back. The app keeps it across the way to the provider and
  redirects to it. (test for `returnAddress`, person for using it)

## The box at the bottom

- **One box at the bottom center holds all that goes on:** the end of the session, the lost connection and the unsaved
  changes of a page of settings, a row for each, in this order. The bar of selected rows stays the lowest, under the
  box. On a phone the button for new entries lies above the box, and a message with "Undo" is on top of all. On a phone
  the box stands above the menu, and above the buttons of fields in the right column. The project gives: `session` and
  `lost` of `Shell`, `save` of `Page`. (types for the rows, test for their places)

## The end of a session

- **A row warns before the end, and one press makes the session longer** (WCAG 2.2.1). It counts the time down, and a
  screen reader hears once at what hour the session ends. Without a connection the button says why it cannot be used.
  The project gives: when it ends, at least 20 seconds ahead and better some minutes, and how to stay. (test for the
  row, person for the time)
- **After the end a person signs in within the box, over the page** (`Shell session`), with a password, a passkey or
  the provider. On a phone the box comes up from the bottom. No sentence says that the form stays. Escape does not
  close it. The project gives: the way to sign in, `problem` and `busy`. (types for the way, test for the box)
- **Until somebody signs in, the page is blurred and out of reach:** the keyboard and a screen reader get only the
  box, with the row of a lost connection above it. What was typed stays, in a `Form`, in the fields of the right column
  and on a page of settings. The focus goes into the box, and after signing in back to where the person was. (test)
- **Another person loses what the first one had not saved, and the box says so before.** "This is not me" asks for
  their e-mail or user name too. With a provider the box says it also before the first press, because the provider may
  give another account. It says so only while a `Form`, fields in the right column or a page of settings hold a change.
  When another `user.id` comes, the screen starts anew, so that nothing typed by the first person is shown. The project
  gives: who signed in. (test)

## In code

### Sign-in through a provider

```tsx
<SignIn name="Shop" problem={problem} busy={busy} provider={{
  name: 'Klon', ask: 'Anna Lis',
  onPress: ({ back, other }) => {
    const to = new URL('/auth/start', location.origin)
    to.searchParams.set('back', back)
    if (other) to.searchParams.set('prompt', 'select_account')
    location.assign(to)
  },
}} />
```

- `back` is the address of the page that shows `SignIn`, from its path on. Show `SignIn` in place of the `Shell`, at the
  address that the person asked for, and `back` is where they wanted to go. A panel with a sign-in address of its own
  takes the address from there in place of `back`.
- `other` asks for the account choice of the provider. It is set after a refusal.
- The app keeps `back` while the person is at the provider: in its server session, or in `state` of the request.
- **Check it where you redirect.** A server checks it there, because anyone can write it into a link. In the browser,
  `returnAddress(text, start)` gives a path of this origin, or `start` for anything else: another host or port, another
  scheme, a path that begins with two slashes.
- Give `problem="refused"` when the provider or the panel refuses the account, and `"unreachable"` when the provider
  does not answer. Set `busy` from the press until the page is left or an answer has come.

A password form needs none of this: the app shows `SignIn` at the address that the person asked for, and draws the
screen of that address after signing in.

### The session

```tsx
const session: Session = ended
  ? { user, ended: { busy, problem, onSubmit: (password, other) => signIn(other ?? user.note, password), onPasskey } }
  : endsAt ? { user, ends: endsAt, staying, onStay }
  : { user }

<Shell session={session} lost={lost} …>
```

- **The app knows when the session ends**, from its server, and sets `ends` or `ended`. The library only counts down.
  `ends` is measured against `CroftProvider now`, so give that clock when the server's differs from the browser's.
- `user` is `{ id, name, note }`. `id` tells two people apart, so it is the same for the same account every time.
  `note`, such as an e-mail, stands under the name, and a password manager takes it for the user name.
- **Give the new `user` in the same update that takes `ended` away.** Otherwise the second person sees the values of the
  first one for a moment.
- **Keep nothing of the person above the `Shell`.** The library starts anew what stands inside `Shell`. State that the
  app holds around it, a draft in a store, or what the address holds, is the app's to drop: key it by `user.id` too.
  Lead the second person elsewhere when they may not see this screen.
- `onSubmit(password, other)`: without `other`, check the password of `user`. With it, sign in that person.
- `onPasskey(other)`: without `other`, accept only a passkey of `user`, or the next person loses the changes with no
  word before.
- **With a provider, do not leave the page**, or what was typed is gone. Open the provider in a new window
  (`window.open` in `onPress`, which `other` tells to offer another account), let its last page tell the panel, and then
  set the session. The provider of `SignInAgain` is the same `Provider` as that of `SignIn`.
- While the server does not answer, give `problem: 'unreachable'`.

Limits: the box warns of unsaved changes only for `Form`, `EditPane` and `Page save`. A comment that a person types, or
fields of the app's own, are lost without a word. A sign-in with a one-time code is not offered in the box. Tried with
made-up sessions in Chromium, not with a real identity provider, not on a phone and with no screen reader.
