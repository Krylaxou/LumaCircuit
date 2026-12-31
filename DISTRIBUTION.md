# Préparer une version Windows x64

## Compilation locale

Travaille sur une copie propre des sources. Prévois Node.js 24 et npm, Python 3.11 ou supérieur accessible via python, Zig 0.13 et NSIS 3 avec makensis dans le PATH. Dans le répertoire du projet, exécute la commande suivante.

```sh
python scripts/prepare.py
```

Le script installe les dépendances verrouillées, construit le module natif, compile l’interface et exécute les tests Node. Electron Builder prépare le dossier Windows puis NSIS crée l’installateur dans release-public. Le script écrit aussi une empreinte SHA-256. Aucune publication ne se fait automatiquement. Les dépendances de développement doivent être réévaluées avant diffusion.

Pour préparer la version suivante, utilise par exemple `python scripts/prepare.py 0.9.8`. Cet appel met à jour les numéros dans la copie de travail avant compilation. L’option `--version-only` limite le changement aux numéros. Mets à jour le journal des changements et vérifie le diff.

## Validation

- Relance les tests avec `npm test`. Pour tester l’interface après `npm run build`, installe Playwright pour Python puis Chromium et lance `python tests/ui097.py`, `python tests/ui096.py` et `python tests/late096.py`. Les périphériques et les API Windows y sont simulés. Les anciens scénarios de tests sont conservés à titre historique.
- Sur un compte Windows vierge, installe la version. Vérifie le démarrage automatique, la dernière session et la reconnexion. Choisis un clavier puis redémarre le PC. Vérifie que le clavier revient sans nouvelle sélection.
- Sur un compte existant, vérifie les profils, les appareils, le calibrage et un démarrage volontairement désactivé. Teste le son, les écrans et les frappes en arrière-plan avec le nouveau moteur Electron. Quitte depuis la zone de notification avant de changer de version.
- Vérifie la désinstallation, le comportement hors connexion et la reprise avec un périphérique USB tardif. Les anciens dossiers de version restent sur disque. Ne supprime pas le dossier de données partagé de LumaCircuit.
- Avant une diffusion large, prévois la signature de code Windows, puis vérifie l’empreinte du fichier final après signature. Cette version de test n’est pas signée.

## Canal stable prévu

Après approbation du test et autorisation explicite de publier, la cible prévue est le dépôt public Krylaxou/LumaCircuit. Le client vérifie aussi l’identifiant numérique du propriétaire. Pour un autre dépôt, adapte les constantes dans electron/updates.cjs et les tests avant distribution.

Prépare une publication GitHub stable avec le tag vX.Y.Z qui correspond à package.json. Ajoute exactement un installateur nommé LumaCircuit-Setup-X.Y.Z.exe. Vérifie le nom, la taille et le digest SHA-256 renvoyés par GitHub. Les brouillons et préversions ne sont pas distribués. Ne réutilise jamais le même numéro pour un binaire différent.

Teste ensuite le parcours réel depuis une version plus ancienne disposant du menu Mises à jour. La vérification de taille et de digest protège contre un fichier incomplet ou modifié en transit. La sécurité du dépôt et du compte éditeur reste essentielle.
