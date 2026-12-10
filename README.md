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
- `src/app/globals.css`: estilos y paleta de marca (navy `#081A33`, medianoche `#071426`, naranja `#FF7A24`).
- `src/components/PixelWaves.tsx`: fondo animado del hero (olas pixeladas en canvas). `CELL` y `SPEED` controlan el tamaño del pixel y la velocidad.
- `src/components/Logo.tsx`: wordmark y la ö de la marca (provisional hasta tener el logo vectorizado).
- `src/components/ContactForm.tsx`: formulario de contacto (todavía no envía mensajes).

## Pendiente

- Logo vectorizado final.
- Slogan definitivo.
- Roles, fotos y bios del equipo.
- Conectar el formulario a un servicio de correo.
