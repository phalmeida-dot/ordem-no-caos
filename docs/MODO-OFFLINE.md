# Arquitetura 100% Offline

- **Armazenamento:** IndexedDB versionado (`src/offline/localDb.ts`) com índice `by_table`, migrações versionadas e bloqueio explícito em caso de indisponibilidade (sem fallback silencioso para memória).
- **Backup cifrado:** `.oncbackup` (`src/offline/encryptedBackup.ts`) em AES-256-GCM + PBKDF2-SHA256 (≥ 210.000 iterações).
- **Trava por PIN:** `src/offline/pinLock.ts` com PBKDF2-SHA256 (210.000 iterações).
- **Isolamento de rede:** CSP `connect-src 'none'` em `index.html`, barreira em `src/offline/networkGuard.ts` e manifesto Android sem `INTERNET`.
