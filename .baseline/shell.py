"""Read a shell command the way the hooks need it: which programs run, with which arguments, and where output goes.

parse() reads quotes, comments, heredocs, redirects, pipelines and substitutions, and follows the programs that run
other commands (sh -c, ssh, xargs, find -exec, docker exec, a script that the same command wrote). Text that nothing
runs, such as a commit message or a grep pattern, is an argument and never a command. commands() is the short form.
"""
import re

SHELLS = {"sh", "bash", "zsh", "dash", "ksh"}
SOURCES = {".", "source"}
SWITCHES = {"su", "runuser"}
SSH = {"ssh", "autossh"}
TYPED = {"tmux", "screen", "expect", "script", "minicom", "picocom", "tio", "cu", "nc", "ncat", "socat", "telnet",
         "at", "batch"}
# Programs that run a command from any place in their line. Their options are not read.
WRAPPERS = {"npx", "bunx", "strace", "ltrace", "unshare", "systemd-run", "nix", "nix-shell", "taskset", "chrt"}
INTERPRETERS = re.compile(r"(?:python|perl|ruby|node)[\d.]*")
# Calls that run a command, by what the program imports, and the calls that type into a terminal or a device.
CALLS = re.compile(r"\b(?:subprocess\.\w+|os\.(?:system|popen|(?:posix_)?spawn\w*|exec\w*)|system|popen|exec(?:Sync|File|FileSync|[vl]p?e?)?"
                   r"|child_process\.\w+|qx)\s*(?=\()", re.I)
IMPORTED = {"subprocess": r"run|call|check_call|check_output|Popen|getoutput|getstatusoutput", "child_process": r"spawn(?:Sync)?|fork",
            "pexpect": r"spawn|run|sendline|send", "paramiko": r"exec_command|send", "serial": r"write|writelines"}
SCRIPT_CALL = re.compile(r"\b(?:system|exec|do shell script)\s+(?=[\"'])|(?=`)")  # Perl, Ruby and AppleScript need no brackets
# Programs that only run the rest of their line: options with a value (short, long), words of their own.
PREFIXES = {"sudo": ("CDghpRrTtUu", ("user", "group", "host", "prompt", "chdir"), 0), "doas": ("Cu", (), 0),
            "env": ("uCSP", ("unset", "chdir", "split-string"), 0), "time": ("fo", ("format", "output"), 0),
            "exec": ("a", (), 0), "nohup": ("", (), 0), "command": ("", (), 0), "builtin": ("", (), 0),
            "noglob": ("", (), 0), "busybox": ("", (), 0), "toybox": ("", (), 0), "setsid": ("", (), 0), "unbuffer": ("", (), 0), "chronic": ("", (), 0),
            "timeout": ("ks", ("kill-after", "signal"), 1), "gtimeout": ("ks", ("kill-after", "signal"), 1),
            "nice": ("n", ("adjustment",), 0), "ionice": ("cnpPu", ("class", "classdata"), 0), "caffeinate": ("tw", (), 0),
            "stdbuf": ("ioe", ("input", "output", "error"), 0), "sshpass": ("pfdP", (), 0),
            "flock": ("wE", ("timeout", "conflict-exit-code"), 1)}
OPENERS = {"if", "while", "until", "{"}
LOOPS = {"for", "case", "select"}
MIDDLE = {"then", "do", "else", "elif", "!", "coproc"}
CLOSERS = {"fi", "done", "esac", "}"}
ASSIGN = re.compile(r"(\w+)\+?=")
REDIRECT = re.compile(r"(\d+|\{\w+\})?(<<<|<<-|<<|<>|<&|<|>>|>\||>&|&>>|&>|>)")
TERMINAL = re.compile(r"/dev/(?:tty[A-Za-z]|cu\.|pts/|serial/)")  # what arrives there is typed into a console
HEREDOC = re.compile(r"<<-?[ \t]*(['\"]?)\\?([^\s'\"<>|;&()]+)\1")
STRING = re.compile(r"\"\"\"(.*?)\"\"\"|'''(.*?)'''|\"((?:\\.|[^\"\\])*)\"|'((?:\\.|[^'\\])*)'", re.S)
MAX_DEPTH = 12


class Word:
    """value: without quotes. masked: quoted text as underscores. live: without the text in which $NAME stays as it is."""
    __slots__ = ("value", "raw", "masked", "live", "quoted")

    def __init__(self, value, raw=None, masked=None, live=None, quoted=False):
        self.value, self.quoted = value, quoted
        self.raw = value if raw is None else raw
        self.masked = value if masked is None else masked
        self.live = value if live is None else live


