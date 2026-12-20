# Como Contribuir

1. Todo recurso novo deve funcionar **100% offline**, sem requisições externas e sem dependências de servidor.
2. Qualquer arquivo adicionado em `public/` precisa ser revisado manualmente e registrado em `public/LISTA.txt`.
3. Antes de abrir PR, confirme que todos os checks passam:
   ```bash
   npm run typecheck
   npm test
   node scripts/checar-public.mjs
   node scripts/scan-segredos.mjs
   npm run build
   ```
