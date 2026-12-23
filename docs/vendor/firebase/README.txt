Firebase JS SDK 13.5.1 (Apache-2.0, https://github.com/firebase/firebase-js-sdk), only what docs/cloud.js uses:
firebase/app, firebase/auth (email and password), firebase/firestore/lite.
2026-12-23: rebuilt the same way with writeBatch, increment, collection and getDocs added (usage totals); the old list still builds byte for byte.
Built with esbuild from an entry file that re-exports those functions:
  npm i firebase@13.5.1 esbuild
  npx esbuild entry.js --bundle --format=esm --minify --target=es2020 --legal-comments=none --outfile=firebase-13.5.1.js
The list of functions is at the top of docs/cloud.js.