class Redirect:
    """body: the text of a heredoc or here-string. ran: a program runs that text."""
    __slots__ = ("fd", "op", "target", "body", "ran")

    def __init__(self, fd, op, target):
        self.fd, self.op, self.target, self.body, self.ran = fd, op, target, target if op == "<<<" else None, False


class Command:
    """One simple command. next: the command that reads its output. captured: its output goes into $(...).
    remote: "" or where it runs (ssh, container, device). via: "xargs" when more arguments come at run time."""

    def __init__(self, words, assigns=(), redirects=(), remote="", scope=(), raw=None, full=None, via=""):
        self.name = words[0] if words else Word("")
        self.prog = self.name.value.rsplit("/", 1)[-1]
        self.argw = list(words[1:])
        self.words = [w.masked for w in words]
        self.raw = " ".join(w.raw for w in words) if raw is None else raw
        self.full = self.raw if full is None else full
        self.assigns, self.redirects = dict(assigns), list(redirects)
        self.remote, self.scope, self.via = remote, scope, via
        self.next, self.captured, self.inner, self.code, self.done = None, False, [], [], False

    @property
    def args(self):
        return [w.value for w in self.argw]

    def writes(self):
        """The files that get its output. /dev/null is none."""
        return [r.target for r in self.redirects if r.fd in ("", "1") and r.op in (">", ">>", ">|", "&>", "&>>", ">&")
                and not (r.op == ">&" and re.fullmatch(r"\d+|-", r.target)) and r.target != "/dev/null"]

    def discards(self):
        return any(r.fd in ("", "1") and r.op.strip("&") in (">", ">>", ">|") and r.target == "/dev/null" for r in self.redirects)

    def reads(self):
        return [r.target for r in self.redirects if r.op == "<"]


def text_of(word):
    return word if isinstance(word, str) else word.value


def options(args, shorts="", longs=(), stop=False):
    """([(flag, value)], the other words). shorts and longs take a value. stop: options end at the first other word."""
    flags, rest, i = [], [], 0
    while i < len(args):
        a = text_of(args[i])
        i += 1
        if a == "--":
            return flags, rest + list(args[i:])
        if a.startswith("--"):
            name, eq, value = a.partition("=")
            if not eq and name[2:] in longs and i < len(args):
                value, i = text_of(args[i]), i + 1
            flags.append((name, value))
        elif a.startswith("-") and len(a) > 1:
            for k, ch in enumerate(a[1:], 2):
                if ch in shorts:
                    value = a[k:]
                    if not value and i < len(args):
                        value, i = text_of(args[i]), i + 1
                    flags.append(("-" + ch, value))
                    break
                flags.append(("-" + ch, ""))
        else:
            rest.append(args[i - 1])
            if stop:
                return flags, rest + list(args[i:])
    return flags, rest


# Reading the text ------------------------------------------------------------------------------------------------

def tick_end(s, i):
    """The index after the backtick that closes the one at i."""
    i += 1
    while i < len(s) and s[i] != "`":
        i += 2 if s[i] == "\\" else 1
    return min(i + 1, len(s))


def quote_end(s, i):
    """The index after the quote that closes the one at i."""
    if s[i] == "'":
        end = s.find("'", i + 1)
        return len(s) if end < 0 else end + 1
    i += 1
    while i < len(s) and s[i] != '"':
        if s[i] == "\\":
            i += 2
        elif s[i] == "`":
            i = tick_end(s, i)
        elif s[i] == "$" and s[i + 1:i + 2] in ("(", "{"):
            i = close(s, i + 1, in_quotes=True)
        else:
            i += 1
    return min(i + 1, len(s))


def comment_at(s, i):
    return s[i] == "#" and (i == 0 or s[i - 1] in " \t\n;&|()")


def heredoc_end(s, i, word, strip):
    """(end of the body that starts at i, index after its closing line)."""
    at = i
    while at < len(s):
        stop = s.find("\n", at)
        stop = len(s) if stop < 0 else stop
        line = s[at:stop]
        if (line.lstrip("\t") if strip else line).rstrip("\r") == word:
            return at, min(stop + 1, len(s))
        at = stop + 1
    return len(s), len(s)


