"""Recursive-descent parser: ``expr := or``, ``or := and (OR and)*``, ``and := not (AND not)*``,
``not := NOT not | primary``, ``primary := ( expr ) | field operator value(s)``.

An optional ``ORDER BY field [ASC|DESC]`` ends the query. Limits keep a query cheap to run.
"""

from dataclasses import dataclass
from typing import Final, Literal

from app.modules.issues.jql.errors import JqlError
from app.modules.issues.jql.lexer import Token, tokenize

MAX_DEPTH: Final = 10
MAX_CLAUSES: Final = 30
MAX_LIST_ITEMS: Final = 50

_KEYWORDS: Final = frozenset(
    {"AND", "OR", "NOT", "IN", "IS", "EMPTY", "ORDER", "BY", "ASC", "DESC"}
)
_COMPARATORS: Final = ("=", "!=", "~", "!~", ">", ">=", "<", "<=")

Operator = Literal[
    "=", "!=", "~", "!~", ">", ">=", "<", "<=", "IN", "NOT IN", "IS EMPTY", "IS NOT EMPTY"
]


@dataclass(frozen=True, slots=True)
class Word:
    text: str
    position: int
    quoted: bool


@dataclass(frozen=True, slots=True)
class Function:
    name: str
    position: int


Value = Word | Function


@dataclass(frozen=True, slots=True)
class Clause:
    field: str
    operator: Operator
    values: tuple[Value, ...]
    position: int


@dataclass(frozen=True, slots=True)
class Not:
    child: "Node"


@dataclass(frozen=True, slots=True)
class Group:
    """``AND`` or ``OR`` over two or more children."""

    op: Literal["AND", "OR"]
    children: tuple["Node", ...]


Node = Clause | Not | Group


@dataclass(frozen=True, slots=True)
class Order:
    field: str
    descending: bool
    position: int


@dataclass(frozen=True, slots=True)
class Query:
    root: Node | None
    order: Order | None


class _Parser:
    def __init__(self, tokens: list[Token]) -> None:
        self.tokens = tokens
        self.index = 0
        self.clauses = 0

    @property
    def current(self) -> Token:
        return self.tokens[self.index]

    def at(self, kind: str) -> bool:
        return self.current.kind == kind

    def advance(self) -> Token:
        token = self.current
        self.index += 1
        return token

    def expect(self, kind: str, what: str) -> Token:
        if self.current.kind != kind:
            raise JqlError(f"Expected {what}.", self.current.position)
        return self.advance()

    # ------------------------------------------------------------------ boolean structure
    def query(self) -> Query:
        root: Node | None = None
        if self.current.kind != "end" and not self.current.is_keyword("ORDER"):
            root = self.expression(depth=0)
        order = self.order_by() if self.current.is_keyword("ORDER") else None
        if self.current.kind != "end":
            raise JqlError("Unexpected text after the end of the query.", self.current.position)
        return Query(root, order)

    def expression(self, depth: int) -> Node:
        if depth > MAX_DEPTH:
            raise JqlError(
                f"Parentheses are nested more than {MAX_DEPTH} deep.", self.current.position
            )
        return self.group("OR", depth)

    def group(self, op: Literal["AND", "OR"], depth: int) -> Node:
        parse_child = self.negation if op == "AND" else lambda d: self.group("AND", d)
        children = [parse_child(depth)]
        while self.current.is_keyword(op):
            self.advance()
            children.append(parse_child(depth))
        return children[0] if len(children) == 1 else Group(op, tuple(children))

    def negation(self, depth: int) -> Node:
        if self.current.is_keyword("NOT"):
            self.advance()
            return Not(self.negation(depth))
        return self.primary(depth)

    def primary(self, depth: int) -> Node:
        if self.current.kind == "lparen":
            opened = self.advance()
            inner = self.expression(depth + 1)
            if not self.at("rparen"):
                raise JqlError("This parenthesis is never closed.", opened.position)
            self.advance()
            return inner
        return self.clause()

    # ---------------------------------------------------------------------------- clause
    def clause(self) -> Clause:
        field = self.current
        if field.kind != "word" or field.is_keyword(*_KEYWORDS):
            raise JqlError("Expected a field name such as status or assignee.", field.position)
        self.advance()
        self.clauses += 1
        if self.clauses > MAX_CLAUSES:
            raise JqlError(f"The query has more than {MAX_CLAUSES} conditions.", field.position)
        operator, values = self.operator_and_values()
        return Clause(field.text, operator, values, field.position)

    def operator_and_values(self) -> tuple[Operator, tuple[Value, ...]]:
        token = self.current
        if token.kind == "op":
            self.advance()
            return token.text, (self.value(),)  # type: ignore[return-value]
        if token.is_keyword("IN"):
            self.advance()
            return "IN", self.value_list()
        if token.is_keyword("NOT"):
            self.advance()
            if not self.current.is_keyword("IN"):
                raise JqlError("Expected IN after NOT.", self.current.position)
            self.advance()
            return "NOT IN", self.value_list()
        if token.is_keyword("IS"):
            self.advance()
            negated = self.current.is_keyword("NOT")
            if negated:
                self.advance()
            if not self.current.is_keyword("EMPTY"):
                raise JqlError("Expected EMPTY after IS.", self.current.position)
            self.advance()
            return ("IS NOT EMPTY" if negated else "IS EMPTY"), ()
        raise JqlError(
            f"Expected one of {', '.join(_COMPARATORS)}, IN, NOT IN or IS EMPTY.", token.position
        )

    def value_list(self) -> tuple[Value, ...]:
        self.expect("lparen", "( to start the list")
        values = [self.value()]
        while self.current.kind == "comma":
            self.advance()
            values.append(self.value())
        self.expect("rparen", ") to end the list")
        if len(values) > MAX_LIST_ITEMS:
            raise JqlError(f"A list can hold at most {MAX_LIST_ITEMS} values.", values[0].position)
        return tuple(values)

    def value(self) -> Value:
        token = self.current
        if token.kind == "string":
            self.advance()
            return Word(token.text, token.position, quoted=True)
        if token.kind == "word" and not token.is_keyword(*_KEYWORDS):
            self.advance()
            if self.current.kind == "lparen":
                self.advance()
                self.expect("rparen", ") after the function name")
                return Function(token.text, token.position)
            return Word(token.text, token.position, quoted=False)
        raise JqlError(
            "Expected a value: a word, a quoted text or a function such as currentUser().",
            token.position,
        )

    # ------------------------------------------------------------------------- ordering
    def order_by(self) -> Order:
        self.advance()  # ORDER
        if not self.current.is_keyword("BY"):
            raise JqlError("Expected BY after ORDER.", self.current.position)
        self.advance()
        field = self.current
        if field.kind != "word" or field.is_keyword(*_KEYWORDS):
            raise JqlError("Expected a field to order by.", field.position)
        self.advance()
        descending = False
        if self.current.is_keyword("ASC", "DESC"):
            descending = self.advance().text.upper() == "DESC"
        if self.current.kind == "comma":
            raise JqlError("Order by one field only.", self.current.position)
        return Order(field.text, descending, field.position)


def parse(source: str) -> Query:
    return _Parser(tokenize(source)).query()
