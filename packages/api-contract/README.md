# @kestelim/api-contract

API sözleşmesinin (OpenAPI) tek kopyası. `openapi.json` API'nin Swagger tanımından üretilir:

```bash
npm run openapi:export -w apps/api   # → packages/api-contract/openapi.json
```

Android ve admin istemcileri bu şemadan tip üretebilir (Faz 1'de karar verilecek).
Elle düzenlemeyin; kaynak her zaman `apps/api` içindeki controller/DTO tanımlarıdır.
