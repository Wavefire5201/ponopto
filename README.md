# ponopto

simple transcript downloader for ponopto video platform. make `cookies.json` and `links.txt` file.

links.txt file format:

```
1 <- this is the folder name
url
url
url

2
url
url
...
```

to get cookies, open network tab and click download transcript in ponopto. right click the request and copy as fetch (node.js) and paste the json looking string into `cookies.json`.

i created this for personal use, might improve from time to time.

---

To install dependencies:

```bash
bun install
```

To run:

```bash
bun run index.ts
```

This project was created using `bun init` in bun v1.2.8. [Bun](https://bun.sh) is a fast all-in-one JavaScript runtime.