def close(s, i, in_quotes=False):
    """The index after the bracket that closes the ( or { at i, past quotes, comments and heredocs."""
    opening, closing = s[i], {"(": ")", "{": "}"}[s[i]]
    depth, docs = 0, []
    while i < len(s):
        c = s[i]
        if c == "\\":
            i += 2
            continue
        if c == '"' or c == "'" and not (in_quotes and opening == "{"):
            i = quote_end(s, i)
            continue
        if c == "`":
            i = tick_end(s, i)
            continue
        if opening == "(" and comment_at(s, i):
            end = s.find("\n", i)
            i = len(s) if end < 0 else end
            continue
        if opening == "(" and s.startswith("<<", i):
            m = None if s.startswith("<<<", i) else HEREDOC.match(s, i)
            if m:
                docs.append((m.group(2), s.startswith("<<-", i)))
            i = m.end() if m else i + (3 if s.startswith("<<<", i) else 2)
            continue
        if c == "\n" and docs:
            i += 1
            for word, strip in docs:
                i = heredoc_end(s, i, word, strip)[1]
            docs = []
            continue
        depth += (c == opening) - (c == closing)
        i += 1
        if depth == 0:
            return i
    return len(s)


class Reader:
    """Splits one text into commands."""

    def __init__(self, text, remote, scope, depth):
        if depth > MAX_DEPTH:
            raise ValueError("the command is nested too deep to read")
        self.s, self.remote, self.scope, self.depth = text, remote, scope, depth
        self.i, self.out, self.docs, self.bodies = 0, [], [], []
        self.words, self.redirects, self.tail, self.left, self.groups = [], [], None, [], []
        self.begin = self.name_at = 0

    # words

    def substitute(self, text):
        found = parse(text, self.remote, self.scope + (object(),), self.depth + 1)
        for c in still_open(found):
            c.captured = True
        self.out += found
        # $(cat <<E) is its text: what gets the word can run that text.
        only = found[0] if len(found) == 1 else None
        bodies = [r.body for r in only.redirects if r.body is not None] if only and only.prog == "cat" and not only.args else []
        return bodies[-1].rstrip("\n") if bodies else None

    def substitutions(self, text):
        """Read the commands inside a double-quoted text, a ${...} or an unquoted heredoc. Returns the text with the
        output of those that is known."""
        i, last, out = 0, 0, []

        def put(start, end, known):
            nonlocal last
            if known is not None:
                out.extend((text[last:start], known))
                last = end

        while i < len(text):
            if text[i] == "\\":
                i += 2
            elif text[i] == "`":
                end = tick_end(text, i)
                put(i, end, self.substitute(re.sub(r"\\([`$\\])", r"\1", text[i + 1:end].rstrip("`"))))
                i = end
            elif text.startswith("$(", i):
                end = close(text, i + 1)
                inner = text[i + 2:end - 1] if text[end - 1:end] == ")" else text[i + 2:]
                if inner.startswith("("):  # $((...))
                    self.substitutions(inner)
                else:
                    put(i, end, self.substitute(inner))
                i = end
            else:
                i += 1
        return "".join(out) + text[last:]

    def word(self, literal=False):
        """The word at the current place. literal: inside [[ ]], where ( | & < > are no operators."""
        s, start = self.s, self.i
        if literal and s.startswith("]]", start):
            self.i += 2
            return Word("]]")
        value, live, masked, quoted, i = [], [], [], False, start
        while i < len(s):
            c, end, known = s[i], i + 1, None
            if c in " \t\n" or not literal and c in ";&|)":
                break
            if not literal and c in "<>(":
                if c in "<>" and s[i + 1:i + 2] == "(":  # <(...) and >(...)
                    end = close(s, i + 1)
                    self.substitute(s[i + 2:end - 1])
                elif c == "(" and i > start and s[i + 1:i + 2] != ")":  # an array or a glob qualifier
                    end = close(s, i)
                    self.substitutions(s[i:end])
                else:
                    break
            elif c == "\\":
                end = i + 2
                quoted = True
                if s[i + 1:end] != "\n":
                    value.append(s[i + 1:end])
                    masked.append(s[i:end])
                i = end
                continue
            elif c in "'\"" or c == "$" and s[i + 1:i + 2] in ("'", '"'):
                at = i + (c == "$")
                end = quote_end(s, at)
                body = s[at + 1:end - 1] if s[end - 1:end] == s[at] and end - 1 > at else s[at + 1:end]
                quoted = True
                if s[at] == '"':
                    live.append(re.sub(r"\\.", "", body, flags=re.S))
                    body = self.substitutions(body)
                    body = re.sub(r"\\([\\\"$`\n])", lambda m: m.group(1).strip("\n"), body)
                elif c == "$":
                    body = body.replace("\\n", "\n").replace("\\t", "\t")
                value.append(body)
                masked.append(s[at] + "_" * (end - at - 2) + s[at])
                i = end
                continue
            elif c == "`":
                end = tick_end(s, i)
                known = self.substitutions(s[i:end])
            elif c == "$" and s[i + 1:i + 2] in ("(", "{"):
                end = close(s, i + 1)
                if s[i + 1] == "(":
                    known = self.substitutions(s[i:end])
                else:
                    self.substitutions(s[i + 2:end])
            for part in (value, live, masked):
                part.append(s[i:end] if known is None or part is not value else known)
            i = end
        self.i = i
        return Word("".join(value), s[start:i], "".join(masked), "".join(live), quoted) if i > start else None

    # commands

    def finish(self):
        """End the command being read. Returns the commands whose output is its output, or None when there was none."""
        words, redirects, tail = self.words, self.redirects, self.tail
        self.words, self.redirects, self.tail = [], [], None
        if tail is not None:
            for c in tail:
                c.redirects += redirects
            return tail
        if not words and not redirects:
            return None
        flat = lambda text: re.sub(r"\\\n[ \t]*", " ", text)  # noqa: E731
        c = simple(words, redirects, self.remote, self.scope, flat(self.s[self.begin:self.i]))
        self.out.append(c)
        for before in self.left:
            before.next = c
        self.left = []
        return [c]

    def end_of_command(self, pipe=False):
        done = self.finish()
        if done is not None:
            self.left = still_open(done) if pipe else []

    def close_group(self, kinds):
        if self.groups and self.groups[-1][0] in kinds:
            _, first, self.scope = self.groups.pop()
            self.tail = still_open(self.out[first:])

    def read_bodies(self):
        for redirect, quoted, strip in self.docs:
            end, after = heredoc_end(self.s, self.i, redirect.target, strip)
            redirect.body = self.s[self.i:end]
            self.bodies.append((redirect, quoted, self.i, after))
            if not quoted:
                self.substitutions(redirect.body)
            self.i = after
        self.docs = []

    def redirect(self, m):
        self.i = m.end()
        while self.s[self.i:self.i + 1] in (" ", "\t"):
            self.i += 1
        target = self.word() or Word("")
        r = Redirect(m.group(1) or "", m.group(2), target.value)
        self.redirects.append(r)
        if r.op in ("<<", "<<-"):
            self.docs.append((r, target.quoted, r.op == "<<-"))

    def keyword(self, word):
        """A reserved word at the start of a command. True: it is no part of the command."""
        if self.words or word.quoted:
            return False
        if word.value in OPENERS | LOOPS:
            self.groups.append(("word", len(self.out), self.scope))
            return word.value in OPENERS
        if word.value in CLOSERS:
            self.close_group(("word",))
            return True
        return word.value in MIDDLE

    def run(self):
        s = self.s
        while self.i < len(s):
            c = s[self.i]
            testing = bool(self.words) and self.words[0].value == "[[" and self.words[-1].value != "]]"
            if c in " \t" or c == "\n" and testing:
                self.i += 1
            elif s.startswith("\\\n", self.i):
                self.i += 2
            elif testing:
                self.words.append(self.word(literal=True))
            elif comment_at(s, self.i):
                end = s.find("\n", self.i)
                stop, self.i = self.i, len(s) if end < 0 else end
                if self.words or self.redirects:  # the comment is no part of the command
                    after, self.i = self.i, stop
                    self.end_of_command()
                    self.i = after
            elif c == "\n":
                self.end_of_command()
                self.i += 1
                self.read_bodies()
            elif REDIRECT.match(s, self.i) and not re.match(r"[<>]\(", s[self.i:self.i + 2]):
                if not self.words and not self.redirects:
                    self.begin = self.i
                self.redirect(REDIRECT.match(s, self.i))
            elif c in ";&|":
                both = s[self.i:self.i + 2]
                self.end_of_command(pipe=both == "|&" or c == "|" and both != "||")
                self.i += 2 if both in ("&&", "||", "|&", ";;", ";&") else 1
            elif c == "(":
                end = close(s, self.i)
                if s.startswith("((", self.i) and close(s, self.i + 1) == end - 1:  # arithmetic
                    self.substitutions(s[self.i:end])
                    self.i = end
                elif self.words and s[self.i:self.i + 2] == "()":  # a function starts: its name is no command
                    self.words, self.i = [], self.i + 2
                else:
                    self.end_of_command()
                    self.groups.append(("(", len(self.out), self.scope))
                    self.scope += (object(),)
                    self.i += 1
            elif c == ")":
                if self.groups and self.groups[-1][0] == "(":
                    self.end_of_command()
                    self.close_group(("(",))
                else:  # the pattern of a case branch
                    self.words, self.redirects = [], []
                self.i += 1
            else:
                at = self.i
                word = self.word()
                if word is None:
                    self.i += 1
                elif self.tail is None and not self.keyword(word):
                    if not self.words and not self.redirects:
                        self.begin = at
                    self.words.append(word)
        self.end_of_command()
        return self.out


