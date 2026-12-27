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
- **In the last minute the row grows and its button is the main one.** Every other main button, of the box, a form, the
  right column or a page, looks like a usual one for that time and still works. A screen reader hears once more that the
  end is near. It also holds when less than a minute is left at the start. (test)
- **After the end the person signs in within the box, over the page** (`Shell session`), with a password, a passkey or
  the provider. On a phone the box comes up from the bottom. No sentence says that the form stays, and after signing in
  nothing is said. Escape does not close it. The project gives: the way to sign in, `problem` and `busy`. (types for the
  way, test for the box)
- **Until somebody signs in, the page is blurred and out of reach:** the keyboard and a screen reader get only the
  box, with the row of a lost connection above it. What was typed stays, in a `Form`, in the fields of the right column
  and on a page of settings. The focus goes into the box, and after signing in back to where the person was. (test)
- **The box signs in only the person whose session has ended.** "This is not me" leads to the sign-in screen, and
  whoever signs in there starts anew, at the start of the panel. No question about unsaved changes comes on the way,
  so a press by mistake loses what was typed. The project gives: the sign-in screen and what "This is not me" does.
  (types for saying what it does, test for no question, person for the sign-in screen and the start)
- **Another account starts the panel anew.** A provider can give another account than the one asked for. Nothing that
  the first person typed or opened stays: not the values, a list, the search or the help. The project gives: who signed
  in. (test)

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
if (notMe) return <SignIn name="Shop" onSubmit={signInAsAnyone} />

const session: Session = ended
  ? { user, ended: { busy, problem, onNotMe: () => setNotMe(true), onSubmit: (password) => signIn(user, password), onPasskey } }
  : endsAt ? { user, ends: endsAt, staying, onStay }
  : { user }

<Shell session={session} lost={lost} …>
```

- **The app knows when the session ends**, from its server, and sets `ends` or `ended`. The library only counts down.
  `ends` is measured against `CroftProvider now`, so give that clock when the server's differs from the browser's.
- `user` is `{ id, name, note }`. `id` tells two people apart, so it is the same for the same account every time.
  `note`, such as an e-mail, stands under the name, and a password manager takes it for the user name.
- `onSubmit(password)` checks the password of `user`. `onPasskey()` takes only a passkey of `user`.
- **`onNotMe` shows `SignIn` in place of the `Shell`**, or goes to the address of the sign-in screen, also with
  `location.assign`: the library has stopped asking about unsaved changes by then. After signing in there, show the
  start of the panel, whatever address the first person was at.
- **Keep nothing of the person above the `Shell`.** State that the app holds around it, a draft in a store, or what the
  address holds, is the app's to drop on `onNotMe` and on another `user.id`.
- **Give a new `user` in the same update that takes `ended` away.** The library starts the panel anew when `user.id`
  changes. Otherwise the second person sees the values of the first one for a moment. Lead them elsewhere when they may
  not see this screen.
- **With a provider, do not leave the page**, or what was typed is gone. Open the provider in a new window
  (`window.open` in `onPress`, which `other` tells to offer another account), let its last page tell the panel, and then
  set the session. The provider of `SignInAgain` is the same `Provider` as that of `SignIn`.
- While the server does not answer, give `problem: 'unreachable'`.

Limits: an app that leaves the page for another account before it has drawn the new `user` gets the browser's question
about the first person's changes. A sign-in with a one-time code is not offered in the box. Tried with made-up sessions
in Chromium, not with a real identity provider, not on a phone and with no screen reader.
