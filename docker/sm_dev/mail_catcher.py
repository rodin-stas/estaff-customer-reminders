#!/usr/bin/env python3
"""Локальный перехватчик почты стенда: принимает SMTP и складывает письма в sm_dev_io/mail, наружу ничего не отправляет.

Адреса, начинающиеся с "reject", отклоняются: так проверяется сбой отправки.
"""
import email, itertools, os, socketserver
from email.header import decode_header, make_header

DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "sm_dev_io", "mail")
numbers = itertools.count(1)


class Handler(socketserver.StreamRequestHandler):
    def reply(self, line):
        self.wfile.write((line + "\r\n").encode())

    def handle(self):
        self.reply("220 stand")
        recipients = []
        while True:
            line = self.rfile.readline()
            if not line:
                return
            command = line.decode("utf-8", "replace").strip()
            verb = command[:4].upper()
            if verb == "RCPT":
                address = command.split(":", 1)[1].strip().split()[0].strip("<>")
                if address.startswith("reject"):
                    self.reply("550 mailbox unavailable")
                    continue
                recipients.append(address)
                self.reply("250 ok")
            elif verb == "DATA":
                self.reply("354 go")
                data = b""
                while (line := self.rfile.readline()) not in (b".\r\n", b""):
                    data += line[1:] if line.startswith(b"..") else line
                self.save(recipients, data)
                recipients = []
                self.reply("250 ok")
            elif verb == "QUIT":
                self.reply("221 bye")
                return
            elif verb in ("HELO", "EHLO", "MAIL", "RSET", "NOOP"):
                self.reply("250 ok")
            else:
                self.reply("502 not supported")

    def save(self, recipients, data):
        message = email.message_from_bytes(data)
        text = ""
        for part in message.walk():
            if part.get_content_type() == "text/plain":
                text += part.get_payload(decode=True).decode(part.get_content_charset() or "utf-8", "replace")
        os.makedirs(DIR, exist_ok=True)
        path = os.path.join(DIR, "%04d.txt" % next(numbers))
        with open(path, "w", encoding="utf-8") as file:
            file.write("To: %s\nSubject: %s\n\n%s" % (", ".join(recipients), make_header(decode_header(message["Subject"] or "")), text or data.decode("utf-8", "replace")))


class Server(socketserver.ThreadingTCPServer):
    allow_reuse_address = True


if __name__ == "__main__":
    Server(("127.0.0.1", 1025), Handler).serve_forever()