def still_open(found):
    """The commands whose output leaves the group."""
    return [c for c in found if c.next is None and not c.captured]


def simple(words, redirects=(), remote="", scope=(), full=None, via=""):
    """The command that a list of words runs, past assignments and programs such as sudo and timeout."""
    assigns, first = {}, None
    while words:
        m = ASSIGN.match(words[0].raw)
        if m:
            assigns[m.group(1)] = words[0].value[m.end():]
            words = words[1:]
            continue
        prog = words[0].value.rsplit("/", 1)[-1]
        if prog not in PREFIXES:
            break
        first = words
        shorts, longs, own = PREFIXES[prog]
        flags, rest = options(words[1:], shorts, longs, stop=True)
        if prog == "command" and {"-v", "-V"} & {f for f, _ in flags}:
            break  # it only looks the program up
        words = rest[own:]
        if prog == "flock" and words and words[0].value == "-c":
            words = [Word("sh"), *words]
    words = words or first or []
    raw = None
    if full is not None and words and words[0].raw in full:
        raw = full[full.index(words[0].raw):]
    return Command(words, assigns, redirects, remote, scope, raw, full, via)


# Programs that run other commands ----------------------------------------------------------------------------------

DOCKER_LONG = ("name", "network", "env", "env-file", "volume", "user", "workdir", "publish", "label", "hostname", "mount",
               "entrypoint", "platform", "memory", "cpus", "restart", "device", "gpus", "file", "project-name", "index")
