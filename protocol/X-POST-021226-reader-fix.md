# X post, 02.12.2026: a reader's fix in Compare WEN

A reader caught a real bug in Compare WEN 🙇
After the first answer, only one RPC node stayed in the list, so a 429 on the second read had no fallback.
Fixed: the answering node goes first, the others stay behind it. New test, 34/34 ✅
Thank you! ❤️
https://wen-watt.github.io/lab/findings.html#q3
#Solana #opensource

---
Shorter version (if the image takes space):

A reader's catch, fixed today 🙇❤️
Compare WEN now keeps its RPC fallback for both reads. New test, 34/34 ✅
https://dev.to/wen-cat/compare-any-solana-token-in-the-browser-authorities-token-2022-extensions-and-a-public-rpc-ico
#Solana

Image for the post: wen-media-f/thank-you-reader-rpc-fallback.jpg
