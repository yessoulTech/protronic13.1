# ProTronic13
`npm install && npm run dev` → http://localhost:3000
- Runtime : Node.js 22 (voir `.nvmrc`); minimum requis 20.9 pour Sharp.
- Produits : `content/products/*.json` (une fiche par produit, photos dans `public/products/`)
- Administration : `/admin` (Decap CMS, GitHub `yessoulTech/protronic13.1`, branche `main`)
- Bundle Decap CMS 3.18.0 auto-hébergé dans `public/vendor/decap-cms/3.18.0/`; origine, intégrité SHA-512 et licences dans ce dossier.
- Build du Store : `npm run build` génère `lib/products.generated.json` à partir des fiches CMS.
- Photos : `npm run photos` génère les fichiers dérivés; `npm run photos:check` vérifie sans écrire les fiches et les images (JPG, JPEG, PNG, WebP, signature/type réel, décodage complet, limite de 40 mégapixels et 10 Mio maximum). `npm run test:photos` teste ces règles.
- Produits homonymes : Decap ajoute un suffixe aux nouveaux slugs en cas de collision; le résumé CMS affiche la variante et le prix.
- Accès CMS : le backend GitHub donne aux collaborateurs autorisés un droit d'écriture sur tout le dépôt, pas seulement sur les fiches et les photos. N'accordez ce droit qu'aux deux personnes prévues; protégez `main` avec des revues indépendantes et les contrôles requis.
- Authentification : dans les paramètres Netlify du site, section **Security → OAuth**, activer le fournisseur GitHub avec une application OAuth créée dans GitHub. Son URL de callback est `https://api.netlify.com/auth/done`; conserver le Client Secret uniquement dans Netlify.
- Publications : Decap utilise le workflow éditorial; les brouillons créent des pull requests. Dans GitHub, protégez `main` en exigeant une pull request, une approbation d'un autre collaborateur et le contrôle **Validate product images**; désactivez les pushes directs et le contournement des règles. Ces réglages doivent être activés dans GitHub avant l'utilisation en production.
- Déploiement : le site Netlify de production doit déployer la branche `main`; la fusion d'une pull request approuvée y déclenche le build de production. Vérifiez ce réglage dans Netlify.
- Le backend GitHub est utilisé plutôt que Git Gateway, que Netlify marque désormais comme déprécié.
- Logo officiel : remplacer le contenu de `components/Logo.tsx` par `<Image src="/logo.png" …/>`
- URL de prod : variable `NEXT_PUBLIC_SITE_URL`