AFTER_DASHES = {"op": {"run"}, "aws-vault": {"exec"}, "chamber": {"exec"}, "npm": {"exec", "x"}, "doppler": {"run"}, "mise": {"exec", "x"}, "kubectl": {"exec"}, "oc": {"exec"}, "qm": {"guest"},
                "pct": {"exec"}, "lxc": {"exec"}, "incus": {"exec"}, "herdr": {"agent", "pane"}}
CONTAINERS = {"kubectl", "oc", "qm", "pct", "lxc", "incus"}


# Programs that a hook judges, and programs that take their names as plain words.
JUDGED = {"terraform", "tofu", "sops", "age", "rage", "op", "security", "keepassxc-cli", "ansible-playbook", "printenv", "curl", "dd", "flashrom",
          "nandwrite", "flash_erase", "flash_eraseall", "flashcp", "ubiformat", "mtd", "mtd_debug", "fw_setenv", "saveenv",
          "fastboot", "esptool", "esptool.py", "openocd", "adb", "cat", "less", "head", "tail", "sed", "awk", "grep", "strings",
          "xxd", "hexdump", "base64"} | SHELLS
PLAIN = {"", "for", "case", "select", "test", "[", "[[", "cd", "command", "export", "ls", "cp", "mv", "ln", "rm", "chmod", "chown",
         "file", "stat", "scp", "rsync", "tar", "zip", "unzip", "touch", "mkdir", "install", "make", "brew", "apt", "apt-get",
         "dnf", "pacman", "apk", "opkg", "pip", "pip3", "npm", "cargo", "pkill", "killall", "pgrep", "hash", "alias", "unalias",
         "systemctl", "tee", "sort", "uniq", "cut", "tr", "wc", "diff", "cmp", "jq", "yq", "open", "code"}


def shell_script(args):
    """(script text, script file, reads stdin) of sh ARGS."""
    script = stdin = False
    i = 0
    while i < len(args) and args[i][:1] in ("-", "+") and len(args[i]) > 1:
        a, i = args[i], i + 1
        if a == "--":
            break
        if a.startswith("--"):
            i += a in ("--rcfile", "--init-file")
            continue
        script, stdin = script or "c" in a, stdin or "s" in a
        i += "o" in a or "O" in a
    if script:
        return (args[i] if i < len(args) else ""), None, False
    return None, (args[i] if i < len(args) and not stdin else None), stdin or i >= len(args)


def interpreter(args, prog):
    """(code, words of the module or script it runs, reads stdin) of python, perl, ruby or node."""
    letter = "c" if prog.startswith("python") else "e"
    for i, a in enumerate(args):
        if i and args[i - 1] in ("-W", "-X"):
            continue
        if a == "-":
            return None, None, True
        if a == "-m" and letter == "c":
            return None, i + 1, False
        if re.fullmatch(rf"-\w*{letter}|--eval", a):
            return (args[i + 1] if i + 1 < len(args) else ""), None, False
        if not a.startswith("-"):
            return None, i, False
    return None, None, True


