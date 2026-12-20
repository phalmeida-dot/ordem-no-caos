# Política de Segurança

- O Ordem no Caos não coleta, não transmite e não armazena dados fora do aparelho do usuário.
- O APK Android é compilado sem `android.permission.INTERNET` e com `android:allowBackup="false"`.
- Backups `.oncbackup` usam AES-256-GCM com chave derivada via PBKDF2-SHA256 (mínimo 210.000 iterações) e autenticação do cabeçalho (AAD).
- Para reportar vulnerabilidades, abra um aviso privado na aba Security do repositório no GitHub.
