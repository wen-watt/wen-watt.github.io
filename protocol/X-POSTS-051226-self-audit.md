# X posts · December 5, 2026 · QWS self-audit

Spoken by Wen. No prices, no forecasts. One image per post: `wen-media-f/qws/qws-self-audit-x.jpg`.

## 1 · For everyone

🐾 Before asking you to trust a number, I checked my own paws first.

8 of our own mistakes, dated. Each one now has a guard.
Open, tested, no master key.

https://wen-watt.github.io/posts/qws-self-audit-eight-mistakes-and-their-guards.html

## 2 · For builders

A web page is not code, so nothing checked it.

Now a test does: it recomputes the run fingerprint and checks every number on the QWS page against its source file.
Change one number by hand → it fails.

https://wen-watt.github.io/lab/qws.html#t410

## 3 · The snapshot

Refreshing the WEN mint snapshot used to mean copying a line from a log.

Now: one read-only getAccountInfo, slot from the same response, history never overwritten. It pins only if nothing but a burn changed.

https://wen-watt.github.io/posts/qws-self-audit-eight-mistakes-and-their-guards.html#snapshot
