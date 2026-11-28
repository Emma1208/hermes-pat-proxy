/*
 * Pont PAT via Cloudflare Worker — remplace l'appel direct a api.github.com.
 * A coller dans chaque application, APRES le script principal.
 * Le token n'est plus saisi : il reste dans le Worker (secret GH_TOKEN).
 */
(function () {
  const WORKER = "https://hermes-pat-proxy.<TON-SOUS-DOMAINE>.workers.dev";
  const APP_KEY = "<CLE_APPLICATIVE>";
  const REPO = "<owner>/<repo>";         // ex: Emma1208/gestion-de-classe
  const PATH = "bdd.json";

  function url() {
    return `${WORKER}?repo=${encodeURIComponent(REPO)}&path=${encodeURIComponent(PATH)}`;
  }
  function headers() {
    return { "Content-Type": "application/json", "X-App-Key": APP_KEY };
  }

  const Bridge = {
    isConnected: () => true,             // plus de token a configurer
    async pull() {
      const res = await fetch(url(), { headers: headers() });
      if (!res.ok) throw new Error("Proxy lecture HTTP " + res.status);
      const d = await res.json();
      const txt = decodeURIComponent(escape(atob(d.content.replace(/\s/g, ""))));
      return { data: JSON.parse(txt), sha: d.sha };
    },
    async push(data, sha) {
      const content = btoa(unescape(encodeURIComponent(JSON.stringify(data, null, 2))));
      const res = await fetch(url(), {
        method: "PUT",
        headers: headers(),
        body: JSON.stringify({ content, sha, message: "Mise a jour via PWA" })
      });
      if (!res.ok) throw new Error("Proxy ecriture HTTP " + res.status);
      const d = await res.json();
      return d.sha;
    }
  };
  window.PATBridge = Bridge;
})();