def started(c):
    """[(text or words, remote, via)]: what one command makes another program run."""
    p, args, w = c.prog, c.args, c.argw
    if p in SHELLS:
        script = shell_script(args)[0]
        return [(t, "", "") for t in (with_rest(script, args) if c.remote else [script])] if script else []
    if p == "eval":
        return [(" ".join(args), "", "")]
    if p == "trap":
        return [(args[0], "", "")] if args else []
    if p in SWITCHES:
        return [(t, "", "") for t in switched(c)]
    if p in SSH:
        rest = remote_command(args)
        return [(" ".join(rest), "ssh", "")] if rest else []
    if p == "adb":
        rest = options(args, "sHPLt", stop=True)[1]
        return [(" ".join(rest[1:]), "device", "")] if rest[1:] and rest[0] in ("shell", "exec-out") else []
    if p in ("docker", "podman", "nerdctl", "docker-compose"):
        rest = options(w, "Hcfp", DOCKER_LONG, stop=True)[1]
        while rest and rest[0].value in ("compose", "container"):
            rest = options(rest[1:], "fp", DOCKER_LONG, stop=True)[1]
        if rest and rest[0].value in ("exec", "run"):
            return [(options(rest[1:], "eulvwpmhca", DOCKER_LONG, stop=True)[1][1:], "container", "")]
        return []
    if p in ("chroot", "nsenter"):
        rest = options(w, "tSG" if p == "nsenter" else "", ("target", "userspec", "groups"), stop=True)[1]
        return [(rest[p == "chroot":], "container", "")]
    if p in ("xargs", "gxargs"):
        longs = ("arg-file", "delimiter", "max-args", "max-procs", "max-lines", "max-chars")
        return [(options(w, "aEIJLnPRSsd", longs, stop=True)[1], "", "xargs")]
    if p in ("find", "gfind", "fd"):
        out = []
        for i, a in enumerate(args):
            if a in ("-exec", "-execdir", "-ok", "-okdir") or p == "fd" and a in ("-x", "-X", "--exec", "--exec-batch"):
                end = next((n for n in range(i + 1, len(args)) if args[n] in (";", "+")), len(args))
                out.append((w[i + 1:end], "", "xargs"))
        return out
    if p in ("watch", "parallel"):
        rest = options(args, "njS" if p == "parallel" else "n", ("interval", "jobs"), stop=True)[1]
        end = next((i for i, a in enumerate(rest) if a.startswith(":::")), len(rest))
        return [(" ".join(rest[:end]), "", "xargs" if p == "parallel" else "")]
    if p == "sops":
        rest = options(args)[1]
        return [(rest[2], "", "")] if rest[:1] in (["exec-env"], ["exec-file"]) and len(rest) > 2 else []
    if p == "direnv" and args[:1] == ["exec"]:
        return [(w[2:], "", "")]
    if p in ("uv", "poetry", "pipenv") and args[:1] == ["run"]:
        return [(options(w[1:], "", ("with", "python", "project"), stop=True)[1], "", "")]
    if p == "herdr" and "--" not in args:
        rest = options(w, "", ("session", "machine", "remote"), stop=True)[1]
        if [x.value for x in rest[:2]] in (["pane", "run"], ["pane", "send-text"]):
            return typed(rest[3:], keys=True)
        return []
    if p in AFTER_DASHES and "--" in args and AFTER_DASHES[p] & set(args[:args.index("--")]):
        return [(w[args.index("--") + 1:], "container" if p in CONTAINERS else "", "")]
    if p == "expect":
        return typed([Word(re.sub(r"\bspawn\s+", "", x.value)) for x in w])
    if p in TYPED | WRAPPERS:
        return typed(w)
    if p == "osascript":
        return [(text, "", "") for i, a in enumerate(args[:-1]) if a == "-e" for text in called(args[i + 1])]
    if INTERPRETERS.fullmatch(p):
        code, at, _ = interpreter(args, p)
        return [(w[at:], "", "")] if at is not None and at < len(w) else [(strings, "", "") for strings in called(code or "")]
    if p not in PLAIN | QUIET:  # an unknown program that names one of these in its arguments may run it
        at = next((i for i, a in enumerate(args) if base(a) in JUDGED), None)
        return [(w[at:], "", "")] if at is not None else []
    return []


def switched(c):
    """What su runs: the text after -c, with and without the words that follow it, or the words after the user."""
    valued = "cgGsuw", ("command", "shell", "group", "user")
    flags, rest = options([w for w in c.argw if w.value != "-"], *valued, stop=True)
    if any(f in ("-u", "--user") for f, _ in flags):  # runuser -u USER COMMAND
        return [rest] if rest else []
    if len(rest) > 1 and re.match(r"-\w*c$|--command\b", text_of(rest[1])):  # su USER -c TEXT
        flags = options(rest[1:], *valued, stop=True)[0]
    text = next((v for f, v in flags if f in ("-c", "--command")), None)
    if text is not None:
        return with_rest(text, c.args)
    return [rest[1:]] if rest[1:] else []


