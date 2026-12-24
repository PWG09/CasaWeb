# Casa Común

App Next.js para coordinar una casa entre Carlos W, Jorge A y Luis M: listas de compras compartidas y avisos cuando alguien necesita la casa.

## Desarrollo

```bash
npm ci
cp .env.example .env.local   # completa los valores
npm run dev
```

## Configuración

1. Crea un proyecto en Supabase y ejecuta `supabase/schema.sql` en el SQL Editor.
2. Copia las variables de `.env.example` a Vercel con tus valores.

Las contraseñas viven solo en el servidor (`CASA_PASSWORD_*`, mínimo 12 caracteres). Cambiar una contraseña cierra la sesión de esa persona en todos sus dispositivos. No uses `Casa123`: aparece en el historial público del repositorio.

Los avisos aparecen solo cuando están las tres variables `VAPID`. En iPhone y iPad hay que añadir la web a la pantalla de inicio antes de activarlos.

## Cómo funciona

- Todas las rutas de `/api` exigen iniciar sesión.
- Cada cambio se aplica sobre la última versión guardada, así dos personas pueden editar a la vez sin borrarse cambios.
- La app se actualiza cada 10 segundos mientras está en pantalla.

## Validación

```bash
npm run lint
npm run typecheck
npm run build
```
