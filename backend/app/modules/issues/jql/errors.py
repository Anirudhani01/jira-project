"""Query errors carry the character position so the UI can point at the problem."""


class JqlError(Exception):
    def __init__(self, message: str, position: int) -> None:
        super().__init__(message)
        self.message = message
        self.position = position