def with_rest(text, args):
    """The text after -c, and that text with the words behind it: ssh and adb drop the quotes that held them together."""
    behind = args[args.index(text) + 1:] if text in args else []
    return list(dict.fromkeys([text, " ".join([text, *behind])]))


def remote_command(args):
    """The words after the host of ssh ARGS."""
    valued = "BbcDEeFIiJLlmOopQRSWw"
    rest = options(args, valued, stop=True)[1]
    return options(rest[1:], valued, stop=True)[1]


def typed(words, keys=False):
    """Text that goes to a terminal: a quoted text, and each run of words, can be a command there."""
    keys = keys or any(w.value in ("send-keys", "send", "stuff") for w in words)
    texts = [re.sub(r"\\[nr]|\^M", "\n", w.value) for w in words]
    out = [(t, "", "") for t in texts if re.search(r"\s", t) or keys and t and not t.startswith("-")]
    return out + [(words[i:], "", "") for i in range(len(words))
                  if not words[i].value.startswith("-") and (i + 1 < len(words) or words[i].value in JUDGED)]


def expression(code, i):
    """The code from i to the end of its brackets, or of its line."""
    if code[i:i + 1] == "`":
        return code[i:tick_end(code, i)]
    depth, at = 0, i
    while at < len(code):
        m = STRING.match(code, at)
        if m:
            at = m.end()
            continue
        if code[at] in ")]}" and depth <= 1:
            return code[i:at + (depth == 1)]
        depth += (code[at] in "([{") - (code[at] in ")]}")
        if code[at] in "\n;" and depth <= 0:
            break
        at += 1
    return code[i:at]


def called(code):
    """The commands that the calls in a Python, Perl, Ruby, JavaScript or AppleScript program run: the strings in the
    arguments, and those of the variables there."""
    code = re.sub(r"\bqq?(?:\((.*?)\)|\{(.*?)\})", lambda m: '"' + re.sub(r'(["\\])', r"\\\1", m.group(1) or m.group(2) or "") + '"', code)
    names = "|".join(calls for module, calls in IMPORTED.items() if re.search(rf"\b{module}\b", code))
    starts = [m.end() for m in CALLS.finditer(code)] + [m.end() for m in SCRIPT_CALL.finditer(code)]
    starts += [m.end() for m in re.finditer(rf"\b(?:{names})\s*(?=\()", code)] if names else []
    inside = [m.span() for m in STRING.finditer(code)]
    out, seen, todo = [], set(), [expression(code, i) for i in starts if not any(a < i < b - 1 for a, b in inside)]
    while todo:
        text = todo.pop(0)
        out += [x for x in commands_in(text) if x not in out]
        for name in re.findall(r"(?<![.\w])[A-Za-z_]\w*(?!\s*[(=]|\w)", STRING.sub("''", text)):
            if name not in seen:
                seen.add(name)
                todo += [expression(code, m.end()) for m in re.finditer(rf"(?<![.\w])\$?{name}\s*(?:=(?!=)|\bin\b)\s*", code)]
                for f in re.findall(rf"\b(?:def|function)\s+(\w+)\s*\([^)]*\b{name}\b", code):  # an argument of a function
                    todo += [expression(code, m.end()) for m in re.finditer(rf"(?<!def )(?<!function )\b{f}\s*(?=\()", code)]
    return [[Word(w) for w in x] if isinstance(x, tuple) else x for x in out]


def commands_in(text):
    """A string is a command line, and strings with commas between them are the words of one command (as a tuple)."""
    if text.startswith("`"):
        return [text.strip("`")]
    out, run, last = [], [], 0
    for m in list(STRING.finditer(text)) + [None]:
        gap = text[last:m.start()] if m else ""
        plain = next(g for g in m.groups() if g is not None).replace("\\n", "\n").replace('\\"', '"').replace("\\'", "'") if m else ""
        if m and run and re.fullmatch(r"\s*,\s*\[?\s*[rbuf]*", gap):
            run.append(plain)
        elif m and run and re.fullmatch(r"\s*\+?\s*[rbuf]*", gap):
            run[-1] += plain
        else:
            out += [tuple(run)] if len(run) > 1 else run
            run = [plain] if m else []
        last = m.end() if m else last
    return out


