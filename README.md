# www.ytve.site

Sitio de YouTube con VE. Next.js 16, TypeScript y Tailwind CSS 4, en modo servidor.

## Ver en tu computadora
En Windows, haz doble clic en `iniciar.bat`. O desde la terminal:
```bash
pnpm install
pnpm dev         # http://localhost:3000
```

## Cambiar contenido
Todo está en `src/content/site.ts`: WhatsApp, correo, agenda, videos, estrategias, servicios y preguntas.
Los videos no se actualizan solos: añade el ID del video nuevo en esa lista y vuelve a compilar.

## Publicar en Hostinger
Se publica como aplicación Node.js conectada a GitHub: cada `git push` a `master` se compila allí.

- Framework: Next.js · Gestor: pnpm · Comando: `pnpm run build` · Carpeta de salida: `.next`
- El build usa Webpack (`--webpack`): Turbopack falla en Hostinger porque bloquea sus conexiones locales.
- No añadas `output` en `next.config.mjs`: Hostinger lo reemplaza.

Ojo: www.ytve.site redirigía a api.ytve.site (Trial Reels). Si sigue ocurriendo, quita esa
redirección solo para `www` y el dominio raíz, sin tocar el subdominio `api`.
