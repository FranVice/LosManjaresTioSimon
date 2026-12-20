# Los Manjares del Tío Simón

Web del restaurante y panel para cambiar la carta.

- Arrancar: `pnpm build` y `pnpm start` → http://localhost:3200
- Panel: http://localhost:3200/panel (carta, ofertas, menú del día, fotos, horario y teléfono). En «Versiones» se recupera cualquiera de las 30 anteriores
- Hay dos contraseñas. La del restaurante se cambia con `pnpm clave "la nueva"` y la nuestra con `pnpm clave --nosotros "la nueva"`. Después, reiniciar
- Comprobar: `pnpm typecheck`, `pnpm lint`, `pnpm test`

## Dónde está cada cosa

- `datos/contenido.json`: todo lo que se cambia en el panel. Lo escribe el panel. Guarda las 30 versiones anteriores en `datos/copias` y las fotos en `datos/subidas`. Es lo que hay que respaldar.
- `src/lib/local.ts`: dirección, redes y dominio. El teléfono y el horario que hay ahí solo valen hasta el primer guardado en el panel.
- `.env.local`: huellas de las contraseñas y secreto de sesión. No se comparte.

## Publicación

Cada subida a `main` publica en Vercel. Allí el panel guarda en un almacén privado de Vercel Blob, no en `datos/`: la carta de la web publicada y la de este ordenador son independientes. `datos/contenido.json` solo es el punto de partida hasta el primer guardado.

Variables en Vercel: `PANEL_CLAVE`, `PANEL_CLAVE_NOSOTROS`, `PANEL_SECRETO` y, cuando haya dominio propio, `NEXT_PUBLIC_SITE_URL`.