def expand(c, depth):
    """Add what c runs, and let it inherit where the output of c goes."""
    found = []
    for what, remote, via in started(c):
        remote, scope = "ssh" if remote == "ssh" else c.remote or remote, c.scope + (object(),)
        if isinstance(what, str):
            found += parse(what, remote, scope, depth + 1)
        elif what:
            d = simple(what, remote=remote, scope=scope, via=via)
            found += [d] + expand(d, depth + 1)
    if depth > MAX_DEPTH:
        raise ValueError("the command is nested too deep to read")
    inherit(c, found)
    return found


def inherit(c, found):
    outer = [r for r in c.redirects if r.op.lstrip("&").startswith(">")]
    for d in still_open(found):
        d.next, d.captured = c.next, c.captured
        d.redirects += outer
    c.inner += found


def base(path):
    return path.rsplit("/", 1)[-1]


def runs_stdin(c):
    """The commands in c that run the text on their stdin."""
    if c.prog in SHELLS and shell_script(c.args)[2] or c.prog in SWITCHES and not switched(c) \
            or c.prog in ("sudo", "doas") and any(re.fullmatch(r"-\w*[si]", a) for a in c.args) \
            or c.prog == "osascript" and "-e" not in c.args and not [a for a in c.args if not a.startswith("-")] \
            or c.prog in SSH and not remote_command(c.args) or c.prog in TYPED \
            or c.prog == "adb" and c.args[-1:] == ["shell"] or INTERPRETERS.fullmatch(c.prog) and interpreter(c.args, c.prog)[2]:
        return [c]
    return [d for inner in c.inner for d in runs_stdin(inner)]


def runs_file(c, name):
    """c runs the file, as a program, a script or its stdin."""
    if c.prog == name:
        return True
    return bool((c.prog in SHELLS | SOURCES | SSH | TYPED or INTERPRETERS.fullmatch(c.prog))
                and name in [base(x) for x in c.args + c.reads()])


def feed(found, depth):
    """Add the commands in a heredoc, or in the text of echo, that a program in the same command runs."""
    more = []
    for c in [c for c in found if not c.done]:
        bodies = [r for r in c.redirects if r.body is not None and not r.ran]
        text = "\n".join(r.body for r in bodies)
        if c.prog in ("echo", "printf") and (c.next or c.writes()):
            text = re.sub(r"\\[nr]", "\n", " ".join(a for a in c.args if not re.fullmatch(r"-[neE]+", a)))
        if not text.strip():
            continue
        chain, files, consoles = [c], [], []
        while chain[-1].next is not None and chain[-1].next not in chain:
            chain.append(chain[-1].next)
        for d in chain:
            targets = d.writes() + (options(d.args)[1] if d.prog == "tee" else [])
            files += [base(f) for f in targets if not f.startswith("/dev/")]
            consoles += [d] if any(TERMINAL.match(f) for f in targets) else []
        runners = [(d, "") for link in (chain if bodies else chain[1:]) for d in runs_stdin(link)]
        runners += [(d, f) for f in files if f for d in found if d is not c and runs_file(d, f)]
        for d, name in runners + [(d, None) for d in consoles]:
            for r in bodies:
                r.ran = True
            d.code.append(text)
            code = INTERPRETERS.fullmatch(d.prog) or d.prog == "osascript" or re.search(r"\.(?:py|pl|rb|m?js)$", name or "")
            remote = "ssh" if d.prog in SSH else d.remote or ("device" if name is None else "")
            for what in called(text) if code else [text]:
                new = parse(what, remote, d.scope + (object(),), depth + 1) if isinstance(what, str) else \
                    [simple(what, remote=remote, scope=d.scope)]
                inherit(d, new)
                more += new
    return more


def read(command, remote="", scope=(), depth=0):
    reader = Reader(command, remote, scope, depth)
    found = []
    for c in reader.run():
        found += [c] if c.done else [c] + expand(c, depth)
    found += feed(found, depth)
    for c in found:
        c.done = True
    return reader, found


def parse(command, remote="", scope=(), depth=0):
    """Every command that the text runs, the nested ones after the command that starts them."""
    return read(command, remote, scope, depth)[1]


def commands(command):
    """(program, words with quoted text masked, the command as written) for each command that runs on this machine."""
    return [(c.prog, c.words, c.raw) for c in parse(command) if c.prog and not c.remote]


HELP = {"--help", "-help", "-h", "--version", "-V"}


def asks_help(args):
    return bool(args) and set(args) <= HELP


# Programs that only show or store the text they get.
QUIET = {"git", "gh", "tea", "echo", "printf", "grep", "egrep", "fgrep", "rg", "cat", "less", "head", "tail", "sed", "awk",
         "man", "which", "type", "whereis", "apropos", "tldr"}


def shown(c):
    """The command as written, with quoted sentences masked where the program only shows or stores text."""
    return " ".join([" ".join(c.words) if c.prog in QUIET else c.full] + c.code)
