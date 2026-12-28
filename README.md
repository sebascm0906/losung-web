# Lösung — sitio web

Landing de Lösung, consultoría y desarrollo de software. Next.js 16 (App Router) sin dependencias extra.

## Desarrollo

```bash
npm install
npm run dev
```

Abre http://localhost:3000.

## Estructura

- `src/app/page.tsx`: contenido de la landing (servicios, proceso, equipo, contacto).
- `src/app/globals.css`: estilos y paleta de marca (navy `#081A33`, medianoche `#071426`, cobalto `#1F5BFF`, azul claro `#5B8DFF` sobre fondos oscuros, pizarra `#8B9BB2`).
- `src/components/CubeField3D.tsx`: fondo del hero, pila de cubos 3D (three.js + cannon-es).
- `src/components/CubeRain.tsx`: respaldo en 2D cuando no hay WebGL. `SPEED` controla la velocidad.
- `src/components/PixelWaves.tsx`: versión anterior del fondo con pixeles, sin usar.
- `src/components/Logo.tsx`: logo "Pieza": wordmark, símbolo y anillo por cuartos. Las letras en contornos están en `wordmark.ts`.
- `src/components/ContactForm.tsx`: formulario de contacto (todavía no envía mensajes).

## Pendiente

- Slogan definitivo.
- Roles, fotos y bios del equipo.
- Conectar el formulario a un servicio de correo.
