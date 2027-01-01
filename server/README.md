# Server

## Development demo data

The demo seed script is restricted to `NODE_ENV=development` and never deletes existing records. It only adds sample records to a dedicated user marked as a demo account.

Set `MONGODB_URI`, `DEMO_USER_EMAIL`, and `DEMO_USER_PASSWORD` in the server environment file, then run:

```powershell
$env:NODE_ENV = "development"
npm run seed:demo
```

Do not use demo credentials or run the seed script against production data.
