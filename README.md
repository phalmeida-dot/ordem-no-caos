# Ordem no Caos

Aplicativo **open source (MIT)** de organização financeira e pessoal **100% local-first**.
Seus dados ficam exclusivamente no **IndexedDB** do seu aparelho — sem conta, sem servidor, sem telemetria e sem permissão de internet no Android.

## Os 5 Pilares
1. **Hoje** — resumo do mês, próximos 7 dias, tarefas do dia, aviso de backup e atalhos rápidos.
2. **Dinheiro** — contas, lançamentos, orçamento, importação determinística de extratos CSV/OFX, tributos e juros, e relatórios em PDF.
3. **Planejar** — metas, central de decisões, compras, veículos, previdência e imposto de renda.
4. **Organizar** — tarefas, caderno pessoal de processos e prazos, e Cofre Seguro (AES-256-GCM).
5. **Ajustes** — backup cifrado `.oncbackup`, trava por PIN local, índices econômicos offline, armazenamento e aparência.

## Privacidade e Segurança
- **IndexedDB versionado sem fallback silencioso para memória:** se o armazenamento falhar, o aplicativo avisa explicitamente para evitar perda silenciosa de dados.
- **Backup `.oncbackup` cifrado:** AES-256-GCM + PBKDF2-SHA256 (≥ 210.000 iterações) com verificação SHA-256 antes de alterar qualquer dado existente.
- **Trava por PIN local:** PBKDF2-SHA256 (210.000 iterações), sem servidor e sem recuperação.
- **Isolamento de rede:** CSP `connect-src 'none'`, barreira de rede em runtime (`fetch`, `XHR`, `WebSocket`, `sendBeacon`) e APK Android sem `android.permission.INTERNET` e com `android:allowBackup="false"`.

## Como rodar em desenvolvimento
```bash
npm ci
npm run typecheck
npm test
npm run build
npm run start:offline
```

## Licença
MIT — veja [LICENSE](./LICENSE).
