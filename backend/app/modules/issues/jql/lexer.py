"""Turn query text into tokens. Keywords are plain words here; the parser decides by position."""

from dataclasses import dataclass
from typing import Final, Literal

from app.modules.issues.jql.errors import JqlError

MAX_QUERY_LENGTH: Final = 2000

TokenKind = Literal["word", "string", "op", "lparen", "rparen", "comma", "end"]

_WORD_CHARS: Final = frozenset(
    "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-.:+@"
)
_OPERATORS: Final = ("!=", "!~", ">=", "<=", "=", "~", ">", "<")


@dataclass(frozen=True, slots=True)
class Token:
    kind: TokenKind
    text: str
    position: int

    def is_keyword(self, *words: str) -> bool:
        """An unquoted word equal to one of ``words``, ignoring case."""
        return self.kind == "word" and self.text.upper() in words


def _read_string(source: str, start: int) -> tuple[str, int]:
    """A double-quoted string; ``\\"`` and ``\\\\`` are the only escapes."""
    out: list[str] = []
    index = start + 1
    while index < len(source):
        char = source[index]
        if char == "\\" and index + 1 < len(source) and source[index + 1] in ('"', "\\"):
            out.append(source[index + 1])
            index += 2
            continue
        if char == '"':
            return "".join(out), index + 1
        out.append(char)
        index += 1
    raise JqlError("This text is missing its closing quote.", start)


def tokenize(source: str) -> list[Token]:
    if len(source) > MAX_QUERY_LENGTH:
        raise JqlError(f"The query is longer than {MAX_QUERY_LENGTH} characters.", MAX_QUERY_LENGTH)
    tokens: list[Token] = []
    index = 0
    while index < len(source):
        char = source[index]
        if char.isspace():
            index += 1
        elif char == '"':
            text, end = _read_string(source, index)
            tokens.append(Token("string", text, index))
            index = end
        elif char in "(),":
            kind: TokenKind = {"(": "lparen", ")": "rparen", ",": "comma"}[char]  # type: ignore[assignment]
            tokens.append(Token(kind, char, index))
            index += 1
        elif operator := next((op for op in _OPERATORS if source.startswith(op, index)), None):
            tokens.append(Token("op", operator, index))
            index += len(operator)
        elif char in _WORD_CHARS:
            end = index
            while end < len(source) and source[end] in _WORD_CHARS:
                end += 1
            tokens.append(Token("word", source[index:end], index))
            index = end
        else:
            raise JqlError(f"Unexpected character {char!r}.", index)
    tokens.append(Token("end", "", len(source)))
    return tokens
