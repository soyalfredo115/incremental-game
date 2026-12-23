# three.js

`js/lib/three.js` es three.js 0.170.0 (licencia MIT), la misma versión que usa
Abismo del Azar, empaquetado como script clásico que deja la variable global
`THREE`. Así el juego abre con doble clic, sin servidor ni internet. Solo hace
falta repetirlo para cambiar de versión o usar una clase nueva:

1. Añade la clase a `entrada.js`.
2. En una carpeta aparte, con `entrada.js` copiado:

```sh
npm i three@0.170.0 esbuild
npx esbuild entrada.js --bundle --minify --format=iife --global-name=THREE \
  --legal-comments=inline --outfile=three.js
```

3. Copia el resultado a `js/lib/three.js`, conservando la cabecera.
