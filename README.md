# Proxy PAT GitHub (Cloudflare Worker)

Objectif : les applications PWA n'ont plus jamais besoin que tu saisisse ton PAT. Le token reste **secret** chez Cloudflare ; les apps appellent ce Worker avec une simple clé applicative.

## 1. Créer le Worker

1. Va sur https://dash.cloudflare.com → **Workers & Pages** → **Create** → **Worker**.
2. Nomme-le `hermes-pat-proxy`.
3. Colle le contenu de `src/worker.js` dans l'éditeur, puis **Deploy**.
4. Note l'URL : `https://hermes-pat-proxy.<TON-SOUS-DOMAINE>.workers.dev`.

## 2. Définir les secrets (Settings → Variables)

Ajouter en **Secret** (chiffré, jamais visible dans le code) :

| Nom | Valeur |
|---|---|
| `GH_TOKEN` | ton PAT GitHub (celui qui a le scope `repo`) |
| `APP_KEY` | une chaîne longue au hasard, ex. `cle-8f3a91d0c7b24e6e` |

Redéploie après avoir ajouté les secrets.

## 3. Brancher les applications

Dans chaque app, remplace les appels directs `https://api.github.com/repos/.../contents/...` par `src/pat-bridge.js` :

1. Copie `src/pat-bridge.js` dans l'app.
2. Remplace `WORKER`, `APP_KEY`, `REPO`, `PATH`.
3. Dans `fetchFromGitHub()` : `const {data,sha}=await window.PATBridge.pull();`
4. Dans `pushToGitHub()` : `const newSha=await window.PATBridge.push(localData, ghSha);`

Le champ « PAT » dans l'interface peut alors être supprimé ou laissé vide : `isConnected()` de la app peut être remplacé par `window.PATBridge.isConnected()`.

## 4. Sécurité

- Le PAT n'est plus dans le navigateur ni dans le code : il est chez Cloudflare.
- Le Worker n'autorise que 3 dépôts (`REPOS`) et vérifie `X-App-Key`.
- CORS limité à `https://emma1208.github.io` (et `null` pour les fichiers locaux).
- **Important :** révoque l'ancien PAT collé en clair dans le chat et mets le nouveau dans `GH_TOKEN` : https://github.com/settings/tokens

## 5. Vérification

```bash
curl -H "X-App-Key: CLE" \
  "https://hermes-pat-proxy.<TON-SOUS-DOMAINE>.workers.dev?repo=Emma1208/gestion-de-classe&path=bdd.json"
```

Doit renvoyer `{sha, content, encoding}`.
