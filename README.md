# À propos de l'application Présences
* Licence : [AGPL v3](http://www.gnu.org/licenses/agpl.txt) - Copyright CGI, Région Nouvelle Aquitaine, Département Seine et Marne
* Développeur(s) : CGI, Edifice
* Financeur(s) : CGI, Région Nouvelle Aquitaine, Département Seine et marne, Mairie De Paris, Edifice
* Description : Présences est un module de vie scolaire qui permet de gérer tous les événements ayant
  lieu au sein de l’établissement scolaire:
  - La gestion des absences et des appels,
  - La gestion des présences,
  - La gestion des incidents, des punitions et des sanctions,
  - Le publipostage de tous ces événements. 

## Prérequis

Node 24 (`engines.node: ^24`). Le build (`build.sh`, CI) tourne dans l'image Docker
`opendigitaleducation/node:24-alpine-pnpm`.

## Développement local (watcher + proxy vers une recette)

Permet de développer le front TypeScript/AngularJS sans installer le backend en local : le bundle du module
est reconstruit à la volée (webpack via gulp), le Sass est recompilé, et tout le reste (page HTML, `ng-app.js`,
thème, i18n, API) est proxyfié vers une recette distante avec la session de l'utilisateur connecté.
Le navigateur se recharge automatiquement à chaque modification.

1. `yarn install`
2. `cp .env.template .env` (une seule fois — rend le module détectable par `dev-auth-fetcher`)
3. `dev-auth-fetcher connect` (`--watch` pour maintenir la session) — ou le skill Claude `auth-user-frontend` —
   pour remplir le `.env`
4. Lancer **le module que l'on développe** :
   ```bash
   yarn dev:presences        # http://localhost:3000/presences
   yarn dev:incidents
   yarn dev:massmailing
   yarn dev:statistics       # statistics-presences
   ```

Seul le module lancé est servi depuis le disque ; les 3 autres, la page HTML, le thème, l'i18n et l'API
viennent de la recette. Modifier `view-src/` ou ajouter une clé i18n n'aura donc aucun effet en local.

Le CSS applicatif est compilé dans le `theme.css` du skin (ode-themes) et non servi depuis
`/<module>/public/css/`. Pour que le Sass recompilé soit visible, le serveur de dev injecte la feuille
locale dans la page, après le thème. Le rendu est donc indicatif : les variables du skin déployé ne sont
pas celles de la compilation locale. Seul `presences` possède un `sass/index.scss` — les autres modules
n'ont que des partiels, sans point d'entrée, donc rien à compiler.

Le watcher écrit dans `<module>.dev.css`, distinct du `<module>.css` que produit `yarn build:sass`. Ni
l'un ni l'autre n'est versionné : comme `dist/` et `public/js/`, le CSS est un artefact que le build
régénère (`build.sh` → `yarn run build:sass`), et le sortir de git évite que la sortie de Sass — qui varie
d'une version du compilateur à l'autre — ne pollue le diff de toute branche où l'on a lancé `yarn dev`.
### Tester Screeb en local

Screeb est opt-in par plateforme : sans `screeb-app-id` dans la `publicConf` du module, aucun appel
réseau vers Screeb n'est émis. En local, la recette proxyfiée ne connaît pas forcément encore cette clé.
Pour tester sans en dépendre, renseigner `SCREEB_APP_ID_DEV` dans `.env` : le serveur de dev mocke alors
`/<module>/conf/public` avec cet app id.

### Tester la beta React (prise d'appel) en local

La nouvelle prise d'appel React est réservée aux utilisateurs qui ont le droit Workflow
« Présences Beta » (`presences.beta`). Avec ce droit, les boutons de prise d'appel de l'AngularJS (liste des
appels, widget des cours du jour, panneau latéral) ouvrent `/presences/app/registers?courseId=…&structureId=…&date=…&startTime=…&endTime=…`
au lieu de la page AngularJS. Sans le droit, rien ne change, et un accès direct à `/presences/app/*` renvoie
vers `/presences`.

Prérequis sur la recette :

- la version déployée contient la route `/presences/app/*` ;
- le droit « Présences Beta » est attribué, dans la console d'admin, à un rôle du compte utilisé.

1. S'authentifier comme pour le watcher (`dev-auth-fetcher connect` ou skill `auth-user-frontend`) : le
   `.env` racine est rempli.
2. Copier **les mêmes valeurs** de `VITE_RECETTE`, `VITE_XSRF_TOKEN` et `VITE_ONE_SESSION_ID` dans
   `frontend/.env` (la première fois : `cp frontend/env.template frontend/.env`). Les deux fichiers doivent
   porter la même session : à chaque renouvellement de session, recopier les trois valeurs.
3. Lancer le watcher normalement :
   ```bash
   yarn dev:presences        # http://localhost:3000/presences
   ```
   Cliquer sur une prise d'appel : le navigateur part sur `/presences/app/registers?…`. Cette page React est
   celle **déployée sur la recette** (proxyfiée) ; seul le code AngularJS est local.
4. Pour travailler sur la page React elle-même, lancer en parallèle le serveur Vite :
   ```bash
   cd frontend && pnpm dev   # http://localhost:4200
   ```
   et ouvrir `http://localhost:4200/registers?…` en reprenant la query string obtenue à l'étape 3 (en dev,
   l'application est servie à la racine, sans le préfixe `/presences/app`).

## Configuration
Le module présences contient plusieurs modules en son sein : incidents, massmailing, presences et statistics-presences.
Seuls massmailing, presences et statistics-presences contiennent des configurations techniques uniques.

### Massmailing
<pre>
{
  "config": {
    ...
    "mailings": {
        "MAIL": true,
        "PDF": false,
        "SMS": true
    },
    "pdf-generator" : {
        "url" : "$pdfGeneratorUrl",
        "auth" : "$pdfGeneratorAuth"
    }
  }
}

</pre>
Dans votre springboard, vous devez inclure des variables d'environnement :
<pre>
pdfGeneratorAuth=${String}
pdfGeneratorUrl=${String}
</pre>
Il est nécessaire de mettre ***massmailing:true*** dans services du module vie scolaire afin de paramétrer les données de configuration de massmailing.
<pre>
"services": {
     ...
     "massmailing" : true,
     ...
 }
</pre>

### Presences
<pre>
{
"config": {
  ...
  "registers-cron": "0 15,45 7-20 * * ? *",
  "cron-check-regularization" : {
            "enabled": true,
            "cron": "0 0 7,10,13,16,19 ? * * *"
  },
  "mails-list-cron": [],
  "mails-list-export": [],
  ...
  "node-pdf-generator" : {
      "pdf-connector-id": "exportpdf",
      "auth": "${nodePdfToken}",
      "url" : "${nodePdfUri}"
  }
}
</pre>
Dans votre springboard, vous devez inclure des variables d'environnement :
<pre>
nodePdfToken=${String}
nodePdfUri=${String}
</pre>

`"mails-list-cron"` est nécessaire pour l'envoie de mail pour le worker création d'appels

`"mails-list-export"` est nécessaire l'envoie de mail via l'API `/event/archives/export`


Il est nécessaire de mettre ***presences:true*** dans services du module vie scolaire afin de paramétrer les données de configuration de presences.
<pre>
"services": {
     ...
     "presences": true,
     ...
 }
</pre>

Se connecter à l'ENT en tant que Personnel, aller sur Vie Scolaire, choisir une grille horaire d'un établissement, 
aller sur l'onglet Présences dans Vie Scolaire, activer le module et initialiser les paramètres.

### Statistics-presences
<pre>
{
  "config": {
    ...
    "processing-cron": "0 0/30 7-20 * * ? *",
    "report-recipients": [],
    "indicators": [
        "Global",
        "Monthly",
        "Weekly"
    ]
  }
}
</pre>

### Archivage

**A faire cette action avant la transition** (le fichier csv se base sur les groupes et matières)

L'événement `transition` n'a pas encore été implémenté
l'API `/presences/event/archives/export` est utilisé à la place pour récupérer par établissement (`"structureId" params`) les événements, 
générer un fichier CSV et envoyer par mail avec la configuration `"mails-list-export"`
