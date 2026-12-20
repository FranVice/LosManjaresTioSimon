# Los Manjares del Tío Simón

Web del restaurante y panel para cambiar la carta.

- Arrancar: `pnpm build` y `pnpm start` → http://localhost:3200
- Panel: http://localhost:3200/panel (carta, ofertas, menú del día y fotos)
- Cambiar la contraseña: `pnpm clave "la nueva"` y reiniciar
- Comprobar: `pnpm typecheck`, `pnpm lint`, `pnpm test`

## Dónde está cada cosa

- `datos/contenido.json`: carta, ofertas y menú. Lo escribe el panel. Guarda las 30 versiones anteriores en `datos/copias` y las fotos en `datos/subidas`. Es lo que hay que respaldar.
- `src/lib/local.ts`: dirección, teléfono, horario y dominio. Único sitio donde se cambian.
- `.env.local`: huella de la contraseña y secreto de sesión. No se comparte.

## Publicación

Cada subida a `main` publica en Vercel. Allí el panel guarda en un almacén privado de Vercel Blob, no en `datos/`: la carta de la web publicada y la de este ordenador son independientes. `datos/contenido.json` solo es el punto de partida hasta el primer guardado.

Variables en Vercel: `PANEL_CLAVE`, `PANEL_SECRETO` y, cuando haya dominio propio, `NEXT_PUBLIC_SITE_URL`.
