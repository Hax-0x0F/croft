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
