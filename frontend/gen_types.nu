let PGPASSWD = open .env | lines | parse "{key}={value}" | transpose -r -d | get POSTGRES_PASSWORD
supabase gen types --db-url $"postgresql://postgres:($PGPASSWD)@0.0.0.0:5432/postgres" --lang typescript --schema api,depots,auth,public,users | save -f ./database/types.ts
