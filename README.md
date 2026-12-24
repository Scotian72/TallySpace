# TallySpace phone playtest

GitHub Pages serves the generated game in `/docs` from this branch. The site uses browser storage for careers. A service worker downloads the game so it can reopen without a connection.

To refresh the deployed game, check out the desired game revision in a separate folder and run:

```powershell
node build-playtest.mjs 'C:/path/to/TallySpace-source'
```

Commit the updated `docs` files and push this branch. The cache changes whenever the game or its offline files change. The existing local save key carries careers forward.
